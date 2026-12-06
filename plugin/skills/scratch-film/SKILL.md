---
name: scratch-film
description: 胶片直刻风格动画（wukong-animation 第 109 变）：黑色片基上的白色刻痕，线条逐格跳动，透明的手涂染色，两侧滚动的片孔，图形随鼓点脉动；颗粒、尘点、闪烁。用户要实验影像、音乐可视化、抽象节奏、手作感片头时使用。
---

# 胶片直刻 · scratch-film

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.scratch.*`、`wk.post.*`）。
3. `examples/jiepai/` —— 示范片《节拍》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`film-post`
- 风格积木：`scripts/scratch.js` → `wk.scratch`
- 字体：站酷小薇（刻字）
- QA 阈值：相邻帧差 ≤ 40（逐格跳动的刻痕使帧差天然偏大），硬切 0；黑底不查留白

## 常见问题

- **线条跳得太凶**：抖动幅度 `jitter` 保持在 2–3px（1080p），跳动是质感，不是主要动作。
- **图形和音乐对不上**：画面用 `pulse(s.gt, bpm, offset)`，配乐用同样的 BPM 和 offset 写 `synth.grid`。
- **染色盖住了刻痕**：先画染色再画刻痕，染色用 `screen` 合成、透明度 ≤ 0.6。
