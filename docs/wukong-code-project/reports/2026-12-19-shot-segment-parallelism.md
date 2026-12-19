# 镜内分段并行报告（issue #205）

日期：2026-12-19 · 分支 `perf/shot-segment-parallelism-205` · spec `docs/wukong-code-project/specs/2026-12-19-1500-shot-segment-parallelism-design.md`

## 结论

镜内分段并行**已落地并默认开启**（`WKA_SHOT_SPLIT=0` 可关）。超长镜头按时间切成 chunk 级工作项由 workers 并行渲染，末位 chunk 完成者做镜内 concat 组装，对上游（缓存/manifest/QC/拼接）完全透明。

**收益实测（proxy ink-wash，WebCodecs，workers=3）**：

| 场景 | renderShots | 总 wall | 说明 |
| --- | --- | --- | --- |
| 单镜 24s（360f） | 4.3s → **2.8s（-35%）** | 5.3s → **4.2s（-20%）** | 两轮复测一致，长尾消除的最佳场景 |
| 单镜 12s（180f） | ~2.6s → ~2.1-2.6s | ~3.5s → ~3.3-3.7s | 收益被固定成本稀释，噪声级 |
| 混合 [12,4,4]s | 3.0s → 2.9s | 4.6s → 4.4s | 长尾镜分段，~4% |
| 均匀 3×8s（饱和） | 不分割 | 不变 | 资格门拦截，零回归 |

**收益随镜头长度放大**：固定成本（浏览器启动/探针/concat/review ≈1.1s）不随分段增加，帧工作量越大摊薄越多。短测试片上收益被稀释，真实长片（数十秒镜头）接近上表 24s 档。

## 为什么不是理论上的 ~3×

frameProfile 分解（60f chunk）：`videoFrameMs`（`new VideoFrame(canvas)` 光栅 flush）占 339-655ms/ chunk 是绝对大头，`renderMs` 仅 ~2ms/帧。三个事实叠加：

1. **光栅 flush 是每帧 ~6-11ms 的 CPU 密集操作**，多 page 并行受 CPU/SwiftShader 争用限制——拓扑实验证明同浏览器多 page 已基本并行（620 vs 525ms/page），独立浏览器仅再快 ~15% 而内存翻倍，不值；
2. **evaluate/传输/编码提交有串行成分**，并非纯并行工作；
3. chunk 固定开销 H（page+字体+编码器 init）每 chunk 重复——实测 WC≈86ms/JPEG≈236ms，concat≈90ms。

## 关键设计与实测修订

- **资格门（梯子倒逼）**：首版「凡超 TARGET 即分」在均匀饱和队列上倒退 16%（C-uniform）。修订为 `splitEligible`：镜头数 < workers（有空闲容量）或 >2×中位数帧数（长尾）才分。
- **像素判据**：chunk 边界编码器状态重置，解码像素不逐比特一致。实测 WC maxAbs=14/mean=1.05、JPEG maxAbs=19/mean=0.20，最差帧精确聚集 chunk 边界——编码损失同阶噪声。集成测试阈值取 4× 余量（max<64、mean<2.5）。
- **并行度上限**：分段后工作项可超镜头数，`workers` 上限改用 `renderWorkers(job)`（原 `min(todo.length, …)` 会把单镜片压成 workers=1）。
- **回退语义**：lenient WC 中途失败 → 未完成且不在途的 chunk 重排 JPEG；在途 WC chunk 保留（openh264/x264 同为 avc1，concat -c copy 混流即现状镜头级回退机制）。pending/inflight/done 三集合保证重排幂等。
- **concatVideo 补 `-f mp4`**：镜内组装中间产物 `.part` 结尾不能靠扩展名推断。

## 验证

- 单测 `tests/unit/shot-chunks.test.mjs` 6/6（切分均分/边界/资格门）
- 集成 `tests/integration/webcodecs.test.mjs` 25/25（新增 5 项：单镜分段+缓存、混合镜头、SPLIT=0、lenient 回退、像素容差、饱和不分割）
- 像素容差实测：分割 vs 不分割 maxAbs=14（WC）/19（JPEG），阈值内
- chunk 中间产物零残留（.chunk/.part/.chunks.txt 全清理）

## 后续方向（不在本 issue）

- **收益放大器在 videoFrameMs**：`new VideoFrame(canvas)` 光栅 flush ~6-11ms/帧是全链路最大单项——#203 已证 construct 本身仅 0.08ms，瓶颈是首次读像素触发的 Skia 光栅。若能让光栅与编码重叠（双缓冲页/提前一帧 flush）或降像素成本，所有路径（含本特性）同比例受益；
- renderer 进程隔离（per-worker browser context）实测仅 ~15% 增益，不建议；
- chunk 级断点续渲（当前失败整镜重渲，shot 级缓存已能恢复）。
