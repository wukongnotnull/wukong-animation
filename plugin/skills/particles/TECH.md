# 粒子 · 技术说明

## 选型

| 需求 | 实现 | 理由 |
|---|---|---|
| 5,200 个点在几种队形间连续飞行 | 固定编号；每个队形是 `(i,t,out)` 的解析式 | 可反向取样或直接跳到末帧，不需要先模拟前面的帧 |
| 三维分层、速度尾迹 | CPU 透视投影 + Canvas 2D 批绘 | 不需要网格、遮挡排序或 GPU 反馈缓冲；同色同亮度的点可装进一条路径 |
| 轮廓与字模 | 在 `canvas2d` 离屏画布画白形，采样亮像素 | 灯泡和字都能用同一种点集表示，不依赖外部素材 |
| 辉光 | 降采样到 1/6 再模糊叠回 | 不为几千个点分别算模糊；保留原图的清晰点芯 |

只依赖 `canvas2d` 的 `offscreen`、`cached`、`rgba`；不依赖 `webgl` 或独立粒子工具包。

## 积木 API（`scripts/particle.js` → `wk.particle`）

原点在画面中心；模型坐标是设计像素，x 向右，y 向下，z 向远处。透视倍率为 `1400 / (1400 + z)`。`cam = {cx, cy, zoom}` 控制取景，`draw` 把模型乘上 `zoom * s.u` 投到屏幕；不要再用 `ctx.scale` 推镜。`flare`、`caption` 直接取屏幕像素。

| 积木 | 输入、输出与用途 |
|---|---|
| `swarm({n, seed, box, warm})` | `box` 是 `[半宽, 半高, 近z, 远z]`；`warm` 是最初暖点占比。返回同一组 `home`、随机相位、色档。 |
| `shape(key, n, {w,h,step,seed,depth}, draw)` | 在以中心为原点的黑底白形上采样；返回长度 `3*n` 的 `Float32Array`。按形状给唯一 key；换笔形也要换 key。`step` 是网格步长，`depth` 是厚度的半幅。 |
| `textShape(text, n, {size,step,seed,depth})` | 用登记的思源黑体画字模，再走同一条点采样路径。 |
| `scatter(sw,{amp,spin})`、`formation(pts,{x,y,z,scale,sway,jitter})` | 分别返回自由漂浮与成形队形；函数把一个粒子在指定时刻的三维坐标写入 `out`。 |
| `nebula(sw,{radius,tilt,speed,t0})` | 返回含核心、旋臂、外晕的倾斜星盘队形；内圈的角速度快于外圈。 |
| `timeline(sw,steps)` | 返回位置函数。按 `at` 递增；首项只要 `form`，其后给 `at,dur,spread,bulge,form`。可给 `order(i,sw)` 返回 0..1 代替随机起飞顺序。前一波须在下一步开始前到齐。 |
| `path([[time,cam],…],t)`、`project(s,cam,x,y,z)` | 前者在相邻机位间正弦插值，对数推拉；后者返回 `[屏幕x,屏幕y]`，可在灯丝上定位暖晕。 |
| `draw(ctx,s,sw,pos,t,opts)` | `size` 为设计像素；`trail` 是回看的秒数（0 关闭），尾长封顶 18 设计像素；`warm(i)`、`white`、`boost` 控制发热及提亮。`alpha` 为整体透明度；`glow` 为最后一次辉光叠加的强度。 |
| `backdrop(ctx,s)`、`flare(ctx,s,{x,y,r,k})`、`finish(ctx,s)`、`caption(ctx,s,{text,x,y,size,k})` | 顺序：背景 → 局部暖晕 → `draw`（含 `glow`）→ 收边暗角 → 副题。副题不要参与辉光。 |

例如：让靠灯丝的粒子先出发，同在 8.8 秒开始的动作，也要等到 **11.6 秒**（8.8 + 0.85 + 1.95）才能切换到下一队形。机位、光和粒子用同一个 `s.gt`；镜头局部时间会在每次切镜归零，不适合接续飞行。

## 性能要点

- 建片时构造点群、白形点集和 `timeline` 一次即可。字模读取像素、洗牌都不进逐帧循环；横竖版各保留一条编排好的时间线。
- 静态底色与暗角按画布尺寸 `wk.c2d.cached`。辉光层复用离屏画布，每帧清空：不能把上一帧的影像当成拖尾。
- `draw` 剔除画外点，将点芯和尾迹各按 5 个色档 × 4 档亮度批绘。高速时限尾长，不以牺牲暗场换取「很快」的错觉。
