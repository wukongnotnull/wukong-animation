---
name: claymation
description: 黏土定格风格动画（wukong-animation 第 35 变）：橡皮泥捏出来的小角色和小景，形体略微不规整、表面有指纹和压痕，柔和的摄影棚灯和无缝背景纸；动作按定格节奏一格一格走（12 格/秒），每一格都有一点点颤。用户要手作感的儿童故事、可爱的品牌短片、慢节奏的治愈小片、节日贺卡动画时使用。
---

# 黏土定格 · claymation

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.clay.*`、`wk.three.*`）。
3. `examples/xiaowoniu/` —— 示范片《小蜗牛》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）
- 风格积木：`scripts/clay.js` → `wk.clay`
- 字体：思源黑体（中文）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 24，硬切 0

## 常见问题

- **看起来像塑料**：材质粗糙度 0.75 以上，加指纹凹凸（`wk.clay.mat`），几何体先过 `wk.clay.lumpy`。
- **动作太顺滑，不像定格**：所有动作都用 `wk.clay.step(s.gt)` 量化后的时间，再加 `wk.clay.boil` 颤动；相机可以保持连续。
- **地面出现放射状条纹**：不要用圆柱顶面做地面，用压扁的细分球体。
