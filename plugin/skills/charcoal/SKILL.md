---
name: charcoal
description: 炭笔素描风格动画（wukong-animation 第 15 变）：暖灰有色纸、侧锋扫出的大块暗、手揉开的炭灰、快而粗的姿态线、白粉笔提亮、草书题字，黑灰白三层强对比。用户要戏剧性、沉郁、有力量感的叙事或风景时使用；比铅笔更粗、更暗、更有情绪。
---

# 炭笔素描 · charcoal

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.charcoal.*`、`wk.dry.*`）。
3. `examples/fengqi/` —— 示范片《风起》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`drymedia`
- 风格积木：`scripts/charcoal.js` → `wk.charcoal`
- 字体：刘建毛草（题字）
- QA 阈值：纸面留白 ≥ 25%，相邻帧差 ≤ 24，硬切 0

## 常见问题

- **树浮在坡上**：树根的 y 要落在坡线上（`hill.ridge` 在树根 x 处的高度），再往下压几个像素让暗块接住。
- **白粉笔一画就成了平直的白条**：白先用 `glow` 揉开一片，再用 `light` 在边上压一道，单用 `light` 会像贴纸。
- **画面太暗被判留白不足**：炭笔是暗画材，阈值已放到 25%；再暗就把天空的云减淡（`mass` 的 `alpha`）。
