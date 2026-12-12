---
name: tabletop-flythrough
description: 桌面卡片穿梭风格动画（wukong-animation 第 112 变）：一张木桌上散放着纸卡，每张卡是一页信息（标题、要点、小图表、进度条），相机贴着桌面低飞，经过哪张卡，哪张卡就抬起来、正面转向镜头；窗光柔和、投影清楚，便利贴点缀。用户要计划与汇报、知识卡片、产品功能清单、流程分步讲解、课程大纲时使用。
---

# 桌面卡片穿梭 · tabletop-flythrough

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.tt.*`、`wk.three.*`）。
3. `examples/yizhoujihua/` —— 示范片《一周计划》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）
- 风格积木：`scripts/tabletop.js` → `wk.tt`
- 字体：思源黑体（中文）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 24，硬切 0

## 常见问题

- **抬起的卡片露出背面**：远边抬起、正面朝向镜头：`rotation.x` 取正值（相机在 +z 一侧）。
- **卡片下半截插进桌面**：卡片绕中心转，抬起高度要至少等于半高 × sin(倾角)；`wk.tt.raise` 已自动计算。
- **卡面字看不清**：卡面画布 768×1024，标题 80px 以上、要点 40px；相机靠近时卡片占画面一半以上。
