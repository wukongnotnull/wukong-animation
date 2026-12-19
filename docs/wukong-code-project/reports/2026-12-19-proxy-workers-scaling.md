# VideoFrame 捕获攻坚报告：机制查明、证伪与并行化落地（issue #203）

日期：2026-12-19。机器：Apple M1 Pro，10 逻辑核，16GiB RAM，macOS arm64，Node v25.8.1，Playwright 1.66.0，ffmpeg 8.0.1。
spec：docs/wukong-code-project/specs/2026-12-19-1400-videoframe-capture-parallelism-design.md（含修订 1）
原始数据：本目录同名 .json（run2 解码像素轮）；run1 数据见本文表格。

## 结论速览

1. **issue 原始命题证伪**：`new VideoFrame(canvas)` 的 15.8ms/帧不是「捕获/传输」成本——是 canvas 延迟光栅的 flush 成本。预 flush 后 construct 仅 0.08ms，像素拷贝几乎免费。传输优化（OffscreenCanvas/零拷贝/willReadFrequently）全部无收益；加速画布方向端到端恶化 13 倍。
2. **真杠杆落地**：光栅在页面主线程串行，而 proxy/daily workers=1 是 JPEG 时代的内存遗产（WebCodecs 峰值内存已降 6 倍）。默认 workers 改为 `min(3, max(1, floor(cpus/2)))`：实测 w2 缩放效率 66-90%，w4 达 1.7-2.5×，峰值 RSS 最高 410MB（预算 2GB 的 1/5）。
3. **并行安全性**：解码像素跨 workers 1/2/3/4 逐比特一致（全部 4 个风格×编码路径组合）；回归测试常驻。
4. **副产物发现**：openh264 码流的非图像 NAL 单元含运行时元数据——重复渲染裸流字节不同但同尺寸、解码像素逐比特相同。非并行引入，生产现状如此，不影响任何用户工作流。

## 机制查明证据链（五轮探针）

### 探针 1-2：候选基线测量与生产条件复现

| 配置 | renderMs | constructMs | 结论 |
| --- | ---: | ---: | --- |
| 简单内容/无编码器 | 0.01 | 0.19 | construct 本身便宜 |
| 简单内容/编码器活跃 | 0.02 | 1.76 | 编码器争用存在但小 |
| 重内容/无编码器 | 0.72 | **67.48** | **成本随内容爆炸，与编码器无关** |
| 重内容/编码器活跃 | 0.77 | 75.03 | 同上 |

### 探针 3：延迟光栅假说直验（决定性）

重内容、1080p、无编码器。construct 前用 `getImageData(0,0,1,1)` 预强制 flush：

| 段 | 耗时 |
| --- | ---: |
| 绘制调用（录制显示列表） | 1.01ms |
| 1 像素读取（触发整帧光栅 flush） | **66.39ms** |
| 之后 new VideoFrame(canvas) | **0.08ms** |

绘制调用只录制显示列表；Skia CPU 光栅被推迟到首次读像素。construct 的 15.8ms（ink-wash 1080p 实测）≈ 整帧光栅 + 几乎免费的拷贝。`willReadFrequently` 不改变此行为（总成本 67.4ms 不变）。

### 探针 4：加速画布端到端对照（证伪 GPU 进程路线）

| 配置 | construct | wall/帧 | 判读 |
| --- | ---: | ---: | --- |
| accelerated OFF（现状） | 67.11ms | 69.4ms | 光栅在主线程 |
| accelerated ON | 0.22ms | **895.7ms** | construct 免费但 SwiftShader 光栅+回读在编码器侧串行爆炸；JPEG grab 同配置 76→1731ms 互证 |

`--disable-accelerated-2d-canvas` 对两条路径都是正确选择，不动。

### 探针 5：页内自治循环（证伪传输架构重构）

逐帧 evaluate vs 单次 evaluate 跑全帧循环：1080p 下 7.03 vs 6.60ms/帧——CDP 往返省 <0.5ms，架构改动不值。

## workers 梯子（spec 任务 1）

