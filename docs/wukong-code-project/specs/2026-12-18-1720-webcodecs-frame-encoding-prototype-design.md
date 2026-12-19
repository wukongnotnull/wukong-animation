# WebCodecs 帧捕获与编码原型设计

跟踪 issue：#196。状态：已确认（用户授权 spec 默认通过）。

## 问题与目标

browser 管线目前每帧走 `canvas.toDataURL(JPEG)` → base64 跨进程 → Node 解码 → ffmpeg `image2pipe`(mjpeg) → libx264 重编码。2026-12-18 帧传输测量（`docs/wukong-code-project/reports/2026-12-18-frame-transport-measurement.md`）证实瓶颈在浏览器内 JPEG 捕获/编码：proxy 占逐帧路径 64.1%，native 占 78.1%；传输与 Node 解码即使全部归零，收益上限也只有 15.7–22.7%。

本原型把「浏览器内 JPEG 编码 + ffmpeg 重编码」替换为浏览器内 WebCodecs H.264 直接编码，验证它能否接入现有镜头缓存、concat 与时间轴检查，并量化速度、质量与资源代价。

已核实的事实依据（2026-12-18 本地探针，Chromium/Playwright 1.66）：

- `VideoEncoder` 在管线宿主页（`file://`，secure context）可用；`avc1.640034`（High）与 `avc1.4d0034`（Main）annexb 受支持，`avc1.42001f`（Baseline）不受支持。
- `bitrateMode: 'quantizer'` 全部配置组合均不受支持；`'variable'` / `'constant'` 受支持。
- `hardwareAcceleration: 'prefer-hardware'` 在 headless 探针环境不受支持；不设该字段（`no-preference`）受支持。
- `latencyMode: 'quality'` 下 30 帧输入产出恰好 30 个 chunk，首帧 key、后续全 P、timestamp 严格单调，无 B 帧重排。
- 拼接的裸 annexb 字节流经 `ffmpeg -f h264 -framerate <fps> -i - -c copy -movflags +faststart -f mp4` mux 后，ffprobe 读出正确帧数（30/30）、帧率与时长；输出端是否加 `-r` 结果一致，故采用不加的简单形式。mux 后色彩元数据为 `yuvj420p / bt709 / iec61966-2-1`（full range）。
- `page.evaluate` 返回值里嵌套的 `Uint8Array` 能原样传回 Node（含数组包裹的对象字段），无需 base64。
- 探索性编码速度：`avc1.640034` 8Mbps 1920×1080/30fps 编码 60 帧 submit 约 606.8ms（约 10.11ms/帧），明显低于 JPEG 捕获路径，但该数字不含传出、mux 与质量对照，不能当生产承诺。

目标：

1. 在 browser 管线内实现 **opt-in** 的 WebCodecs 编码路径（环境变量开启），输出镜头 mp4 必须通过现有 `assertVideo` 逐帧时间轴检查，并能走通现有 concat/成片时间轴验证。
2. 产出 paired benchmark 报告：同一负载下 JPEG 路径 vs WebCodecs 路径对比 wall time、逐帧分解、CPU/RSS、输出码率、视觉差异与失败恢复。
3. 报告给出明确的「是否值得进入生产接入」建议；生产接入本身是后续独立 spec。

## 架构与组件边界

```
wk._renderAt（现有绘制）
  → new VideoFrame(canvas)           页面内，替代 toDataURL
  → VideoEncoder(avc annexb)         页面内异步编码，有界队列
  → 每帧 evaluate 批量 drain chunks  Uint8Array 直传，无 base64
  → Node 校验顺序与数量              严格单调、一帧一 chunk
  → ffmpeg raw h264 copy mux         stdin → .part（不重编码）
  → assertVideo / ShotCache / concat / 成片时间轴检查（全部沿用现有）
```

- 新模块 `plugin/engine/pipelines/browser/webcodecs.mjs`：codec 配置选择、bitrate 计算、关键帧间隔、页面注入脚本、chunk 流校验。纯逻辑与页面脚本分离，纯函数可直接单测。
- `plugin/engine/pipelines/browser/index.mjs` 的 `renderShot` 按环境变量分流到 JPEG 路径（现有）或 WebCodecs 路径；两路径共用页面加载、`.part`/rename、abort 清理与 frame profile 骨架。
- mux 复用 `openImagePipe`（它是通用 stdin pipe，仅名字带 image；本 spec 不改名，避免无关扩散）。
- remotion 管线、静帧渲染（`renderStills` 仍走 PNG）、剪映导出均不涉及。

## 接口、数据与行为

### 环境变量

- `WKA_WEBCODECS=1`：开启 WebCodecs 路径。**严格模式**：浏览器不支持、`isConfigSupported` 否决、编码器报错、chunk 校验失败都直接报错失败，不静默回退 JPEG（否则 benchmark 与测试会测错对象）。未设置该变量时行为与现状完全一致。
- `WKA_WEBCODECS_BITRATE=<正整数 bps>`：覆盖默认码率，供 benchmark 码率梯子使用。非法值报错。

### 编码器配置

- codec 候选按序探测：`avc1.640034` → `avc1.4d0034`；`avc.format: 'annexb'`；`latencyMode: 'quality'`；`bitrateMode: 'variable'`；不设 `hardwareAcceleration`。两者都不支持时报错并列出实际环境。
- 默认 bitrate：`round(W × H × fps × 0.13)` bits/s，clamp 到 [500k, 20M]。依据：探索性实验 1080p30 用 8Mbps（≈0.1286 bits/px/frame）可运行；proxy 因分辨率/帧率已按比例降低，不再额外打折。该默认值只是原型起点，生产取值由 benchmark 报告决定。
- 关键帧：第 0 帧强制 key，之后每 `max(1, round(2 × fps))` 帧一个 keyframe（约 2 秒一个，便于后续剪辑定位；WebCodecs 没有 x264 的 scenecut 自适应，原型用固定间隔）。
- `alpha` 不做手工处理：宿主 canvas 本身以 `{ alpha: false }` 创建（wk.js 现状），编码输入无 alpha。

