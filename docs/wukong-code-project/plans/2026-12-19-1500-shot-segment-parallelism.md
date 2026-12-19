# 实施计划：镜内分段并行（issue #205）

Spec：docs/wukong-code-project/specs/2026-12-19-1500-shot-segment-parallelism-design.md

## 任务 1：chunk 固定开销实测与阈值推导 ✅

1. ✅ 探针 `tools/probe-shot-chunk-overhead.mjs`：固定 180f 变镜头数（1/2/3/6）+ 单镜变时长（6/12/24s），串行渲染解析「渲染 N 个镜头用时」；
2. ✅ 实测：H_wc≈86ms、H_jpeg≈236ms、F_wc≈10.2ms/f、F_jpeg≈13.8ms/f、concat C(K≤6)≈80-90ms；阈值已写入 spec（TARGET=max(45,4fps)、MIN=max(30,2fps)、K≤workers）；
3. ✅ chunk 首帧强制 keyFrame 设计已定（j==0 || i%keyint==0），集成验证留任务 2。

## 任务 2：分割与组装实现（TDD）

1. 先写失败测试：
   - 单测 `planShotChunks(shot, workers, fps)` 纯函数（均分、余数分配、Σ=n、边界、workers=1 不分、WKA_SHOT_SPLIT=0 不分）；
   - 集成测试：构造 >CHUNK_TARGET 的长镜头小片（fps30 proxy→15fps，duration≥5s→75f>60），WKA_WORKERS=3 渲染，断言分段数=1（镜内组装后仍一个文件）、assertVideo 通过、分割 vs `WKA_SHOT_SPLIT=0` 解码像素差异在标定容差内；
2. 实现：
   - `renderShots` 内 todo→chunk 工作项展开（chunkCount=1 走原路径零回归）；
   - `renderShot`/`renderShotWebCodecs` 接受 `{startFrame, frameCount, chunkOut}`：绝对帧号渲染、局部 j 编码时间戳、首帧 keyFrame、PNG 捕获绝对帧号；
   - 共享 Map 组装：末位 chunk 完成者 concatVideo→.part→rename→onDone；abort 清理 chunk 文件；
   - lenient 回退：chunk 失败→shot 级 retried，未完成 chunk 改 JPEG；
   - frameProfile 按 chunk 记录（shotId+chunkIndex）。

## 任务 3：像素容差标定 + 梯子验证 + 报告

1. 分割 vs 不分割解码像素 PSNR/最大差实测，定验收阈值并写进集成测试；
2. 长镜头负载梯子：单镜/少镜片 workers 1-4 × split on/off，wall/RSS；
3. 报告 `docs/wukong-code-project/reports/2026-12-19-shot-segment-parallelism.md`；
4. 全量验证（npm test/lint/smoke ink-wash）、issue 更新、PR、CI、合并、清理。
