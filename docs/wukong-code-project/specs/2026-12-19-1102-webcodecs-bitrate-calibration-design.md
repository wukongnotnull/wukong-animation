# WebCodecs 码率/质量标定设计

跟踪 issue：#198。状态：已确认（用户授权 spec 默认通过）。

## 问题与目标

WebCodecs 原型（PR #197，已合并）的默认码率公式 `round(W×H×fps×0.13)` bits/s 只是原型起点。原型报告证实它在 ink-wash 上多花 42%–290% 文件字节而无视觉收益；`bitrateMode: 'quantizer'` 在当前 Chromium 不受支持，无法直接对齐 x264 CRF 语义，只能用 VBR 码率梯子实测。

已核实的事实依据：

- `WKA_WEBCODECS_BITRATE` 覆盖值已存在且进入缓存域（不同码率不互吃缓存），可直接驱动梯子。
- ffmpeg 8.0.1 带 `ssim` 与 `psnr` 滤镜；两路径输出同为 `yuvj420p` full range，可直接逐帧对比。
- 风格库每个风格有 1080p30 示范片（`plugin/skills/<id>/examples/`），真实内容覆盖编码器压力各异的画风。
- 原型报告测得：编码器 submit 0.03ms/帧、队列从不积压——即码率变化不会显著影响 wall time，标定只需关注质量/体积权衡。

目标：

1. 产出 proxy 与 native 的 bits/px/frame 默认值（可不同），有据可依。
2. 若结论与 0.13 不同，按 TDD 修改 `defaultBitrate` 并更新相关测试。
3. 报告归档，作为后续生产接入 spec 的输入。

## 架构与组件边界

```
每个风格×模式：
  JPEG 参考渲染（现状路径，crf16/crf23 x264）         ← 生产质量基线
  5 个梯子点渲染（WKA_WEBCODECS=1 + BITRATE 覆盖）
  逐梯子点：输出字节/实际码率 + SSIM(min/avg) + PSNR(min/avg) vs JPEG 参考
  边界梯子点：解码帧局部放大图归档
→ 质量-码率曲线 → 按决策规则选默认值 → 报告
```

- 新工具 `tools/bench-webcodecs-quality.mjs`：标定驱动。复用 `tools/bench-webcodecs.mjs` 的辅助函数（runRender、manifestSegments、probeVideo、psnrStats、示范片复制），为此给 `bench-webcodecs.mjs` 加「仅直接运行才执行 main」的 guard 并导出辅助函数（不改变其行为）。
- 不动管线实现本身；唯一可能的产品代码改动是 `defaultBitrate` 的常量/签名。

## 接口、数据与行为

### 梯子

bits/px/frame 五档：`[0.02, 0.04, 0.07, 0.13, 0.20]`，覆盖 0.13 现状两侧约一个数量级。换算 bps = bppf × 输出宽 × 输出高 × 输出 fps：

- native 1920×1080@30：约 1.24 / 2.49 / 4.35 / 8.06 / 12.44 Mbps
- proxy 960×540@15：约 0.16 / 0.31 / 0.54 / 1.01 / 1.56 Mbps

外加同一负载的 JPEG 参考渲染（每风格×模式一次，不是每档一次）。编码器实际码率以 ffprobe 实测为准并记录（低档位可能触及编码器内部下限，这就是要测的事实）。

### 负载

4 个风格，各取示范片**前两镜**片段（约 7–8 秒，足够码控稳定又有内容变化；音频配置剥离、cues 保留，与原型 benchmark 一致）：

| 风格 | 选择依据（编码器压力类型） |
| --- | --- |
| ink-wash | 近中性色 + 纸纹颗粒噪声 + 柔渐变 |
| cyber-hud | 高饱和霓虹/发光，考验色度子采样与矩阵 |
| data-viz | 大平色块 + 排版文字锐利边缘，考验 ringing/文字保真 |
| charcoal | 重颗粒素描，接近噪声的最坏情况 |

模式：proxy 与 native 各一组。总计每模式 4 风格 × (1 参考 + 5 档) = 24 次渲染，两模式 48 次。

### 度量

- 字节与实际码率：逐档逐镜 ffprobe（bit_rate）与文件大小。
- SSIM / PSNR：逐镜对 JPEG 参考同镜分段，ffmpeg 滤镜逐帧计算，记录 min/avg。参考系是「当前生产输出」，测的是与生产基线的偏离而非绝对质量——crf16/23 本身不是无损，此局限性写进报告。
- 视觉证据：每风格选「曲线拐点所在档」与「最低档」各抽一帧 2× 放大局部归档到报告 assets。
- wall time  informational 记录但不作为决策输入（原型已证码率对它影响微小）。

### 决策规则（已确认）

按模式分别决策：

1. 每风格画出 SSIM(avg)-bppf 曲线。**候选值 = 该风格满足 SSIM 均值阈值（native ≥ 0.98，proxy ≥ 0.95）的最低 bppf 档**；全部不满足时取梯子最高档并在报告标记该风格为风险。
2. **模式默认值 = 4 个风格候选值中的最大值**（取最严格，不让任何代表风格跌出阈值）。
3. 视觉抽查确认候选档无块效应、文字破损或色偏；若最低满足档视觉有疑，升一档并在报告说明。
4. 若结论与 0.13 一致，报告说明即可不改代码；若不同，`defaultBitrate` 按结论修改——proxy 与 native 值可不同，需要时给签名加 proxy 维度，调用处（`renderShotWebCodecs` 已能拿到 job.proxy）同步更新，常量改动走 TDD。

阈值依据：SSIM 0.98 通常对应视觉上难以察觉的差异、0.95 对预览用途足够；它们与「参考系即生产基线」配合，保证新路径不明显退化于现状。

## 约束、兼容性与非目标

- 不改版本号、不加 npm 依赖；管线默认行为（JPEG 路径）零变化。
- 非目标：生产启用/fallback 策略、多平台 codec 矩阵、剪映兼容性、VideoFrame 捕获成本优化、B 帧。
- 标定结论只在本机（macOS arm64 软编）有效；跨平台偏差属生产接入 spec 的验证项，报告注明。
- 48 次渲染的一次性成本接受（估 5–8 分钟），不为省时而缩短到单镜（单镜内容单一，曲线不可信）。

## 错误处理与运维

- 任一渲染失败：工具报错并附上风格/档位上下文，已完成的档位数据保留写出。
- 梯子渲染全部用临时片目录，不污染仓库与缓存。
- ffmpeg 度量失败按渲染失败处理。

## 验收标准与测试

1. 报告 `docs/wukong-code-project/reports/`：含每风格×模式的 SSIM/PSNR-码率曲线数据表、视觉放大图、按决策规则得出的 proxy/native 推荐值、风险与局限。
2. 若改 `defaultBitrate`：先改失败测试（单测断言新常量/签名），`tests/unit/webcodecs.test.mjs` 与集成测试全绿。
3. `npm test`、`npm run lint` 全量通过。
4. 全部 TDD；benchmark 工具变更不影响 `tools/bench-webcodecs.mjs` 既有行为（`--help` 级冒烟验证）。
