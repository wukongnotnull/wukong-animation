---
name: vertical-short
description: 竖屏短视频风格动画（wukong-animation 第 72 变，remotion 管线）：9:16 优先、节奏快、字大——顶部分段进度条，逐词弹出的超大字幕（当前词黄底高亮），白色圆角贴纸里的线描图标会动，编号标签一条一条讲，结尾一颗行动提示按钮；背景是流动的暖色渐变。用户要知识分享、技巧清单、口播包装、产品种草、竖屏信息流短片时使用。
---

# 竖屏短视频 · vertical-short

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`@wka/style` 导出的组件）。
3. `examples/shengdian/` —— 示范片《三个省电小技巧》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：无（remotion 管线，React 组件）
- 风格积木：`scripts/index.tsx` → `@wka/style`
- 字体：思源黑体（中文）、Inter（数字与英文）
- QA 阈值：相邻帧差 ≤ 30，硬切 ≤ 3（竖屏短视频按条目跳切，镜头之间允许硬切）

## 常见问题

- **字太小**：按 1080 宽设计：字幕 130–150px、贴纸 480px；一屏只放一条信息。
- **信息太多**：一镜一条：编号、一句话（不超过 6 个词）、一个图标。
- **Remotion 的许可**：Remotion 对较大规模的公司需要商业授权，见 remotion 管线 README。
