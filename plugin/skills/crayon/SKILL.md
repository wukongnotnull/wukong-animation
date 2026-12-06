---
name: crayon
description: 蜡笔童趣风格动画（wukong-animation 第 13 变）：图画纸、粗颗粒蜡笔、歪歪扭扭的描边、来回涂满的鲜亮颜色、笑脸太阳、三角屋顶房子、圆头小人、彩虹。用户要儿童故事、亲子内容、童年回忆、轻松可爱的讲解时使用；比铅笔更鲜艳、更稚拙。
---

# 蜡笔童趣 · crayon

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.crayon.*`、`wk.dry.*`）。
3. `examples/wodejia/` —— 示范片《我的家》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`drymedia`
- 风格积木：`scripts/crayon.js` → `wk.crayon`
- 字体：龙藏体（蜡笔大字）
- QA 阈值：纸面留白 ≥ 30%，相邻帧差 ≤ 24，硬切 0

## 常见问题

- **线太直太规矩，不像孩子画的**：外形点列先过一遍 `wk.crayon.wobble`，描边用两道、`wobble` 0.45。
- **涂色把描边盖住了**：先 `fill` 再 `outline`（同一组 `wax` 里后画的在上）。
- **颜色太多显得乱**：一样东西一种描边色加一种涂色，全画面不超过七种。
