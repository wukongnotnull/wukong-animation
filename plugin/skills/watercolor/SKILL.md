---
name: watercolor
description: 水彩晕染风格动画（wukong-animation 第 11 变）：冷压水彩纸、铅笔淡稿、湿画渐变的天与海、带水迹边与颗粒沉淀的透明罩染、留白的纸白、干笔细节。用户要旅行风景、清新抒情、自然与城市写生类短片时使用；比水墨更多彩、比油画更透明。
---

# 水彩晕染 · watercolor

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.watercolor.*`、`wk.wet.*`）。
3. `examples/dengta/` —— 示范片《灯塔》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`wetmedia`
- 风格积木：`scripts/watercolor.js` → `wk.watercolor`
- 字体：龙藏体（落款）
- QA 阈值：相邻帧差 ≤ 22，硬切 0；风景画铺满画面，不查留白

## 常见问题

- **白色的东西被天空染蓝了**：水彩的白是留出来的。大面积渐变（`wet.gradient`）用 `exclude` 把灯塔、帆、礁石这些地方空出来。
- **礁石发绿发脏**：深色叠在大面积冷色上会被 multiply 成泥色；近景先从底色里留空，再单独罩染。
- **推近时左边露出一条纸边**：渐变的范围要比画面宽（示范片用 1.4 倍画宽），取景移动时才盖得住。
