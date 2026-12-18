# WebCodecs 帧编码原型实施计划

目标：在 browser 管线内实现 opt-in 的 WebCodecs H.264 编码路径，验证其接入现有时间轴/concat 检查并产出 paired benchmark 报告（spec：`docs/wukong-code-project/specs/2026-12-18-1720-webcodecs-frame-encoding-prototype-design.md`）。

架构：页面内 `VideoFrame(canvas) → VideoEncoder(annexb)`，chunk 批量传出，Node 校验顺序后写 ffmpeg raw h264 copy mux；默认 JPEG 路径不变。

技术栈：Node.js 20+、Playwright Chromium WebCodecs、ffmpeg；无新依赖。

全局约束（摘自 spec）：未设 `WKA_WEBCODECS` 时渲染行为零变化；不加 npm 依赖；不改版本号；严格模式不静默回退；TDD 先写失败测试。

## 文件

| 文件 | 职责 |
| --- | --- |
| `plugin/engine/pipelines/browser/webcodecs.mjs` | 新建：codec 候选与选择、bitrate/关键帧计算、env 解析、页面脚本（init/frame/finish）、chunk 流校验 |
| `plugin/engine/pipelines/browser/index.mjs` | 修改：`renderShot` 按 env 分流；WebCodecs 路径的帧循环、背压 drain、mux、profile 采集 |
| `tests/unit/webcodecs.test.mjs` | 新建：纯逻辑单测 |
| `tests/integration/webcodecs.test.mjs` | 新建：端到端渲染、严格失败、恢复、profile 结构 |
| `tools/bench-webcodecs.mjs` | 新建：paired benchmark（合成 + 真实风格，proxy/native） |
| `docs/wukong-code-project/reports/<date>-webcodecs-prototype.md` | 新建：测量报告与生产接入建议 |

## 任务

### 任务 1：纯逻辑模块与单测

产出 `webcodecs.mjs` 的 Node 侧纯函数：`webcodecsEnabled(env)`、`parseBitrate(env)`、`defaultBitrate(W,H,fps)`、`keyframeInterval(fps)`、`codecCandidates()`、`createChunkValidator()`（单调性/首帧 key/总数校验）。

步骤：
1. 写 `tests/unit/webcodecs.test.mjs`：bitrate 公式与 clamp、env 非法值报错、keyframe 间隔、validator 单调/乱序/数量/首帧 key。
2. `node --test tests/unit/webcodecs.test.mjs` 确认失败。
3. 实现 `webcodecs.mjs` 纯函数部分。
4. 测试通过，`git commit`。

### 任务 2：页面脚本与管线分流（happy path）

产出：`webcodecs.mjs` 页面函数（init/frame/finish，序列化注入）、`index.mjs` 分流、`tests/integration/webcodecs.test.mjs` 首个用例。

步骤：
1. 写集成测试：`WKA_WEBCODECS=1 wka render` 两镜头测试片，每镜 `assertVideo` 通过、成片 `inspectVideo` 帧数/时间戳正确；未设 env 的对照组走 JPEG（分段字节含 mjpeg→x264 特征，frame profile 键结构不变）。
2. 运行确认失败（当前无此路径，渲染仍走 JPEG——以「输出确为 WebCodecs 路径产物」断言失败为准：如 `.cache` 分段 pix_fmt 为 yuvj420p）。
3. 实现页面 init（isConfigSupported 探测、encoder 创建、error 回调记录）、frame（renderAt→VideoFrame→encode→close→背压→drain）、finish（flush→drain→close）；`index.mjs` 分流与 mux。
4. 测试通过，`git commit`。

### 任务 3：严格失败与恢复

步骤：
1. 写测试：浏览器直接驱动页面函数——bogus codec init 报错列出候选；encode 中途注入异常后后续 evaluate 报错传播；`WKA_WEBCODECS_BITRATE` 非法值报错。
2. 写测试：渲染中途镜头 render 抛错 → 无 `.part` 残留、缓存未污染；修复后重跑成功且缓存命中正常镜头。
3. 运行确认失败（如错误信息不够明确），补齐实现。
4. 测试通过，`git commit`。

### 任务 4：frame profile 扩展

步骤：
1. 写测试：`WKA_WEBCODECS=1` + `WKA_FRAME_PROFILE` 输出含 `videoFrameMs/encodeSubmitMs/encodeWaitMs/drainMs/flushMs` 键；JPEG 路径 profile 键不变（回归断言）。
2. 实现 metrics 采集。
3. 测试通过，`git commit`。

### 任务 5：benchmark 工具与报告

步骤：
1. `tools/bench-webcodecs.mjs`：合成 fixture（复用 bench-frame-transport 画法）+ ink-wash 真实风格片，proxy/native 各一组 paired 运行；采样进程组峰值 RSS；逐镜 PSNR 对比（复用 `psnrMin`）；输出 JSON。
2. 运行 benchmark，写报告 `docs/wukong-code-project/reports/`：wall time、逐帧分解、RSS、码率/字节、PSNR、色彩元数据、失败恢复结论与生产接入建议。
3. `npm test`、`npm run lint`、`npm run test:browser` 全量验证。
4. 提交、推送、开 PR、更新 issue #196。
