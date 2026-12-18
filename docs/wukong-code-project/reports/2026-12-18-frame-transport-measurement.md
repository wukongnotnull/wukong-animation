# browser 管线帧传输与编码管道测量

日期：2026-12-18
跟踪：#192
被测提交：`25c4caa5f3e79b20ccd571cf79fda3394564cb59`
原始数据：[2026-12-18-frame-transport-measurement.json](2026-12-18-frame-transport-measurement.json)

## 结论

在本次合成 2D 负载上，瓶颈明确位于**浏览器内 JPEG 编码（当前经 `canvas.toDataURL` 捕获）**，不是 Node base64 解码，也不是 ffmpeg stdin 写入：

- proxy（960×540、15fps 输出）：`canvas.toDataURL` 中位数 **5.56 ms/帧**，占逐帧路径 **64.1%**；跨进程往返剩余开销 **1.89 ms/帧**，占 **22.2%**。
- native（1920×1080、30fps 输出）：`canvas.toDataURL` 中位数 **18.98 ms/帧**，占逐帧路径 **78.1%**；跨进程往返剩余开销 **3.76 ms/帧**，占 **15.4%**。
- Node base64 解码只有 **0.04–0.07 ms/帧**（0.3%–0.5%）；ffmpeg 单帧写入只有 **0.55–1.08 ms/帧**（4.4%–6.4%）。缓冲复用或只优化 Node 解码不会解决主要成本。
- 即使把传输和解码完全降为零，理论上限也只覆盖当前逐帧路径的约 **15.7%（native）/ 22.7%（proxy）**；下一轮主要方向应是减少或绕开浏览器内逐帧 JPEG 编码，而不是先做二进制传输。

本批只完成测量与方向评估；没有改 worker 策略、CDP screencast、二进制帧传输、WebCodecs 或 ffmpeg 生产管道。

## 测量对象与方法

机器：Apple M1 Pro，10 逻辑核，16 GiB RAM，macOS arm64（Darwin 27.2.0），Node v25.8.1，Playwright 1.66.0。`WKA_WORKERS=1`，测量单镜、单 worker，避免多镜并行把耗时重叠在一起。

负载由 `tools/bench-frame-transport.mjs` 临时生成：1920×1080 设计尺寸、30fps、2 秒、单层 canvas 2D 合成图形与文字。proxy 实际输出 960×540/15fps，共 30 帧；native 输出 1920×1080/30fps，共 60 帧。该负载只用于性能归因，不是任何正式风格的视觉基准，也不能代表 shader、WebGL 或复杂排版镜头。

每种模式连续跑 3 轮；下表取每轮汇总值的中位数。逐帧路径分母定义为 `page.evaluate` 总耗时 + Node base64 解码 + ffmpeg 单帧写入，不包含 ffmpeg 收尾。`transportMs` 是 `page.evaluate` 总耗时减去浏览器内 `_renderAt` 与 `toDataURL` 的剩余量，包含协议、序列化、调度和事件循环开销。profiling 打开后会多返回一个对象并增加计时调用，所以绝对值有少量测量开销；集成测试确认 profiling 开关不改变输出字节。

命令：

```bash
node tools/bench-frame-transport.mjs --out /tmp/wka-frame-final/proxy-N.json
node tools/bench-frame-transport.mjs --native --out /tmp/wka-frame-final/native-N.json
```

## 分段结果

| 模式 | 帧数 | JPEG/帧 | render ms/帧 | toDataURL ms/帧 | transport ms/帧 | decode ms/帧 | ffmpeg write ms/帧 | ffmpeg end 摊销 ms/帧 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| proxy 中位数 | 30 | 72.9 KiB | 0.687 | 5.560 | 1.892 | 0.039 | 0.551 | 4.802 |
| native 中位数 | 60 | 301.8 KiB | 0.438 | 18.983 | 3.758 | 0.072 | 1.081 | 4.777 |

逐帧路径占比（不含 ffmpeg end）：

| 模式 | render | toDataURL | transport | decode | ffmpeg write |
| --- | ---: | ---: | ---: | ---: | ---: |
| proxy | 6.9% | 64.1% | 22.2% | 0.5% | 6.4% |
| native | 1.8% | 78.1% | 15.4% | 0.3% | 4.4% |

逐轮波动见原始 JSON。native 三轮 `toDataURL` 分别为 19.23、18.98、18.60 ms/帧，结论稳定；proxy 三轮为 5.56、5.47、6.20 ms/帧。ffmpeg 收尾在短镜头上摊销约 4.8 ms/帧，但它是每镜尾部成本，不能与逐帧传输成本直接相加后外推所有片长。

## 备选方向评估

### 1. 二进制传输 / WebSocket 中继

当前 transport + decode 的理论上限是逐帧路径的 15.7%–22.7%。浏览器可以用本地 WebSocket binary frame 绕过 CDP 字符串往返，但这只能处理传输和 Node 解码，不能降低占 64%–78% 的浏览器 JPEG 编码。它可以作为后续配套优化，不应作为主方向。

### 2. CDP screenshot / screencast

