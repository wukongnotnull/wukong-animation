---
name: isometric
description: 等距视角风格动画（wukong-animation 第 39 变）：正交相机固定在等距角，一块带厚度的底座上长出房子、道路、树和小车，粉彩实色、三级卡通明暗、柔和投影，白色圆角标签用折线指向物件。用户要 2.5D 沙盘、城市或园区介绍、模拟经营感的流程讲解、产品生态全景图时使用。
---

# 等距视角 · isometric

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.iso.*`、`wk.three.*`）。
3. `examples/xiaozhen/` —— 示范片《小镇早晨》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）
- 风格积木：`scripts/isometric.js` → `wk.iso`
- 字体：思源黑体（中文）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 22，硬切 0

## 常见问题

- **画面有透视、远处变小**：必须用 `wk.three.ortho` 正交相机，不要用透视相机。
- **物件边缘出现一道弧形暗带**：几何体太粗、法线被插值到整个面。用 `wk.three.roundedBox`，不要自己细分盒子再改法线。
- **标注被房子挡住**：标注点选在物件朝向镜头的一侧（+x、+z），左右分开放。
