# videoFrameMs 光栅 flush 攻坚：机制调查报告

- issue：#207
- 日期：2026-12-19
- 结论：**原命题机制上无解，且在生产规模下已无需解**——光栅无法移出逐帧关键路径（Chromium 无延迟光栅 API），但现有 lane 并行架构已将其并行化到接近理论极限。九个攻击向量全部获得机制级判定，方向关闭。

## 背景与命题

#203/#205 的 frameProfile 一致指向 `new VideoFrame(canvas)` 触发的延迟光栅 flush（proxy ink-wash 6-11ms/帧，占 WC 路径帧成本 60-80%）。命题：把光栅从逐帧关键路径挪走（worker 卸载/流水线化/GPU）。

## 攻击向量判定总账

全部实验在 Apple M1 Pro / macOS 上完成，内容负载为模拟 ink-wash 成本画像的合成重绘制（40 径向渐变+shadowBlur 描边，960×540），工具留存于 `tools/probe-raster-offload.mjs`、`tools/probe-raster-lane-scaling.mjs`。

| # | 向量 | 判定 | 关键证据 |
| --- | --- | --- | --- |
| 1 | createImageBitmap 异步光栅 | **死** | 光栅在调用内同步完成：launch 本身 5.9ms；重叠构造流水线收益 -4%（噪声） |
| 2 | transferToImageBitmap 推迟光栅 | **死** | 转移调用强制同步光栅 6.26ms/f，之后 vf 仅 0.06ms |
| 3 | 位图传 worker、光栅计在 worker | **死** | worker 侧 vf=0.01ms——光栅在主线程转移前已付清 |
| 4 | GPU 光栅（真 Metal）单 lane | 边缘 | vf 6.31→0.05ms（126×），但回读成本转嫁编码管线，端到端仅 7.3→5.0-6.0ms/f |
| 5 | GPU 光栅在生产规模（4-6 lanes） | **零收益** | 与软件光栅收敛到同一吞吐 2.35ms/f；CPU 减半（102% vs 235%）但 wall 相同 |
| 6 | VideoToolbox 硬件编码 | **死** | prefer-hardware 吞吐与软编完全一致（~3.2ms/f）、输出字节数逐比特相同——静默回落，从未启用 |
| 7 | latencyMode realtime | **死** | 按墙钟 pacing（540p 39.4ms/f≈25fps 实时节速），为直播采集设计，离线渲染不可用 |
| 8 | 进程隔离（--process-per-tab/独立 context） | ~5% | 2.37→2.26ms/f，非瓶颈 |
| 9 | willReadFrequently / alpha:false | **零** | 首轮 22% 收益是 warmup 假象；乱序三轮复测四项全等（~5.7ms/f） |

## 核心机制事实（为未来存档）

1. **Chromium 2D canvas 没有延迟光栅转移 API**。所有首次读像素路径（VideoFrame 构造、createImageBitmap、transferToImageBitmap、getImageData）在调用线程同步光栅。光栅成本机制上无法移出渲染线程。
2. **光栅是单线程的**：单 lane 重负载渲染时浏览器进程 CPU 仅 75-80%。Skia 软件光栅不内部并行。
3. **lane 并行近线性到 3、饱和于 4-6**：1 lane 7.8ms/f → 3 lanes 2.68ms/f（2.92×）→ 4 lanes 2.37（3.05×）→ 6 lanes 2.32。4+ lane 后单 lane 退化（7.2→9.1ms/f，非 CPU 饱和——168-269% / 1000%），争用源为内存/缓存级，进程隔离无效。
4. **GPU 光栅的收益形式是 CPU 而非 wall**：同吞吐下 CPU 减半。对视频导出场景无用户可见价值；且像素与软件光栅不逐比特一致（采样 max diff 11/255），引入跨平台回归基线风险。**不采纳**。
5. **编码器吞吐**（openh264 quality，annexb）：540p 3.1-3.5ms/f、1080p 5.4ms/f，已在 lane 间并行；bitrate 2M vs 8M 无速度差。由于主线程成本（render+raster 7-9ms/f）高于编码吞吐，编码器在生产中永不饱和——不是瓶颈。
6. **生产已达地板附近**：probe 测得 4 lanes 聚合吞吐 2.37ms/f；生产 proxy 3 workers 有效 ~3.3ms/f（含固定成本）。lane 架构剩余空间 ≤30%。

## 对生产架构的结论

原命题「光栅占帧成本 60-80%」在**单 lane 视角**成立，但**系统视角**不成立：#203（workers=3）+#205（镜内分段）已把光栅并行分发到多个 lane，聚合吞吐接近 Chromium 架构允许的地板。继续压缩逐帧成本的剩余杠杆排序：

1. **固定成本削减**（per-job ~1.1s 的 launch/probe/concat/review；per-chunk ~86ms+编码器初始化）——短片渲染的最大稀释项，机制上可压缩（page 复用、probe 缓存、并发 launch）
2. workers 3→4：probe 支持 ~12% 规模收益，但 #203 梯子实测噪声大，证据不足，不动
3. GPU 光栅：wall 零收益+确定性风险，明确排除

## 诚实记录：本调查证伪的直觉

- 「位图转移是零拷贝引用」→ 转移本身强制光栅（向量 2/3）
- 「GPU 光栅免费就是胜利」→ 回读把成本原样搬回（向量 4/5）
- 「硬件编码是终极答案」→ Chromium/macOS WebCodecs 根本未启用（向量 6）
- 「canvas attrs 白捡 22%」→ warmup 测量假象（向量 9）——性能测量必须 warmup+乱序+重复，本项目 probe 纪律已固化此条

## 产物

- `tools/probe-raster-offload.mjs`：光栅卸载机制探针（向量 1-3）
- `tools/probe-raster-lane-scaling.mjs`：lane 扩展性×软件/GPU 矩阵探针（向量 4/5/8）

方向关闭。性能战役的后续杠杆在固定成本削减，另立 issue 跟踪。
