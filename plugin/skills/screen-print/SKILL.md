---
name: screen-print
description: 丝网版画风格动画（wukong-animation 第 18 变）：米色厚纸上一层层印上的不透明专色（黄、橙、红、蓝、黑），平涂利落、墨层有空点、版间套色错位、暗部网点，每版由刮板从上往下刮出。用户要海报感、波普、复古广告、活动宣传的短片时使用。
---

# 丝网版画 · screen-print

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.screenprint.*`、`wk.post.*`）。
3. `examples/qishui/` —— 示范片《夏日汽水》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`film-post`
- 风格积木：`scripts/screenprint.js` → `wk.screenprint`
- 字体：思源黑体特粗（标题）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 26，硬切 0；海报满幅不查留白

## 常见问题

- **刮板下方出现淡色残影**：刮板进度之下的部分要 `clearRect` 清掉，`destination-in` 不会清除填充区域之外。
- **颜色叠出脏色**：专色用 `multiply` 叠印；需要盖住下层的白字、黑字用 `opaque: true`。
- **标题压到图形**：先排好版面：标题区在上 15%，主体从 18% 开始。
