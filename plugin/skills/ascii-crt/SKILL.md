---
name: ascii-crt
description: CRT 字符终端风格动画（wukong-animation 第 107 变）：近黑显像管上的荧光绿等宽字符，逐字打出与闪烁光标，用字符疏密拼出的图形与大字，进度条，扫描线、荧光发光与四角压暗。用户要极客、程序员、复古电脑、黑客感、产品启动与发布倒计时的短片时使用。
---

# CRT 字符终端 · ascii-crt

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.term.*`、`wk.post.*`）。
3. `examples/qidong/` —— 示范片《启动》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`film-post`
- 风格积木：`scripts/terminal.js` → `wk.term`
- 字体：JetBrains Mono（字符）、Inter（横幅取样）
- QA 阈值：相邻帧差 ≤ 26，硬切 0；黑屏底不查留白

## 常见问题

- **字符画被拉成椭圆**：字符格不是正方形（宽 0.6、高 1.1 个字号），归一化坐标要乘画面实际宽高比修正。
- **中文字宽对不齐**：字符画与进度条只用 ASCII；中文只放在提示语里。
- **光标闪得太快**：按全片时间每秒 2 次左右，不要按帧号闪。
