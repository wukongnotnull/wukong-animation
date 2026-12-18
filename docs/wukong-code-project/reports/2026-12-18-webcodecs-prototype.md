# WebCodecs 帧捕获与编码原型验证报告

日期：2026-12-18
跟踪：#196
被测提交：`6b7ae789279e5490005fd890124e38502a4876d3`
spec：[../specs/2026-12-18-1720-webcodecs-frame-encoding-prototype-design.md](../specs/2026-12-18-1720-webcodecs-frame-encoding-prototype-design.md)
原始数据：[2026-12-18-webcodecs-prototype.json](2026-12-18-webcodecs-prototype.json)

## 结论

**原型验证了技术可行性：WebCodecs 路径的输出能完整接入现有镜头缓存、concat 与逐帧时间轴检查，且在真实 1080p 负载上端到端快 1.46×（重复运行在 1.46–1.57× 间波动）、峰值内存降到约 1/6、CPU 降到约 1/4，视觉质量与 JPEG 路径难以区分。建议进入生产接入 spec，但接入前必须先解决码率/质量标定与多平台验证。**

关键数字（ink-wash《寒江》1080p30、360 帧、native）：

- 端到端 wall time：JPEG 15.0s → WebCodecs 10.3s，**1.46×**（前一轮测量为 15.5s → 9.9s、1.57×，运行间波动主要来自 JPEG 路径的 x264 重编码）。
- 逐帧捕获+传输路径（不含绘制本身）：38.9ms/帧 → 20.1ms/帧，**约 1.9×**；`page.evaluate` 全程 43.7ms/帧 → 25.8ms/帧。
- 峰值 RSS 1346MB → 224MB；CPU 9.6s → 2.5s（JPEG 的 base64 字符串与 x264 重编码成本消失）。
- ffmpeg 收尾摊销 2.5ms/帧 → 0.03ms/帧（不重编码，copy mux 几乎无成本）。

同时发现两个必须正视的事实：

1. **瓶颈转移到了 `new VideoFrame(canvas)`**：1080p native 下 15.8ms/帧（画布位图捕获），编码器提交只要 0.03ms/帧且队列从未积压（encodeWaitMs=0）。再下一步的优化方向是捕获环节（如 OffscreenCanvas、硬件路径），不是编码器。
2. **默认码率公式在 ink-wash 上多花了 42%–290% 的文件字节**（native 6.7MB vs 4.7MB；proxy 1.38MB vs 0.35MB），却没有可察觉的视觉收益。原型默认值只是起点，生产接入前必须用码率梯子做质量标定。

## 测量对象与方法

机器：Apple M1 Pro，10 逻辑核，16GiB RAM，macOS arm64，Node v25.8.1，Playwright 1.66.0（headless Chromium），ffmpeg 8.0.1。

负载两种：

- **合成 2D 负载**：与 bench-frame-transport 相同的画法（160 个半透明圆、9 条波形线、12 行文字），1920×1080@30fps 2 秒。
- **真实风格负载**：ink-wash 示范片《寒江》全片 3 镜 12 秒 1920×1080@30fps（音频配置剥离，画面无影响；cues 保留）。

每种负载 proxy（960×540@15）与 native（1920×1080@30）各一组，同一片目录内容复制两份分别冷跑 `wka render`（JPEG）与 `WKA_WEBCODECS=1 wka render`。逐帧分解来自 `WKA_FRAME_PROFILE`；RSS/CPU 为 `ps` 进程组 100ms 采样近似值（短寿进程会漏，只用于量级对比）；PSNR 用 ffmpeg `psnr` 滤镜逐镜对比两路径分段；视觉检查抽取每镜 2s 处帧与 2× 放大局部。

命令：`node tools/bench-webcodecs.mjs --out <report.json>`。

## 分段结果

### 端到端

| 负载 | 帧数 | JPEG wall | WebCodecs wall | 加速比 | JPEG 峰值 RSS | WebCodecs 峰值 RSS | JPEG CPU | WebCodecs CPU |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| synthetic proxy | 30 | 2.7s | 1.7s | 1.63× | 227MB | 157MB | 0.9s | 0.7s |
| synthetic native | 60 | 3.7s | 2.7s | 1.37× | 724MB | 181MB | 4.0s | 1.1s |
| ink proxy | 180 | 4.7s | 4.3s | 1.09× | 237MB | 169MB | 1.1s | 1.1s |
| ink native | 360 | 15.0s | 10.3s | **1.46×** | 1346MB | 224MB | 9.6s | 2.5s |

proxy 加速比低于 native：小分辨率下逐帧绝对成本小，wall time 里浏览器启动、页面与字体初始化等固定开销占比大。ink proxy 逐帧 evaluate 仍有 13.8ms → 10.7ms（1.29×）的改进，只是被固定成本稀释。短片的 proxy 小样收益有限，收益集中在 native 与长片。

### 逐帧分解（ink native，ms/帧）

| 阶段 | JPEG 路径 | WebCodecs 路径 |
| --- | ---: | ---: |
| 绘制 renderMs | 5.83 | 5.72 |
| 捕获（toDataURL / VideoFrame） | 30.98 | 15.84 |
| 编码提交+等待+drain | —（含在捕获后重编码） | 0.03+0.00+0.00 |
| transport（协议/序列化残余） | 6.88 | 4.15 |
| Node decode | 0.12 | — |
| ffmpeg 单帧写入 | 0.98 | 0.08 |
| ffmpeg 收尾摊销 | 2.50 | 0.03 |
| **evaluate 全程** | **43.68** | **25.75** |

