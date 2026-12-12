---
name: voxel
description: 体素风格动画（wukong-animation 第 41 变）：世界由同样大小的立方体拼成，每格一种颜色、平面明暗、格与格之间一道细缝；方块从天上一层层落下搭出小岛、树和灯塔，片名也用方块拼出来。用户要沙盒游戏感的搭建过程、像素风的 3D 版、儿童与教育类短片、「从零搭起来」的产品故事时使用。
---

# 体素 · voxel

这是一个**风格** skill：只规定"画成什么样、用什么技术画"。
**拍片流程请按 `director` skill 执行**（本目录上一级的 `director/SKILL.md`）。

## 开工前必读

1. `STYLE.md` —— 美学规范、禁忌清单、交付前质检。是硬约束。
2. `TECH.md` —— 技术选型与积木 API（`wk.vx.*`、`wk.three.*`）。
3. `examples/fangkuaidao/` —— 示范片《方块岛》源码。

## 技术声明（style.json）

- 管线：`browser`；工具包：`three`（引擎依赖 three）
- 风格积木：`scripts/voxel.js` → `wk.vx`
- 字体：思源黑体（中文）、Inter（英文）
- QA 阈值：相邻帧差 ≤ 26，硬切 0

## 常见问题

- **方块太多渲染慢**：同一组方块用一个 `wk.three.voxels`（InstancedMesh），不要每格一个网格。
- **体素文字转到侧面看不见**：文字是一块平面，把整组转到收尾时的相机方位（`rotation.y`）。
- **海面有一道边**：海面要足够大，雾的远端放在海面边缘之前。
