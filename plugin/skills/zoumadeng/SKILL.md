---
name: zoumadeng
description: 走马灯风格动画（wukong-animation 第 8 变）：夜色、暖光纸灯、烛火把转轮上的奔马骑手剪影投在灯纸上绕灯而行，红灯帽、流苏、远灯虚光。用户要元宵灯会、怀旧往事、循环轮回意象的短片时使用；比皮影更静、只看投影。
---

# 走马灯 · zoumadeng

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.zoumadeng.*`、`wk.c2d.*`）。
3. `examples/dengying/` —— 示范片《灯影》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`
- 风格积木：`scripts/zoumadeng.js` → `wk.zoumadeng`
- 字体：志莽行书（题字）
- QA 阈值：夜色留白 ≥ 30%，相邻帧差 ≤ 24，硬切 0

## 常见问题

- **题字在夜色上看不见**：`wk.c2d.verticalText` 用 multiply 叠色，只适合浅色纸；夜景用 `wk.zoumadeng.title`（金色、带暖光）。
- **繁体字掉成默认字体**：志莽行书字形有限，题字用常用简体字，渲染后检查静帧。
- **剪影步态跳得太快**：步态随转角走（一圈 12 步周期），转速保持每秒 0.4–0.5 弧度，太快会像闪烁。
