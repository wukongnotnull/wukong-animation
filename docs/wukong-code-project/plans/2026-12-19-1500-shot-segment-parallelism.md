# 实施计划：镜内分段并行（issue #205）

Spec：docs/wukong-code-project/specs/2026-12-19-1500-shot-segment-parallelism-design.md

## 任务 1：chunk 固定开销实测与阈值推导

1. 探针：在 renderShots 路径上插桩或独立小片测量 page open / 字体加载 / 镜头加载 / 编码器 init / flush / chunk concat 各段耗时（2 风格 × proxy）；
2. 推导 SPLIT_MIN_FRAMES 与 TARGET_CHUNK_FRAMES，写入 spec 修订；
3. 顺带验证 chunk 首帧强制 keyFrame 后码流合法性（ffprobe + decode）。

## 任务 2：分割与组装实现（TDD）

1. 先写失败测试：单测 splitFrames 纯函数（均分、余数分配、边界、Σ=n）；集成测试——构造长镜头小片，WKA_WORKERS=3 分割渲染，断言分段数、解码像素与不分割一致、assertVideo 通过；
2. 实现 renderShots 工作队列展开、chunk 渲染参数透传（startFrame/frameCount/chunkOut）、首帧 keyFrame 强制、共享 Map 组装、abort 清理；
3. JPEG/WC 两路径同构改造；lenient 回退语义按 spec。

## 任务 3：梯子验证与报告

1. 长镜头负载梯子：workers 1/2/3/4 × 分割 on/off，wall/RSS/确定性；
2. 报告 docs/wukong-code-project/reports/2026-12-19-shot-segment-parallelism.md；
3. 全量验证（npm test/lint/smoke ink-wash）、issue 更新、PR、CI、合并、清理。
