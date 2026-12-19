# WebCodecs 码率/质量标定设计

跟踪 issue：#198。状态：已确认（用户授权 spec 默认通过）。

> **修订 1（2026-12-19）**：初版实施中发现「对 JPEG 参考做 SSIM/PSNR」的方法论不成立，按根因调试证据改为「双路径对 pristine 画布真值」方法论。证据链：
>
> 1. 首轮烟测质量曲线全平且随码率微降（ink-proxy SSIM 0.8852→0.8793 横跨 10 倍码率）——压缩噪声不可能这样。
> 2. 饿死测试：码率降到 20kbps（体积 1/47），mean abs diff 仅 2.5→3.2/255——度量被恒定本底淹没。
> 3. 同配置重复渲染逐比特一致（diff = 0.000）——两路径各自完全确定，本底不是随机性。
> 4. 跨路径 diff 图为遍布全帧的均匀细噪声（含平坦区），无块效应结构——是 JPEG q0.92 压缩噪声，不是编码器伪影。
> 5. 结论：JPEG 参考本身是有损的，dev(jpeg, wc) ≈ 2.5/255 的本底**就是生产链自身的损耗**；任何码率都无法缩小它，因为它不在 WebCodecs 链里。对参考的偏高度量因此无法区分梯子档位——方法论必须改。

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
  JPEG 参考渲染（现状路径）+ 同 run 无损 PNG 真值捕获   ← 一次渲染两个产物
  5 个梯子点渲染（WKA_WEBCODECS=1 + BITRATE 覆盖）
  逐梯子点：输出字节/实际码率 + SSIM/PSNR(min/avg) vs pristine PNG 真值
  生产基线 bar：dev(JPEG 参考输出, pristine) —— JPEG 链自身的总损耗
  边界梯子点：解码帧局部放大图归档
→ dev-wc 曲线 vs dev-jpeg 水平线 → 按决策规则选默认值 → 报告
```

**核心修订：比较对象从「JPEG 参考输出」改为「pristine 画布帧」**。JPEG 输出不是金标准，是失真测量对象之一；两条链各自对真值的偏离才可比较：

- dev(jpeg-chain, pristine)：生产链总损耗（JPEG q0.92 捕获噪声 + x264 crf 量化），作为验收水平线。
- dev(wc-bitrate, pristine)：WebCodecs 链损耗。选「不比生产链更偏离真值」的最低档。

- 新工具 `tools/bench-webcodecs-quality.mjs`：标定驱动。复用 `tools/bench-webcodecs.mjs` 的辅助函数（runRender、manifestSegments、probeVideo、示范片复制），为此给 `bench-webcodecs.mjs` 加「仅直接运行才执行 main」的 guard 并导出辅助函数（不改变其行为）。
- 产品代码改动两处，皆严格增量：
  1. browser 管线 JPEG 路径加**测量用无损捕获**：`WKA_CAPTURE_PNG_DIR` 设置时，逐帧在原有 JPEG 捕获之外追加 `canvas.toDataURL('image/png')` 并写盘为 `<dir>/<shotKey>/<frame>.png`；视频输出照常产生，下游零影响。默认不设置时行为逐比特不变。
  2. 若结论与 0.13 不同，按 TDD 修改 `defaultBitrate`。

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
- pristine 真值：`WKA_CAPTURE_PNG_DIR` 在 JPEG 参考渲染的同一次 run 中捕获（帧时序两路径一致——渲染确定性已证：同配置重复渲染逐比特一致）。PNG 无损无子采样，是画布真值。
- SSIM / PSNR：RGB 域逐帧计算（先 `format=rgb24` 再比对——YUV 域会比对矩阵差而非画质，修订 1 证据）。逐镜对齐帧序号：视频第 i 帧对 PNG 第 i 帧。记录 min/avg。
- 生产基线：JPEG 参考输出同样对 pristine 计算 SSIM/PSNR，得 dev-jpeg 水平线。
- 视觉证据：每风格选「候选档」与「最低档」各抽一帧 2× 放大局部归档到报告 assets。
- wall time informational 记录但不作为决策输入（原型已证码率对它影响微小）。

### 决策规则（修订 1）

按模式分别决策：

1. 每风格画出 dev-wc(bppf) 的 SSIM/PSNR 曲线与 dev-jpeg 水平线。**候选值 = 该风格满足 `ssimAvg_wc ≥ ssimAvg_jpeg` 且 `psnrAvg_wc ≥ psnrAvg_jpeg` 的最低 bppf 档**——即「对真值的保真不劣于现行生产链」；全部不满足时取梯子最高档并在报告标记该风格为风险。
2. **模式默认值 = 4 个风格候选值中的最大值**（取最严格，不让任何代表风格掉过生产水平线）。
3. 视觉抽查确认候选档无块效应、文字破损或色偏；若最低满足档视觉有疑，升一档并在报告说明。
4. 若结论与 0.13 一致，报告说明即可不改代码；若不同，`defaultBitrate` 按结论修改——proxy 与 native 值可不同，需要时给签名加 proxy 维度，调用处（`renderShotWebCodecs` 已能拿到 job.proxy）同步更新，常量改动走 TDD。

规则依据：同一真值下的保真度比较是公平比较——dev-wc ≤ dev-jpeg 意味着观众看到的失真不会比现状更多。SSIM/PSNR 双指标同时要求是为防单一指标被特定内容欺骗（SSIM 对平区噪声敏感、PSNR 对均匀偏移敏感）。

## 约束、兼容性与非目标

- 不改版本号、不加 npm 依赖；管线默认行为（JPEG 路径）零变化。
- 非目标：生产启用/fallback 策略、多平台 codec 矩阵、剪映兼容性、VideoFrame 捕获成本优化、B 帧。
- 标定结论只在本机（macOS arm64 软编）有效；跨平台偏差属生产接入 spec 的验证项，报告注明。
- 48 次渲染的一次性成本接受（估 5–8 分钟），不为省时而缩短到单镜（单镜内容单一，曲线不可信）。

## 错误处理与运维

- 任一渲染失败：工具报错并附上风格/档位上下文，已完成的档位数据保留写出。
- 梯子渲染全部用临时片目录，不污染仓库与缓存。
- ffmpeg 度量失败按渲染失败处理。
- PNG 真值捕获失败（帧数不足/文件缺失）：该风格×模式整组作废报错——没有真值就无法度量，不允许静默退化。

## 验收标准与测试

1. 报告 `docs/wukong-code-project/reports/`：含每风格×模式的 SSIM/PSNR-码率曲线数据表、视觉放大图、按决策规则得出的 proxy/native 推荐值、风险与局限。
2. 若改 `defaultBitrate`：先改失败测试（单测断言新常量/签名），`tests/unit/webcodecs.test.mjs` 与集成测试全绿。
3. `WKA_CAPTURE_PNG_DIR` 捕获模式有集成测试：帧数正确、PNG 可解码、不设环境变量时无捕获文件且行为不变。
4. `npm test`、`npm run lint` 全量通过。
5. 全部 TDD；benchmark 工具变更不影响 `tools/bench-webcodecs.mjs` 既有行为（`--help` 级冒烟验证）。
