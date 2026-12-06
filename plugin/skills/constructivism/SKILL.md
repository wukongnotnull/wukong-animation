---
name: constructivism
description: 构成主义海报风格动画（wukong-animation 第 22 变）：米黄纸上的红与黑，强烈的对角线构图，大块楔形、斜置粗条、同心圆环、放射箭头、工厂剪影，粗黑体字沿斜线逐字冲出，标语垫黑条。用户要号召与动员、品牌口号、工业与建造、充满力量感的发布短片时使用。
---

# 构成主义海报 · constructivism

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.constructivism.*`、`wk.vg.*`）。
3. `examples/xiangqian/` —— 示范片《向前》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`canvas2d`、`svg-gsap`
- 风格积木：`scripts/constructivism.js` → `wk.constructivism`
- 字体：思源黑体特粗
- QA 阈值：纸面留白 ≥ 35%，相邻帧差 ≤ 26，硬切 0

## 常见问题

- **推近后画面边缘出现黑块**：纸纹只缓存了画布大小，纸面要先用纸色铺满更大的范围（`paper` 已处理），取景也尽量不越出画布。
- **字和纸同色看不见**：大字用黑，压在红楔形上的小字用米白，标语垫黑条。
- **构图没有力量**：所有主元素沿同一条对角线（约 -25°）排布，楔形从角落刺向对角。