编码器本身几乎零成本进入关键路径：submit 0.03ms/帧，`encodeQueueSize` 从未超过背压阈值（quality 延迟模式软编实时跟得上 1080p30）。压缩后的 chunk 只有 18.6KB/帧（JPEG 捕获为 623KB/帧），传输与写入成本同步消失。

## 质量与色彩

- **视觉检查**：《寒江》每镜 2s 处帧与 2× 放大局部对比，构图、墨色、纸纹颗粒一致，难以区分（[JPEG 局部](assets/2026-12-18-webcodecs-s01-jpeg-crop.png) / [WebCodecs 局部](assets/2026-12-18-webcodecs-s01-wc-crop.png)）。
- **RGB 域数值**：s01@2s 全帧逐通道平均绝对差 2.16/255（R/G/B 三通道几乎一致），最大差 23 集中在纹理边缘。三通道均匀说明**没有色度矩阵导致的系统性色偏**。
- **PSNR（YUV 域，逐镜 min/avg）**：ink native 37.0/41.2–41.6dB，ink proxy 39.2–39.6/39.6–39.9dB，synthetic native 42.4/42.8dB，synthetic proxy 37.1/37.4dB。min 与 avg 的差距说明最差帧是个别帧而非整体漂移。注意这些值是**保守下界**：纸纹颗粒本质接近噪声，两条路径独立量化噪声时即使视觉等价也会拉低 PSNR；且 PSNR 在 YUV 域计算，JPEG 路径标 bt470bg、WebCodecs 标 bt709，矩阵不同本身贡献差异（对 ink-wash 这类近中性色内容影响很小，对高饱和内容影响更大）。
- **色彩元数据**：两条路径输出都是 full range `yuvj420p`（JPEG 路径因 mjpeg 解码输出 full range 且 x264 直接接受而未做范围压缩；标 bt470bg/pc，WebCodecs 标 bt709/pc）。差异在 matrix 标记：JPEG 走 JFIF/bt601 惯例，WebCodecs 按 canvas sRGB 走 bt709。各自按标记解码都能正确还原；混用解码器忽略标记时理论上有轻微差异，生产接入 spec 需要决定统一策略。

## 原型过程中发现并修复的缺陷（已进测试）

1. **裸流 mux 时间戳漂移**：h264 demuxer 按 `-framerate` 生成的时间戳在自身 timebase 量化，15/30fps 等除不尽微秒的帧率下逐帧累积（30 帧约 2µs）超出 `assertVideo` 容差。修复：`-bsf:v setts=pts=N/(TB*fps):dts=...:duration=...` 按帧序号整体重建（concatVideo 同款思路），修复后 30fps 逐帧误差 <0.33µs（显示舍入）。
2. **缓存域污染**：镜头缓存 key 不含编码路径，开/关 `WKA_WEBCODECS` 会互相吃缓存，违反严格模式。修复：key 加 `-wc`（及码率覆盖）后缀，两域共存互不命中，集成测试锁定。

## 失败恢复验证

集成测试覆盖：codec 全不支持时报错列出候选与回退提示；注入同步/异步编码器错误均经 evaluate 传播为渲染失败；中途失败无 `.part` 残留、无 ffmpeg 遗留进程、缓存不污染，修复后重跑命中正常镜头缓存完成全片。`WKA_WEBCODECS_BITRATE` 非法值在渲染前报错。

## 限制

- 单平台单机器（macOS arm64 headless Chromium，软编）。Windows/Linux CI、硬件编码、非 headless 行为未验证；`prefer-hardware` 在本探针环境不支持。
- `bitrateMode: 'quantizer'` 不受支持，无法直接对齐 x264 CRF 语义；码率/质量标定只能走 VBR 码率梯子。
- 合成负载不代表 shader/WebGL/复杂排版镜头；ink-wash 只是 140 种风格之一。
- RSS/CPU 为近似采样。

## 生产接入建议

建议进入生产接入 spec，前置工作：

1. **码率/质量标定**：用 `WKA_WEBCODECS_BITRATE` 梯子（如 2/4/8/12Mbps@1080p30）在 3–5 个代表性风格（含高饱和、细纹理、大色块）上测 PSNR/SSIM/视觉与文件大小，定出 proxy/native 默认值；当前 0.13 bits/px/frame 在 ink-wash 上明显偏高（proxy 字节 3.90×、native 字节 1.42× 于 JPEG 路径）。
2. **捕获成本攻坚**：`new VideoFrame(canvas)` 15.8ms/帧@1080p 是新瓶颈；评估 OffscreenCanvas、`transferToImageBitmap`、硬件/零拷贝路径，或在 spec 中接受现状（即使现状也已有 1.57×）。
3. **多平台验证**：Linux CI runner 与 Windows 的 codec 支持矩阵、色彩标记一致性。
4. **fallback 策略**：生产模式应自动回退 JPEG 还是可配置严格；灰度开关形态（项目级/全局）。
5. **剪映兼容性**：annexb copy mux 的 mp4 在剪映草稿链路的表现需专项验证。
6. **B 帧**：当前严格禁止重排；若未来编码器默认开 B 帧或要更高压缩率，需要重设计 mux 时间戳方案（容器可表达重排，但裸流输入按帧序号重建时间戳的前提不再成立）。
