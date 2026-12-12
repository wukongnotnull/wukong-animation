---
name: low-poly
description: 低多边形风格动画（wukong-animation 第 40 变）：三角面一块块分明的山谷，地形按高度上色（沙、草、岩、雪），平面法线没有贴图，黄昏渐变天空挂一个多边形太阳，远处用雾压淡，镜头沿山谷低飞。用户要独立游戏感的风景片、旅行与户外品牌短片、安静的片头、自然科普开场时使用。
---

# 低多边形 · low-poly

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.lp.*`、`wk.three.*`）。
3. `examples/shangu/` —— 示范片《山谷》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）
- 风格积木：`scripts/lowpoly.js` → `wk.lp`
- 字体：思源黑体（中文）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 24，硬切 0

## 常见问题

- **面看起来是圆滑的**：材质要 `flatShading: true`，几何体先 `toNonIndexed()` 再算法线；`wk.lp.terrain` 已处理。
- **水面一片白**：水的粗糙度不要低于 0.6，低了会反出大块高光。
- **远山发糊发灰**：雾的起点（Fog near）往后放，远处只压淡、不吞掉轮廓。
