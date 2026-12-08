# 流场风线 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 向量场 | `wk.noise` 的 fBm 角度场；取样位置与幅度随 t 漂移、起伏 | 平滑、可控（主风向 `dir`、弯曲 `amp`、尺度 `scale`），是 t 的纯函数 |
| 隐藏形状 | 在离屏画布上画白色形状 → 降采样 → 模糊，得到 0..1 的柔和遮罩与梯度 | 任何能用 Canvas 画出的形状（多边形、文字）都能当障碍；按 key 缓存，只算一次 |
| 流线 | 每帧在可见范围建场网格（含遮罩改向），从固定种子点用中点法定步长积分 | 每帧重算但不累积：同一 t 得到同一组线，可任意跳帧 |
| 取色与描线 | 每 4 步一段，按段的方向在渐变色上取色；同色同档的段并成一个 `Path2D` 一次描完；深色底用 `lighter` 叠加 | 几千条线只要一百来次 `stroke` |
| 辉光 | 整帧缩到 1/6、模糊、`lighter` 叠回 | 比全尺寸模糊便宜一个数量级 |

只用 `canvas2d` 工具包，不需要 WebGL。规划表里写了 `webgl`，实际没有用到。

## 坐标

- **世界坐标**：按 1080p 设计像素，宽 `s.W / s.u`、高 `s.H / s.u`（16:9 是 1920 × 1080，9:16 是 1080 × 1920）。场、种子点、遮罩都在世界坐标里，所以小样与正式渲染的线完全一样。
- **机位**：`view = { cx, cy, zoom }`，世界点 `(x, y)` 到屏幕 `((x − cx)·zoom·s.u + W/2, (y − cy)·zoom·s.u + H/2)`。线宽、步长不随 zoom 变；放大时细一级种子分 4 档淡入，屏幕上的线密度保持不变。
- **时间**：场的时间传全片时间 `s.gt`，跨镜头连续。

## 积木 API（`scripts/flow.js` → `wk.flow`）

### `palette`
`abyss`（深海：深底、蓝→青→浅青，金色点缀）、`ember`（暖纸：浅底、橙→品红→紫，深蓝点缀，`multiply` 叠加）。见 STYLE.md「2. 色彩」。

### `field({ seed, scale, amp, dir, detail, evolve, breathe, period })` → `{ at(t) }`
噪声角度场。`at(t)` 返回 `(x, y) → 角度`。`dir` 主风向（弧度，0 = 向右）；`amp` 弯曲程度（0.3–0.6）；`scale` 特征尺度（设计像素，400–700）；`evolve` 演化速度（0.5–1）；`breathe` 幅度起伏比例、`period` 呼吸周期（秒）。

### `mask(key, world, draw, { res, blur })` → 遮罩
`draw(g, w, h)` 在世界坐标里用白色画形状。`res` 每遮罩像素对应几个设计像素（默认 3）；`blur` 模糊半径（设计像素）。`mask.sample(x, y)` → `[值, ∂x, ∂y]`。按 key 缓存。

### `lines(ctx, s, o)`
画流线。`o`：`view`、`field`、`t`（必填）；`masks: [{ mask, k, edge }]`（强度 0..1，可同时多个；`edge: false` 时边缘不用点缀色，片名的字用）；`grow` 生长 0..1（前沿从左向右扫过，前沿按噪声参差）；`pal`；`density` 0..1；`spacing` 粗一级种子间距（默认 26）；`steps` / `step` 每条线步数与步长（默认 40 × 7）；`alpha`（默认 0.5）；`width`（默认 1.1）；`flowLight` 流光比例（默认 0.5，0 关闭）、`lightSpeed`（设计像素/秒，默认 110）；`glow` 辉光（默认 0.35）；`hue` 渐变取色相位；`seed` 种子点。
遮罩改向：形状外沿把指向形状内部的速度分量去掉、正对时补一个切向分量；形状内部往外推。边缘带上的段用点缀色，形状内部的段变暗或不画。

### `path(keys, t)` · `blend(a, b, k)` · `glide(x, a)`
机位关键帧 `[[t, view], …]`，相邻两帧之间用 `glide`（两端匀加减速、中段匀速，峰值速度为平均的 1.33 倍）；`blend` 中心线性、缩放按对数插值。

### `backdrop(ctx, s, pal)` · `finish(ctx, s, pal)` · `glow(ctx, s, amount)`
径向渐变底（缓存，带极淡斑驳）；暗角（缓存）；辉光。

### `title(ctx, s, { text, x, y, size, k, pal, sub, subSize })` · `world(s)`
片名：细字重宽字距，由虚到实，底下一圈底色柔光保证可读；`sub` 副题用点缀色。`world(s)` 返回世界尺寸。

```js
const F = wk.flow, pal = F.palette.abyss, world = F.world(s);
const field = F.field({ seed: 23, scale: 560, amp: 0.42, evolve: 0.7 });
const hill = F.mask('hill', world, (g, w, h) => { g.beginPath(); g.moveTo(0.3 * w, h); g.lineTo(0.5 * w, 0.55 * h); g.lineTo(0.75 * w, h); g.fill(); }, { blur: 30 });
F.backdrop(ctx, s, pal);
F.lines(ctx, s, { view: { cx: 960, cy: 540, zoom: 1 }, field, t: s.gt, pal, masks: [{ mask: hill, k: wk.seg(t, 1, 3) }], grow: wk.seg(t, 0, 3, 'sineOut') });
F.finish(ctx, s, pal);
```

## 性能要点

- 每帧开销 = 场网格（约 2–6 万个格点 × 4 次 simplex）+ 积分（可见范围内 3000–5000 条线 × 120 小步 × 2 次双线性取样）+ 描线（约 100 次 `stroke`）+ 1/6 尺寸辉光。
- 网格只覆盖可见范围（左侧多留一条线长、上下多留 150），格距随 zoom 缩小，放大后线依然顺滑。
- `density`、`spacing`、`steps` 是主要的性能旋钮；线数翻倍，积分与描线时间大致翻倍。
- 遮罩、种子点、背景、暗角都只算一次。
- 描线是大头：线宽 ≤ 1 设备像素时 Skia 走发丝线快速路径，所以流线一律按 ≤ 1px 描、超出的宽度折成不透明度；只有点缀色边缘与流光用真实线宽。这样 1080p 描线时间降到约一半。
- 示范片 1080p 一帧实测约 140–150 ms（场网格与积分约 50 ms，其余是描线与辉光；本机多路渲染并行时测得）。小样（半分辨率）约 60 ms。
