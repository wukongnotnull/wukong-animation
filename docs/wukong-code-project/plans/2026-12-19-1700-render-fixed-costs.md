# 渲染固定成本削减实施计划（issue #209）

spec：[2026-12-19-1700-render-fixed-costs-design.md](../specs/2026-12-19-1700-render-fixed-costs-design.md)

## 测量结论汇总（任务前置 evidence）

- launch：冷 461ms / 热 120ms；newPage：冷 208ms / 热 45ms；**browser.close() ~350ms**（每渲染尾部）
- soundtrack：`audio.build` 存在时 signature=null **设计性放弃缓存**——与 shotHash 内容寻址哲学不一致，可安全修复（build 脚本内容进键）
- QC 无重复：两次检查分别验证 video-proxy.mp4 与 mux 后小样，语义正确
- writeWordReview 对无人声影片近零成本

## 任务

### 任务 1：相位计时仪器（WKA_PHASE_TIMING）
renderShots/job 关键相位耗时测量，env flag 开启，零行为变化。同时分解 506ms 前置间隙成因。
验收：probe 输出各相位 ms；506ms 间隙归因明确。

### 任务 2：soundtrack 内容寻址缓存
- signature 改为永远计算：`audio.build` 脚本文件内容 digest 进键（含其依赖的本地文件若可枚举——保守起见证含脚本本身+engine+输入音频+配置）
- 移除 `?v=Date.now()` cache-busting 的必要性评估：缓存命中时脚本根本不执行，import 语义不变
- TDD：两次连续 render，第二次不重混（日志出现复用标记）；build 脚本改动后重混
风险与缓解：脚本非纯（用例随机/外部数据）时产物 stale——与 shot 缓存同一哲学（系统假定确定性），文档注明

### 任务 3：browser 生命周期重叠
- browser.close() 不阻塞渲染收尾：concat/QC 与 close 并发（close  Promise 不 await 或最后 await）
- chromium.launch 与 shotHash/缓存查询等前置工作并发（Promise 并发启动）
验收：行为不变式测试全绿；wall 下降

### 任务 4：按任务 1 数据处置 506ms 间隙与 probe/page 重叠
- probe 与首批 shot page 打开并发（probe 只决定编码路径，page 加载不依赖它）
- 506ms 间隙归因后逐项处置（字体子集化缓存验证、loadFilm 去重等）

### 任务 5：梯子验证 + 报告 + PR
- 场景矩阵：ink-wash 3镜 force 全冷 / 单镜迭代 / 24s 长镜无回归
- 验收：ink-wash proxy wall ≤4.0s（基线 5.18s）