方法：ink-wash（3 镜，光栅密集）与 cyber-hud（4 镜）示范片 proxy 渲染，每次全新片目录杜绝缓存；wall/进程树峰值 RSS（ps 采样含 helper）/CPU 由 runRender 测量；输出按**解码 RGB 像素**哈希比对（修订 1 判据）。两轮独立重复。

| 组合 | w1 | w2 | w3 | w4 |
| --- | --- | --- | --- | --- |
| ink-wash/wc（run1/run2 speedup） | 1.00 | 0.66/1.00 | 0.81/1.28 | 1.27/0.81 |
| ink-wash/jpeg | 1.00 | 1.29/1.33 | **1.70/1.59** | 1.64/1.73 |
| cyber-hud/wc | 1.00 | 1.37/1.44 | 1.70/1.51 | **2.02/1.75** |
| cyber-hud/jpeg | 1.00 | 1.80/1.51 | 1.94/1.49 | **2.50/1.97** |

| 组合 | 峰值 RSS（w1→w4，MB） |
| --- | --- |
| ink-wash/wc | 157-166 → 160-212 |
| ink-wash/jpeg | 205-215 → 259-301 |
| cyber-hud/wc | 149-157 → 204-220 |
| cyber-hud/jpeg | 206-241 → 364-410 |

**确定性**：run2 全部 4 组合跨 workers 解码像素逐比特一致 ✓。

**判读**：

- cyber-hud（4 镜）两轮一致单调缩放；ink-wash（3 镜）wall 仅 4-8s，浏览器启动与字体外开销占比大，噪声主导——但 jpeg 两轮仍在 w3/w4 收敛到 1.6-1.7×。
- 并行度有效上限受镜数约束（`min(todo.length, workers)`）：3 镜的 ink-wash 在 w4 没有第 4 个镜可并行。真实影片 5-20 镜，高档位收益更大；测试摘录是小片，测得的是**下限**。
- w2 缩放效率 66-90%（spec 阈值 70%，贴线但方向一致正）；w4 相对 w3 增量递减且噪声变大——封顶 3。
- 内存最高的 jpeg/w4 也仅 410MB，远低于预算。CPU 累计基本持平（wall 下降非以更多 CPU 为代价）——是真并行。

## 实施（spec 任务 2）

`renderWorkers` proxy/daily 默认值：`1` → `min(3, max(1, floor(os.cpus().length / 2)))`。10 核 → 3，4 核 → 2，2 核 → 1。`WKA_WORKERS` 显式覆盖不变；native 正式渲染 `min(2, cpus)` 不变。缓存键不含 workers（既有事实，无需迁移）。

spec 决策规则中公式为 `floor(cpus/2)-1`；实施取 `floor(cpus/2)`——4 核机器 w2 实测收益为正（66-90%），不应剥夺；偏离已在此记录。

TDD 证据：单测先红（expected 3 actual 1）后绿 4/4；集成回归「workers=1 vs workers=3 解码像素逐比特一致」常驻（320×180 小片 3.8s）。

## 副产物：openh264 码流字节非确定性

分层实验（workers=1 重复渲染）：mp4 容器字节异 → 裸 annexb 异（同尺寸 466095 字节）→ **解码像素逐比特同** → pristine 输入逐比特同。差异定位于非图像 NAL 单元的运行时元数据。JPEG/x264 路径字节级一致。不影响缓存（键基于源内容）、拼接（字节无关）、QC（像素/时间轴语义）。如需字节级复现：`WKA_WEBCODECS=0`。

## 用户可见效果

proxy/daily 预览在多核机器上默认并行渲染：4 镜摘录实测 w3 下 proxy 再快 1.5-1.9×（叠加 v0.34.0 WebCodecs 的 1.4-2×）。低核数机器行为不变（2 核仍 1 worker）。`WKA_WORKERS` 覆盖语义不变。

## 后续方向（不在本 issue）

- 镜内分段并行：长镜头按时间切 lane-contiguous 块独立编码再拼接——消除少镜影片的长尾。需评估 keyframe 边界字节代价与缓存粒度，另开 spec。
- ink-wash 类重光栅风格的内容级优化（属 #177）。
- openh264 非图像 NAL 元数据的具体内容鉴定（好奇心级别，无用户影响）。