探索性 1920×1080 微基准中，`page.screenshot({ type: 'jpeg', quality: 95 })` 的 Node 侧中位数为 **48.7 ms/帧**；同一画布直接 `toDataURL` 为 **19.2 ms/帧**（尚未加当前 transport）。screenshot 还要经过合成器与整页捕获，本负载下明显更慢。screencast 是异步管线，语义不同，不能由 screenshot 完全判死刑；但它引入帧边界、ack、丢弃/重复帧与精确 seek 对齐问题。在现有证据下优先级低。

### 3. `toBlob`、异步捕获与帧内重叠

同一画布上 `toBlob` 中位数 **18.2 ms/帧**，另加 blob 转 dataURL 约 **0.6 ms/帧**，与直接 `toDataURL` 的 **19.2 ms/帧**基本相同；这说明 `toDataURL` 的主要成本是 JPEG 编码，base64 字符串化只占很小部分。把 `toBlob` 与后续帧绘制重叠做探索性测试，并发 1/2/4/8 的吞吐分别为约 **16.6/16.9/17.0/17.8 ms/帧**，没有收益；四帧完整 SHA-256 对比一致，说明快照语义本身可行，但当前 Chromium 路径没有提供额外吞吐。单靠把 `toDataURL` 换成 `toBlob` 不是优化。

### 4. 原始像素 / 帧缓冲复用

1920×1080 `getImageData` 探索性中位数 **10.1 ms/帧**，RGBA 原始帧 **7.9 MiB/帧**。这还没计入跨进程传输；相比 JPEG 约 302 KiB/帧，传输压力会大幅增加。Node 侧 decode 当前不足 1%，帧缓冲复用不是瓶颈。

### 5. ffmpeg 管道与 worker

ffmpeg 单帧写入占比小，说明 stdin 背压不是首要问题；收尾成本存在，但 x264 已经多线程运行。对 native benchmark 子进程树做约 50ms 间隔的 CPU 时间增量采样：整段平均约 **0.69 核**，编码尾部短窗口峰值约 **6.6 核**，峰值 RSS 约 **1.0 GiB**。这说明串行捕获阶段有并行化空间，但 x264 收尾已经会短时使用多核；它不能作为直接提高 worker 的证据。当前 worker 只按镜头并行，也不能加速单个长镜头内部逐帧捕获。若要调整并发，下一轮需要单独测量多镜头、单长镜头分页并行、内存峰值、帧顺序和失败恢复，不在本批实施。

### 6. WebCodecs / 浏览器内视频编码

`file://` 宿主页在 Chromium 中是 secure context，`VideoEncoder` 可用；探索性 `avc1.640034`、8 Mbps、annexb、1920×1080/30fps 编码 60 帧用时 **606.8 ms**（约 **10.11 ms/帧**），其中同步 submit 调用约 **7.21 ms/帧**、flush 约 **0.31 ms/帧**，其余约 **2.17 ms/帧**是队列节流与调度等待；输出约 **27.7 KiB/帧**。它显著绕开“逐帧 JPEG 编码 → 传输 → ffmpeg JPEG 解码 → x264 再编码”的双重压缩路径，是最值得后续原型验证的方向。

这个数字不能直接当生产提速承诺：没有包含 chunk 传出、MP4 mux、关键帧策略、码率/质量匹配、色彩元数据、跨平台 codec 可用性、失败恢复或视觉回归。下一步若要实施，应先写独立 spec 和原型，明确 CRF/bitrate 对照、PSNR/SSIM 或视觉基准、时间戳与 concat 兼容性。

## 实现与回归证据

- browser pipeline 新增 `WKA_FRAME_PROFILE=/path/to/profile.json`，默认关闭；开启后写 schemaVersion 1 JSON。
- `tools/bench-frame-transport.mjs` 生成独立临时 fixture，不读用户影片，不写仓库基准。
- 失败测试先行：profiling 集成测试最初因没有 profile 文件失败；bench 汇总单测最初因模块不存在失败。
- 当前实现后：`node --test tests/unit/frame-transport-bench.test.mjs tests/integration/frame-transport.test.mjs` 为 **3/3 通过**。
- 集成测试同时验证默认不写 profile、开启后渲染成功、指标字段非负，以及 profiling 开/关两套独立 fixture 的 mp4 字节完全一致。
- `npm run lint` 通过。

## 边界

- 数据来自同一台 M1 Pro、同一合成 2D 负载、单 worker；不能外推到所有风格、WebGL/shader、多镜并发、Windows/Linux、不同 CPU 或真实长片。
- proxy 模式 JPEG quality 为 0.85，native 为 0.95；两组不是同画质对照，只用于分别理解日常小样与终稿路径。
- `transportMs` 是剩余量，不是精确 CDP 协议耗时；其中包含序列化和调度。
- 探索性 screenshot、toBlob、getImageData、WebCodecs 数据用于方向判断，不是生产验收基准；原始摘要已放入 JSON 的 `exploratory` 部分。
- 本批没有修改生产编码路径；所有优化结论均需后续单独 spec、TDD 和视觉回归验证。
