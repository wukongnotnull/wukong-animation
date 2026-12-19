# 渲染固定成本削减设计（issue #209）

- 日期：2026-12-19 17:00
- 状态：draft
- 上游：#207 机制调查结论——逐帧成本已达架构地板，固定成本是短片渲染最大稀释项

## 测量基线（ink-wash 3 镜 ×4s，proxy，force 全冷，M1 Pro）

总 wall 5.18s，其中逐帧渲染仅 ~1.6s。固定成本分解（日志时间戳相位分析）：

| 相位 | 耗时 | 说明 |
| --- | ---: | --- |
| soundtrack 重混 | 752ms | 手动跑过 soundtrack 后 render 仍重混——缓存未命中，待查因 |
| segments 前间隙 | 506ms | 二次 loadFilm + createRenderJob + 字体子集检查，待分解 |
| launch+probe | 910ms | 单次渲染内最大固定项 |
| probe→首帧 | 120ms | 首个 page open+编码器初始化 |
| 末帧→renderShots 收尾 | 453ms | flush 尾部+分段校验（assertVideo ffprobe） |
| 最终 concat | 398ms | concat -c copy+faststart |
| concat 后 QC/review | 527ms | 时间轴检查跑两遍+词级同步+小样 mux |

**固定成本合计 ~3.6s，占短片 wall 70%。** 逐项机制上都可压缩或消除，无架构地板。

## 攻击方案（按证据优先级）

### A. launch+probe（910ms）

1. **probe 结果磁盘缓存**：键=Chromium 版本+编解码候选+分辨率档。探针结果在同机器同浏览器二进制下不变。首次渲染后零成本。风险：键必须含浏览器版本否则升级后 stale——版本经 `browser.version()` 读取进键。
2. **launch 与前置工作重叠**：browser launch 可与 shotHash/缓存查询/页面准备工作并行——launch 是异步 IO，JS 单线程但 Promise 可并发。
3. launch flag 调优为次优先（不确定收益，最后做）。

### B. soundtrack 缓存未命中（752ms）

调查因：signature 含 engine treeEvidence 与文件摘要，手动 soundtrack 后 render 重混说明签名不稳定或 variant 维度不一致。若是 bug 则修复；若设计如此（variant 维度）则评估 proxy/native 是否可共享声轨（声音与分辨率无关——理论上可共享）。

### C. 506ms 前置间隙

instrument 分解：二次 loadFilm 必要性？字体子集化是否重复 IO？createRenderJob 成本？按数据动手。

### D. 453ms 收尾

assertVideo 逐段 ffprobe 串行——可并行化（Promise.all）。flush 尾部是编码器固有时间，不动。

### E. QC 重复与 review（527ms）

时间轴检查跑两遍的成因待查（一次 render 内 recordTiming+writeWordReview 各自触发？）。词级同步检查对 proxy 是否必要每次跑？小样 mux 是用户价值产物，保留但可优化（-c copy 已是）。

### F. 最终 concat（398ms）

faststart 二次写文件——proxy 小样是否需要 faststart？（剪映导入/本地播放不依赖 moov 前置；review 网页播放需要）。按数据决定。

## 不变式（TDD）

- 解码像素与基线在编码损失容差内一致（复用 #205 像素容差测试）
- 缓存域隔离、abort 语义、测试钩子行为全部不变
- probe 缓存可经环境变量禁用（WKA_PROBE_CACHE=0），首次渲染行为不变
- npm test / lint / smoke 全绿

## 验收标准

- ink-wash 3 镜 proxy force 渲染 wall 从 ~5.2s 降至 ≤4.0s（≥23%）
- 单镜迭代场景（改一镜重渲）wall 显著下降
- 长片（24s 单镜）无回归
