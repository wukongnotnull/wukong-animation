---
name: instruction-manual
description: 说明书插画风格动画（wukong-animation 第 90 变）：白纸步骤格、粗细一致的黑线、等距零件、简化的手、蓝色动作箭头与旋转箭头、数量标记、对错符号，不用文字。用户要组装教程、安装步骤、操作指南、无语言障碍的流程说明时使用。
---

# 说明书插画 · instruction-manual

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.manual.*`、`wk.line.*`）。
3. `examples/dengzi/` —— 示范片《装一张凳子》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`lineart`
- 风格积木：`scripts/manual.js` → `wk.manual`
- 字体：Inter（步骤号与数量）
- QA 阈值：白纸留白 ≥ 55%，相邻帧差 ≤ 22，硬切 0

## 常见问题

- **推近某一格时露出纸外的黑边**：取景中心限制在 `[W / 2z, W − W / 2z]` 之内（示范片 `views` 的 `c`）。
- **一格里东西太多**：一格只讲一个动作；同样的动作重复几次，用「×4」标出，不画四遍过程。
- **想加说明文字**：这个风格不用文字；需要强调时用对错符号、数量标记或放大圈。
