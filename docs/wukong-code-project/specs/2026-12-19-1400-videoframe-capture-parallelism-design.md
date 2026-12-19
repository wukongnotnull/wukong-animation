# 预览渲染并行化设计：VideoFrame 捕获攻坚的测量结论与转向（issue #203）

## 背景与机制查明

issue #203 的原始命题是「`new VideoFrame(canvas)` 捕获 15.8ms/帧是新瓶颈」。五轮受控探针（1080p/540p、简单/重负载内容、编码器活跃/空闲、加速画布开/关）查明真机制，**原始命题不成立**：

### 事实链

1. **construct 成本 = 延迟光栅 flush，不是捕获/拷贝**。2D canvas 的绘制调用只是录制显示列表（recordMs ~1ms），实际 Skia CPU 光栅被推迟到首次读像素时同步执行。判据实验：construct 前先用 `getImageData(0,0,1,1)` 强制 flush，之后 construct 仅 0.08ms——**像素拷贝几乎免费**，15.8ms 里光栅占绝大多数。
2. **传输优化路线全部证伪**：
   - OffscreenCanvas/ImageBitmap/零拷贝路线无收益——拷贝本就免费；
   - `willReadFrequently` 不改变延迟光栅行为（总成本不变）；
   - 加速画布（GPU 进程光栅）construct 确实降到 0.12ms，但端到端 wall 恶化 13 倍（69ms→895ms/帧）——SwiftShader 光栅+回读在编码器侧串行化，与 JPEG 路径 grab 从 76ms 涨到 1731ms 互相印证。**`--disable-accelerated-2d-canvas` 对本项目两条路径都是正确选择，不动**。
3. **页内自治循环 vs 逐帧 evaluate：节省 <0.5ms/帧**（1080p 7.03→6.60ms），CDP 往返不是瓶颈，架构改动不值。
4. **真实负载是光栅密集**：ink-wash proxy（960×540）28.9ms/帧——是探针中度负载（4.5ms）的 6 倍。光栅成本主导 proxy 预览 wall time。
5. **帧独立性是已交付契约**：`renderStills`（wka still 接触表）直接跳帧渲染任意时间戳，不渲染前序帧——镜头渲染必须是 (seed, frame) 的纯函数，否则接触表功能早已损坏。examples 全部示范片无 state 跨帧突变。
6. **proxy/daily workers=1 是 JPEG 时代的内存遗产**（2026-10-30 报告：峰值 RSS 848MiB+、用户批准的平衡方案）。WebCodecs 路径峰值内存已降至 1/6（224MB vs 1346MB），约束前提已变。
7. **并行安全性已被 native 验证**：正式渲染 workers=2 按镜头并行已久，逐比特确定性成立（#198 重复渲染实验）；worker 间共享一个 browser 实例、各自开独立 page（独立 renderer 进程、独立主线程）——多 page 光栅真正并行。

### 结论

光栅是内在成本、无法消除，但它在单页面主线程**串行**执行，而 proxy/daily 只用 1 个 worker——多核机器在预览时大量闲置。**唯一的大杠杆是并行化**，不是捕获路径优化。

## 设计

### 范围

只改 browser 管线 proxy/daily 的 worker 并行度默认值与配套验证。native 已是 workers=2，不改；镜内分段并行（frame-level）记录为后备方向，仅当镜头级并行被证明长尾主导时才另开 spec。

### 任务 1：workers 梯子测量（先行决策实验）

工具 `tools/bench-proxy-workers.mjs`：

- 负载：ink-wash（光栅密集）与 cyber-hud（矢量+文字，另一种剖面）示范片各截取前 2 镜，`--proxy` 渲染；
- 梯子：WKA_WORKERS = 1 / 2 / 3 / 4（受 min(todo.length, workers) 约束，2 镜最多 2 有效——梯子相应调整或增至 4 镜，以实际生效并行度为准）；
- 每配置测量：wall time、进程树峰值 RSS（采样 ps，含 helper 进程）、CPU 累计、输出分段 SHA-256；
- 每次渲染前清对应缓存分段，确保真实渲染；为避免字体/依赖噪声，先热身一次；
- JPEG 路径（WKA_WEBCODECS=0）加测一组对照——默认值变更对两条路径同时生效，内存评估必须覆盖差的那个。

**决策规则**：

- wall 缩放效率 = (wall₁/wall_N) / N。N=2 效率 ≥70% 且 N=3 相对 N=2 仍有 ≥15% 收益，且峰值 RSS ≤ 2GB（16GB 机器预算的 1/8 留余），则默认 workers 改为 min(3, max(1, floor(cpus/2) - 1)) 一类的自适应式；收益不足则取满足条件的最大 N；全不满足则**不改默认值，报告结论关闭**——现状已是可接受工作点（issue 预设的停止条件）。
- ~~输出分段 SHA-256 在各 worker 数下必须完全一致~~（修订 1）。

### 修订 1（梯子首轮后）：确定性判据从码流字节改为解码像素

梯子首轮发现 WebCodecs 分段字节跨 workers 不一致，根因排查（分层实验：mp4 容器/裸 annexb/解码像素/pristine PNG 四层对比）：

- workers=1 重复渲染，裸 annexb 流字节即不一致（同尺寸 466095 字节）——**非并行引入，是 openh264 编码器产出中的运行时元数据**（非图像 NAL 单元），生产现状如此；
- **解码像素四次运行逐比特一致，编码器输入像素（pristine 捕获）逐比特一致**——语义级确定性完好；
- JPEG/x264 路径码流字节本身就一致。

因此判据修正：并行安全性以**解码像素跨 workers 逐比特一致**为准。集成回归测试同样按解码像素断言。编码器字节级非确定性记录到报告，不影响任何用户工作流（缓存键基于源内容、拼接 mux 与字节无关），如需字节级复现可用 WKA_WEBCODECS=0。

### 任务 2：默认值实施（条件触发，TDD）

- `renderWorkers` 的 proxy/daily 分支按任务 1 结论改自适应默认值；`WKA_WORKERS` 显式覆盖语义不变；
- 单测：纯函数各分支（cpus mock）；集成：缓存键不含 workers（ today 已如此，加回归断言）、并行渲染输出与串行逐比特一致；
- 若任务 1 结论是不改，本任务不执行，报告说明。

### 任务 3：报告

`docs/wukong-code-project/reports/2026-12-19-proxy-workers-scaling.md`：探针机制查明全过程（含五轮原始数据）、梯子数据、决策执行与依据、JPEG/WebCodecs 双路径内存评估、给用户可见的 release-note 素材。

## 验收标准

1. 梯子数据齐全（2 风格 × 2 编码路径 × ≤4 档 workers），输出 SHA 全一致；
2. 若改默认值：`npm test` 全绿、并行/串行输出逐比特一致的集成测试常驻；
3. 报告含机制证据链，传输优化证伪的原始数据可追溯；
4. 任何情况下不产生像素内容、时间戳、缓存语义的变化。

## 非目标

- 不改 `--disable-accelerated-2d-canvas`（已证伪方向）；
- 不做镜内分段并行/frame-level 并行（后备方向，另开 spec）；
- 不做页内自治循环重构（收益 <0.5ms/帧，不值）；
- 不改 native workers、不改 JPEG 捕获路径本身；
- 不优化具体风格的光栅复杂度（属 #177 风格打磨范畴）。
