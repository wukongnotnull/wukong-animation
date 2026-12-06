---
name: silent-film
description: 黑白默片风格动画（wukong-animation 第 46 变）：黑白高对比、胶片颗粒、划痕尘点、明暗闪烁、片门抖动、圆角片框、舞台布景式街景、剪影般的绅士、花边字幕卡、圈入圈出。用户要复古喜剧、怀旧故事、老派幽默的短片时使用。
---

# 黑白默片 · silent-film

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.silent.*`、`wk.post.*`）。
3. `examples/maozi/` —— 示范片《帽子》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`film-post`
- 风格积木：`scripts/silent.js` → `wk.silent`
- 字体：站酷小薇（字幕卡）
- QA 阈值：相邻帧差 ≤ 34（颗粒与闪烁使帧差天然偏大），硬切 0；黑底字幕卡不查留白

## 常见问题

- **圈入圈出把画面关成全黑被判空帧**：圈最小留一个小孔（`k` ≥ 0.08），不要完全闭合。
- **后期效果画在了圈外**：顺序是：场景 → `finish`（调色、颗粒、划痕） → `iris`；字幕卡也要过 `finish`。
- **片门抖动带出黑边**：只给场景加 `wk.post.weave` 的位移，幅度 ≤ 3px，后期与片框不跟着抖。
