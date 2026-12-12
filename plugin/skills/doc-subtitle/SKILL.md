---
name: doc-subtitle
description: 纪录片字幕风格动画（wukong-animation 第 71 变，remotion 管线）：克制的纪录片包装——黑底章节卡（小号章节号、衬线大标题、金色细线），画面缓推（Ken Burns），左下角地点与时间标，人物条从左滑入，底部居中的白色字幕按句出现，全片细颗粒与暗角。示范画面由 SVG 绘制，正片可换成用户素材。用户要纪录片与人物故事、访谈与口述、品牌纪实、历史回顾时使用。
---

# 纪录片字幕 · doc-subtitle

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`@wka/style` 导出的组件）。
3. `examples/dengta/` —— 示范片《灯塔守望人》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：无（remotion 管线，React 组件）
- 风格积木：`scripts/index.tsx` → `@wka/style`
- 字体：站酷小薇（标题）、思源黑体（字幕与说明）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 20，硬切 0

## 常见问题

- **字幕跳得太快**：一句字幕至少 1.6 秒；按 [文字, 入点, 出点] 写，相邻两句之间留 0.1 秒。
- **人物条压在画面主体上**：人物条在左下，画面主体放在右侧或中间偏右；需要时把画面平移。
- **Remotion 的许可**：Remotion 对较大规模的公司需要商业授权，见 remotion 管线 README。
