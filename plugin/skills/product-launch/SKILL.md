---
name: product-launch
description: 产品发布风格动画（wukong-animation 第 65 变）：快节奏的新品预告——黑场里大字踩着节拍砸进来（从大到正、从糊到清），光洁的产品在聚光和蓝紫轮廓光里转出来、打开，一道光扫过机身，参数数字滚动，最后名字砸下。节拍按配乐 BPM 计算。用户要新品预告、电商与广告短片、发布会暖场、卡点节奏的产品亮点片时使用。
---

# 产品发布 · product-launch

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.pl.*`、`wk.three.*`）。
3. `examples/aero/` —— 示范片《AERO》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）、`svg-gsap`
- 风格积木：`scripts/launch.js` → `wk.pl`
- 字体：思源黑体（中文）、Inter（数字与英文）
- QA 阈值：相邻帧差 ≤ 30，硬切 0（大字踩拍砸入、闪白是本风格的核心，帧差比常规放宽）

## 常见问题

- **字没有踩在拍上**：镜头里用 `wk.pl.beat(n)` 算第 n 拍的时间，BPM 与 offset 要和 audio/music.mjs 的 grid 一致。
- **产品像塑料玩具**：用清漆材质（clearcoat 1、粗糙度 0.15–0.2）加两盏不同颜色的轮廓光，黑场里只照亮产品。
- **参数可以写真的吗**：可以，但要有依据；示范片是虚构产品，画面底部写「虚构产品 · 参数为示意」。
