---
name: blueprint
description: 工程蓝图风格动画（wukong-animation 第 73 变）：深蓝晒图纸、细网格、白色粗细线与点划中心线、尺寸线、编号引线、图框标题栏、盖章。用户要发明构想、产品结构、机械原理、专利与设计说明类短片时使用；比线稿剖面更像图纸、更正式。
---

# 工程蓝图 · blueprint

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.blueprint.*`、`wk.line.*`）。
3. `examples/shuiche/` —— 示范片《集雨水车》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`lineart`
- 风格积木：`scripts/blueprint.js` → `wk.blueprint`
- 字体：JetBrains Mono（数字）、思源黑体（中文标注）
- QA 阈值：蓝底留白 ≥ 60%，相邻帧差 ≤ 20，硬切 0

## 常见问题

- **推近后右边露出黑边**：蓝图纸画在取景变换里，`view` 的 `cx ± W / (2 · zoom)` 必须落在 0..W 之内。
- **线条层级不清**：轮廓用 `outline`（粗）、结构和尺寸用 `thin`（细）、中心线用 `center`（点划），三级不要混用。
- **中文标注掉字体**：标注用思源黑体（`Noto Sans SC`），数字用 JetBrains Mono；首次渲染需要联网下载字体。