### 帧循环与背压

- 每帧一次 `page.evaluate`：先 `wk._renderAt`（与现状一致），再 `new VideoFrame(canvas, { timestamp, duration })`，`encoder.encode(frame, { keyFrame })` 后立即 `frame.close()`。
  - `timestamp = round(i × 1e6 / fps)` 微秒，`duration = round(1e6 / fps)` 微秒。容器时间戳由 ffmpeg 按 `-framerate` 重建，chunk timestamp 只用于编码器率控与顺序校验。
- 背压：encode 后若 `encoder.encodeQueueSize > 4`，在页面内等待（`setTimeout` 轮询），超过 5 秒未排空视为死锁报错。
- drain：编码器 output 回调把 chunk 拷贝进页面内数组；每次帧 evaluate 末尾批量取走并返回 `[{ timestamp, type, data: Uint8Array }]`。Node 侧收到即写入 ffmpeg stdin，写入与后续帧渲染/编码自然重叠。
- 帧循环结束后：evaluate 里 `await encoder.flush()`、最终 drain、`encoder.close()`，记录 flush 耗时。

### chunk 校验（Node 侧，写入前）

1. 每个 chunk 的 timestamp 必须严格大于前一个（单调递增 ⇒ 无 B 帧重排）。裸 annexb copy mux 无法表达解码序重排，而现有 concat 的 B 帧补偿依赖容器时间戳正确，因此原型直接禁止重排输出。
2. 最终 chunk 总数必须等于帧数（一帧一 chunk，无丢帧无融合）。
3. 首 chunk 必须是 key frame。
任一不满足：报错、abort ffmpeg、删 `.part`（复用现有清理路径）。

### mux

```
ffmpeg -hide_banner -loglevel error -y \
  -f h264 -framerate <fps> -i - \
  -c copy -movflags +faststart -f mp4 <out>.part
```

不加输出端 `-r`（探针证实结果相同，少一个变量）。ffmpeg 不重编码、不量化时间戳之外的任何处理；逐帧时间戳正确性由现有 `assertVideo` 在 `onDone` 兜底验证。

### frame profile 扩展

`WKA_FRAME_PROFILE` 在 WebCodecs 路径下继续输出同一 JSON 骨架；逐帧分解键改为该路径的真实分段（`renderMs`、`videoFrameMs`、`encodeSubmitMs`、`encodeWaitMs`、`drainMs`、`transportMs`、`ffmpegWriteMs`、`ffmpegEndMs`、`flushMs`）。JPEG 路径的输出结构与键完全不变。`frameBytes` 在 WebCodecs 路径下是编码后 chunk 字节（按返回批次归属到对应帧序号）。

## 约束、兼容性与非目标

- 未设 `WKA_WEBCODECS` 时渲染行为零变化；不加任何新 npm 依赖；不改版本号、不发布。
- 不改 worker 并行策略、不改 remotion 管线、不改 `renderStills`、不改剪映导出。
- WebCodecs 输出色彩为 full range bt709（探针实测 `yuvj420p`），与 x264 路径常见的 limited range `yuv420p` 不同：这不是错误，但 benchmark 必须用同一解码链路做 PSNR 对比并检查视觉有无色偏；色彩元数据写进报告。
- 编码器实现（软/硬编）随平台与 Chromium 版本不同，报告须记录实测环境的 `encoderConfig` 与 UA；跨平台一致性不在本 spec 验收内。
- 非目标：生产默认启用、自动 fallback、硬件编码调优、`quantizer`/CRF 对照实验自动化、剪映兼容性专项验证。

## 错误处理与运维

- `WKA_WEBCODECS=1` 且环境不支持：报错信息列出尝试过的 codec 字符串与 `isConfigSupported` 结果，提示去掉环境变量即回现状。
- 编码器 error 回调：记录到页面全局，下一次 evaluate 开头检查并抛出，附帧号与原始 message。
- 背压超时、chunk 校验失败、ffmpeg 中途退出：统一走现有 `abort → 杀编码进程 → 删 .part → 关页面` 清理，不留半成品；镜头缓存不受影响（`.part` 从不进缓存）。
- 失败恢复验收：渲染中途强制失败后，重跑（无论哪条路径）能利用既有缓存正常出片。

## 验收标准与测试

1. **集成正确性**：`WKA_WEBCODECS=1` 下渲染一支 ≥2 镜头的测试片（`wka render` 全流程），每镜 `assertVideo` 通过、成片 concat 后时间轴检查通过（帧数、逐帧时间戳、时长）。
2. **严格失败**：模拟 codec 不支持与编码器中途报错各一次，报错信息明确、无 `.part` 残留、进程不挂死。
3. **零回归**：未设环境变量时 `npm test` 全量通过、JPEG 路径 frame profile 结构不变。
4. **paired benchmark**：合成 2D 负载（沿用 bench-frame-transport fixture）+ 一个真实代表性风格（ink-wash 示范片片段），proxy 与 native 各一组；报告对比 wall time、逐帧分解、峰值 RSS、输出文件字节/码率、对 JPEG 路径输出的逐帧 PSNR（min/avg）、色彩元数据。
5. **报告**：`docs/wukong-code-project/reports/` 新增 WebCodecs 原型报告，含原始数据、环境信息与「是否进入生产接入 spec」的明确建议。
6. 全部测试 TDD：先写失败测试再实现。
