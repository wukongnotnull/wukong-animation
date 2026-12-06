---
name: halftone-dossier
description: 网点档案风格动画（wukong-animation 第 75 变）：深色木桌上的牛皮纸档案夹、泛黄纸页与回形针、报纸式粗网点照片显影、打字机逐字打出的记录、黑条涂掉的敏感字、红色斑驳印章。用户要悬疑调查、历史揭秘、案件复盘、解密类短片时使用。
---

# 网点档案 · halftone-dossier

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.dossier.*`、`wk.post.*`）。
3. `examples/qixiangzhan/` —— 示范片《档案 0451》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`film-post`
- 风格积木：`scripts/dossier.js` → `wk.dossier`
- 字体：思源黑体（打字记录）、JetBrains Mono（编号、图注）
- QA 阈值：相邻帧差 ≤ 24，硬切 0；满幅桌面不查留白

## 常见问题

- **涂黑条对不准字**：被涂的位置在文字里用全角空格占位，黑条按字宽（字号的整数倍）定位。
- **推拉时网点闪烁**：网点照片上的平移放慢（≥ 1.8 秒），或先拉远再移动。
- **照片内容怎么画**：写一个 `dark(x, y)` 返回 0..1 的深浅（天空浅、山深、建筑更深），网点自动成像。
