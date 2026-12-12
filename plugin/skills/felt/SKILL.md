---
name: felt
description: 毛毡风格动画（wukong-animation 第 57 变）：一层层剪出来的毛毡片拼成风景，边缘圆钝、表面绒绒的、沿边一圈白色缝线，片与片前后错开投下软影，相机一推就有视差。用户要手作布艺感的童趣短片、温暖的生活方式品牌、母婴与家居内容、节日贺卡时使用。
---

# 毛毡 · felt

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.felt.*`、`wk.three.*`）。
3. `examples/yiduoyun/` —— 示范片《一朵云》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）
- 风格积木：`scripts/felt.js` → `wk.felt`
- 字体：思源黑体（中文）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 22，硬切 0

## 常见问题

- **看起来像塑料片**：用 `wk.felt.mat`：粗糙度 1、绒面光泽 sheen、纤维凹凸，不要用普通的 MeshStandardMaterial。
- **影子又大又远**：毛毡片之间前后只差 0.3–0.6，背景板离最前面一片不超过 2。
- **山丘两端露边**：形状要比画面宽：全景下山丘宽度取画面宽度的 1.4 倍。
