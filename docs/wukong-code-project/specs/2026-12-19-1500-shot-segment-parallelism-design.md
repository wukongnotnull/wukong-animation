# 镜内分段并行设计：长镜头按时间切块消除少镜影片长尾（issue #205）

## 背景

issue #203 落地 workers 自适应并行（镜头级）后，剩余瓶颈：并行度按**镜头**分配——镜长不一时最长镜决定 wall time（长尾）；单镜极长时其余 worker 闲置。帧独立性已由 wka still 跳帧渲染的已交付契约背书（帧是 (seed, frame) 的纯函数），镜内按时间切块在技术上可行。

## 架构事实（实施前核查）

- 工作队列粒度是 `{shot, hash, out}`（job.mjs todo）；`renderShots` 内部 worker 循环拉镜头，`renderShot`/`renderShotWebCodecs` 各自开 page、编码器、逐帧循环 `i=0..shot.frames-1`；
- 帧渲染参数：`t=i/fps`、`frame=i`（驱动 rng 种子与逐帧随机）、WC `keyFrame=i%keyint===0`、timestamp/PNG 文件名均按绝对帧号——chunk 只需传 {startFrame, frameCount}，绝对帧号保持不变；
- 成功收尾：`.part` → `out` 原子改名；失败：`enc.abort()` + rm `.part` + page.close()；
- `onDone({shot,hash,out})` 对**组装后**的 shot 分段做 `assertVideo(fps, frames=shot.frames)` 并 `cache.store`——缓存语义要求一个镜头一个文件；
- `concatVideo` = concat demuxer + setts 时间戳重建，`-c copy` 作用于任意分段列表——镜内拼接天然兼容；
- chunk 边界 codec 细节：WC encoder 每 chunk 独立实例，首帧必须强制 keyFrame（不受 i%keyint 约束——chunk 起点可能不是 keyint 倍数）；JPEG/x264 每 chunk 全新编码器自然以 IDR 开头；
- chunk 固定开销：page open + 字体加载 + 镜头脚本加载 + 编码器 init/flush + 镜内 concat——必须实测后定阈值，不拍脑袋。

## 设计

### 工作单元

`renderShots` 内部把 todo 展开为 chunk 级队列：满足分割条件的镜头生成 K 个工作项 `{shot, hash, out, startFrame, frameCount, chunkIndex, chunkCount, chunkOut}`，worker 拉取执行；未分割镜头生成单项 `{startFrame:0, frameCount:shot.frames, chunkCount:1}`——**两条路径共用同一渲染函数**，零回归靠 chunkCount=1 等价性保证。

### 分割策略

- 仅 `workers>1` 且 `shot.frames ≥ SPLIT_MIN_FRAMES` 时分割；workers=1 天然不分（串行无收益）；
- `K = min(workers, ceil(shot.frames / TARGET_CHUNK_FRAMES))`，帧均分且 Σ=shot.frames 精确；
- `SPLIT_MIN_FRAMES` 与 `TARGET_CHUNK_FRAMES` 由任务 1 实测 chunk 固定开销后推导（预估区间 80-150 帧 @proxy，native 类比放大）；
- chunk 文件放 workDir（`out + '.chunk' + i + '.part'`），组装成功后删除。

### 镜内组装

chunk 完成登记进共享 Map；某 shot 全部 chunk 完成时，由**完成最后一个 chunk 的那个 worker** 执行 `concatVideo(chunks → shot .part)` → rename `out` → `onDone`。JS 单线程下 `size===chunkCount && !assembling` 检查天然原子。abort 时清理所有未完成 chunk 的 `.part`。

### 回退兼容

WC lenient 中途失败：chunk 级抛错 → 该 shot 标记 retried、`wc.disabled`，**该 shot 所有未完成 chunk** 以 JPEG 重试（已完成 chunk 保留——其产物是合法 mp4 且像素一致，混合编码分段 concat 已是既有能力：fallback 发生在镜头粒度时同理）。strict 模式照旧直接失败。

### 观测

frameProfile 按 chunk 记录（shotId+chunkIndex），汇总时聚合回 shot 维度；PNG 捕获文件名用绝对帧号（与标定工具兼容）。

## 验收标准

1. 任务 1 数据：chunk 固定开销实测值 + 阈值推导过程记录；
2. 解码像素跨分割/不分割逐比特一致（复用 #203 判据）；
3. 分割 shot 的 `assertVideo(fps, frames)` 通过、concat 后总时间轴通过；
4. 梯子实测：长镜头片 workers 收益显著优于镜级并行（目标 ≥1.3× 追加收益或长尾消除）；
5. 缓存语义零变化：shot 级 cache.store/lookup 路径不动，二次渲染全命中；
6. `npm test` 全绿 + 新增集成回归常驻。

## 非目标

- 不改 job.mjs 的 todo/cache/manifest 结构（组装在 pipeline 内完成，对上游透明）；
- 不做 chunk 级断点续渲（v1 失败即整 shot 重渲——shot 级缓存已能恢复）；
- 不改 native 的 workers=2 现状；分割逻辑对 native 同样生效与否由任务 2 数据决定（默认全管线统一，除非数据反对）；
- 不碰 remotion 管线（其渲染模型不同）。
