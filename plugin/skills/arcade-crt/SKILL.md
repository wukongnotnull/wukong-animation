---
name: arcade-crt
description: 复古街机 CRT 风格动画（wukong-animation 第 43 变）：黑色星空、高饱和像素精灵、编队摆动的敌机、子弹与像素爆炸、顶部 1UP 与 HIGH SCORE、INSERT COIN 待机画面与排行榜，整屏透过显像管（扫描线、荧光、暗角）。用户要游戏感发布、挑战与竞赛、电竞与霓虹复古的短片时使用。
---

# 复古街机 CRT · arcade-crt

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.arcade.*`、`wk.px.*`、`wk.post.*`）。
3. `examples/fangxian/` —— 示范片《星际防线》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`pixel`、`film-post`
- 风格积木：`scripts/arcade.js` → `wk.arcade`
- 字体：内置 5×7 点阵字；中文用思源黑体硬边化
- QA 阈值：相邻帧差 ≤ 26，硬切 0；黑底满幅不查留白

## 常见问题

- **角色像某个经典游戏**：敌机、战机用原创造型（示范片是“水母无人机”），不要复刻经典街机的外星人与飞船。
- **扫描线让画面太暗**：`crt` 的 `glow` 0.5–0.6 补亮，`lines` 不超过 0.4。
- **推近后点阵字太大**：特写只推到 1.8 倍以内，分数栏会跟着放大，属于正常现象。
