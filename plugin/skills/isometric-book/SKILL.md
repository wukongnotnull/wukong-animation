---
name: isometric-book
description: 等距绘本风格动画（wukong-animation 第 132 变）：一间切开的小房间放在等距视角里，地板、两面墙和家具都圆润温暖，外轮廓一圈墨线，卡通三级明暗，整幅叠一层纸纹和暖色暗角，像童书里的一页；天色和台灯会变化。用户要睡前故事、治愈系短片、儿童教育、家居与生活方式品牌、温馨的节日问候时使用。
---

# 等距绘本 · isometric-book

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.ibook.*`、`wk.three.*`）。
3. `examples/xiaoxiong/` —— 示范片《小熊的晚上》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）、`canvas2d`
- 风格积木：`scripts/isobook.js` → `wk.ibook`
- 字体：站酷小薇（中文）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 24，硬切 0

## 常见问题

- **墨线在方盒的角上断开**：墨线是沿法线外扩的背面壳，几何体要用平滑法线：`wk.three.roundedBox`、球、圆柱都可以，不要用普通 BoxGeometry。
- **台灯一开整个房间发白**：点光源强度 8–10、距离 7 左右，同时把天光和主光调暗，灯光才显得暖。
- **窗外的天色看不见**：窗面要放在墙的内表面之前，不能嵌进墙里。
