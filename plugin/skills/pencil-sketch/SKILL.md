---
name: pencil-sketch
description: 铅笔速写风格动画（wukong-animation 第 10 变）：米白速写本、HB 辅助线、2B 外形线、6B 排线与交叉排线、揉开的投影、橡皮擦亮、手写落款。用户要写生日记、设计草图、产品构思、安静叙事的短片时使用；比炭笔更细、更克制。
---

# 铅笔速写 · pencil-sketch

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.pencil.*`、`wk.dry.*`）。
3. `examples/wuhou/` —— 示范片《午后》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`drymedia`
- 风格积木：`scripts/pencil.js` → `wk.pencil`
- 字体：龙藏体（手写落款）
- QA 阈值：纸面留白 ≥ 50%，相邻帧差 ≤ 22，硬切 0

## 常见问题

- **明暗只有一小块，看着像贴了补丁**：先用 `halftone` 铺中间调，再在里面压 `shade` 暗部，最后揉投影；三层叠起来形体才会转。
- **每根线都单独上纹理会很慢**：所有石墨笔触都放进同一个 `wk.pencil.graphite` 回调里，一帧只上一次纸齿。
- **擦亮画在了排线下面**：`erase` 直接画在主画布上，要在 `graphite` 之后调用。
