---
name: pen-plotter
description: 笔式绘图仪风格动画（wukong-animation 第 91 变）：米色纸贴在台面上、看得见的机械臂与笔头、一笔一笔的单线（等值线、平行线排线、描边字）、两支笔（墨蓝与红）。用户要地图与地形、数据与生成艺术、精密与极简气质的短片时使用。
---

# 笔式绘图仪 · pen-plotter

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.plotter.*`、`wk.line.*`）。
3. `examples/dengaoxian/` —— 示范片《等高线》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`lineart`
- 风格积木：`scripts/plotter.js` → `wk.plotter`
- 字体：思源黑体细体（描边字）、Inter（数字）
- QA 阈值：纸面留白 ≥ 45%，相邻帧差 ≤ 22，硬切 0

## 常见问题

- **等值线计算太慢**：`contours` 结果按键缓存；网格步长 6–8px（1080p）足够，太小会在首帧卡住。
- **机械臂不知道停在哪**：每一层绘制返回当前笔尖，镜头里只把「正在画」的那一层的笔尖交给 `arm`。
- **排线溢出到陆地上**：用 evenodd 裁切（外框 + 海岸线）只露出海面。
