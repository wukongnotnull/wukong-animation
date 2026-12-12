---
name: map-route
description: 地图路线风格动画（wukong-animation 第 67 变）：深蓝底上的极简地图——陆地平涂、海岸一道亮线、淡淡的经纬网；路线沿大圆弧一笔画出，笔头带一架小飞机，城市圆点弹出并挂上名字，里程牌跟着滚动，镜头随路线推近、平移、拉远。地形与城市默认是示意。用户要旅行行程、物流与航线、品牌的城市布局、历史路线与迁徙讲解时使用。
---

# 地图路线 · map-route

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.mr.*`、`wk.three.*`）。
3. `examples/sanchengzhilv/` —— 示范片《三城之旅》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`d3`（引擎依赖 d3）、`svg-gsap`
- 风格积木：`scripts/maproute.js` → `wk.mr`
- 字体：思源黑体（中文）、Inter（数字与英文）
- QA 阈值：相邻帧差 ≤ 22，硬切 0

## 常见问题

- **陆地里有暗洞**：几块陆地重叠时不要用 evenodd 填充；`wk.d3.fill` 默认 nonzero。
- **重叠处留下内部海岸线**：先描一圈粗海岸线，再把陆地填在上面（`wk.mr.map` 已这样做）。
- **要用真实地图**：把真实的 GeoJSON 交给 `wk.mr.map`；数据来源和许可要写进剧本，画面右上角改成出处。
