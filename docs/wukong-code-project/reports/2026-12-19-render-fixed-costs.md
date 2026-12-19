# 渲染固定成本削减报告（issue #209）

- 日期：2026-12-19
- spec：[2026-12-19-1700-render-fixed-costs-design.md](../specs/2026-12-19-1700-render-fixed-costs-design.md)
- 方法：相位仪器先行（WKA_PHASE_TIMING），逐项机制验证后动手，TDD 不变式守护

## 结果总览

| 场景 | 基线 wall | 优化后 wall | 降幅 |
| --- | ---: | ---: | ---: |
| ink-wash 3 镜 proxy force 全冷 | 5.18s | 3.85-4.21s（含冷字体子集一次性 470ms） | **~25%**（暖字体等效 ~32%） |
| 单镜迭代重渲（用户日常） | ~4.3s | **3.07s** | **~29%** |

落地两项，证伪/放弃四项——固定成本调查和前几役一样，**实测推翻了一半的预想攻击面**。

## 落地项

### 1. soundtrack 内容寻址缓存（省 ~880ms/次，最大单项）

**根因**：`audio.build` 存在时签名设计性为 null——混音stage缓存永远不可能命中。每次渲染（哪怕只改了一镜画面）都重混全片声音：build 脚本执行 + ffmpeg 混音 + 两遍响度分析，ink-wash 实测 880ms。

**修复**：签名永远计算，build 脚本与 `audio/` 内全部脚本的内容 digest 进键——与 shotHash 同一确定性哲学（系统整体假定同输入同产出，shot 缓存本就如此）。脚本改动即重混，未变则复用。手动执行 `wka soundtrack` 后再 render 也不再重混。

**风险与缓解**：build 脚本若 import `audio/` 之外的本地文件且其变化，需手动 `wka clean`——已在代码注释与文档注明。输入音频文件变化经 outputsMatch 机制正确触发重混（测试覆盖）。

### 2. codec 探针磁盘缓存（省冷 ~490ms / 暖 ~300ms 每次渲染）

probe 打开 cold page + goto + evaluate 测 codec 支持，结果在同浏览器二进制下不变。磁盘缓存键含 `browser.version()`+平台+arch+配置 digest——浏览器升级自动失效；正负结果都缓存（不支持的平台此前每次渲染白付 probe）。`WKA_PROBE_CACHE=0` 可禁用。集成测试用相位仪器做行为断言（二渲染命中缓存标记、禁用后重新探测）。

## 证伪/放弃项（诚实记录）

| 预想攻击面 | 实测结论 |
| --- | --- |
| browser.close() ~350ms 尾巴 | **生产实为 0ms**——standalone probe 的 350ms 是带开页关闭的成本；生产中 page 逐镜关闭后 close 近零。测了再动手，省了一次无用重构 |
| 最终 concat 的 faststart 二次写 | mux 本身仅 ~40ms；phase 428ms 大头是 ffprobe 逐帧验证——**这是产品核心承诺（帧精确时间轴）的 QC 成本，不可削** |
| QC 重复跑两遍 | 无重复——两次检查分别验证 video-proxy.mp4 与 mux 后小样，语义正确 |
| 单镜迭代时镜内分段加速 | 60 帧镜头 K=1 正确不分——分段固定成本（page+编码器 ~100ms/chunk+组装 80ms）会净亏损，资格门设计已对 |

## 剩余固定成本分解（迭代场景 3.07s）

- renderShots 1339ms：逐帧渲染 ~900ms 是大头（已达 lane 架构地板，#207 结论）+ launch 122ms + 首页 84ms
- concat 420ms：ffprobe 逐帧验证为主（QC 价值，保留）
- cli.previewMux 222ms：小样配声轨 mux（aac 编码+faststart，用户价值产物）
- soundtrack 53ms（复用后）/ createJob 68ms / loadFilm 12ms
- 其余 ~800ms：node 启动 ~180ms、CLI preflight/lock/review 注册等散项

launch 重叠（~120ms）理论可挤但需跨模块重构 render/renderShots 接口，收益/复杂度不划算，明确不做。

## 仪器与工具留存

- `plugin/engine/core/phase-timing.mjs`：相位计时（WKA_PHASE_TIMING=1 或 WKA_PHASE_TIMING_FILE=json），已接入 render/renderShots/CLI 关键点，零行为变化
- `tools/measure-render-phases.mjs`：cold/iteration 两场景一键测量

## 验证

- 新增集成测试 2 项（soundtrack 缓存三态、probe 缓存三态）全绿
- webcodecs 套件 27/27、声音相关套件 11/11 全绿
- npm test / lint 见 CI
