# 构成主义蒙太奇 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 黑白胶片的天空与曝光不匀 | 径向渐变 + 低分辨率 fBm 噪声 overlay，按参数缓存 | 一镜只画一次；放大后的噪声就是显影不匀 |
| 仰拍的塔架、烟囱 | 局部坐标系里的梯形 + 几何级数分格 | 越往上格子越密，透视自然；整体旋转就是斜线构图 |
| 锤、铁砧、扳手、齿轮 | 纯填充剪影；齿轮外形按齿数缓存成 Path2D，轮辐镂空用奇偶填充 | 硬边、零开销，任意转角都能精确跳帧 |
| 几何化侧脸 | 多边形剪影 + 裁切内的错位涂暗留亮边 | 一道侧光亮边加几块灰面就能读出脸，不需要写实细节 |
| 火花、烟、人群 | 每个粒子都是 t 的闭式函数（抛物线、取模循环、步态正弦） | 纯函数，乱序渲染一致 |
| 叠印（二次曝光） | 离屏层 + `screen` / `multiply` 合成 | 一张复用的离屏画布，没有逐帧分配 |
| 胶片质感 | `film-post`：对比、颗粒、划痕尘点、闪烁、片门抖动、暗角 | 复用工具包，不重写 |

不需要 WebGL 或第三方库。1080p 一帧约 15–25 ms（主要是后期的整幅滤镜与叠印）。

## 积木 API（`scripts/kino.js` → `wk.kino`）

长度参数都是已乘 `s.u` 的像素；角度为弧度（屏幕坐标，正角顺时针）。

### `wk.kino.palette`
`black` `shadow` `grey` `silver` `white` `red`，见 STYLE.md「2. 色彩」。`mix(a, b, k)` 混合两色。

### `begin(ctx, s, amount = 1.6)` · `finish(ctx, s, { contrast, grain, flicker, vignette })`
每镜第一句（片门抖动，已 translate）与最后一句（胶片后期）。

### `sky(ctx, s, { x, y, light, dark, reach, seed })`
整幅底：亮处在画幅比例 `(x, y)`，向外衰减到 `dark`，叠显影不匀。缓存。

### `rays(ctx, { x, y, angle, spread, n, len, rot, alpha, seed })`
从一点放射的硬边亮楔；`rot` 随 t 缓转。

### `pylon(ctx, { x, y, h, w, top, angle, panels, color, lw, arms })` → 横担端点 `[[x, y], …]`
仰拍的高压线塔：`(x, y)` 塔脚中点，`angle` 相对竖直的倾斜。返回值直接喂给 `wires`。

### `chimney(ctx, { x, y, h, w, top, angle, color, band, lit })` → 烟囱口 `[x, y]` · `smoke(ctx, { x, y, t, dir, len, size, n, rate, color, alpha, seed })`
烟囱与沿 `dir` 漂走的软边烟团（按 t 循环）。

### `wires(ctx, pairs, { lw, sag, color })`
下垂的电线。

### `hammer(ctx, { x, y, angle, len, side, color, rim, alpha })` → 锤面中心 `[x, y]`
`(x, y)` 握把末端，`angle` 指向锤头；`side` ±1 选锤面朝向。挥锤就是让 `angle` 随 t 变化。

### `anvil(ctx, { x, y, w, color, rim })` · `wrench(ctx, { x, y, len, angle, color, hole })`
铁砧（`(x, y)` 砧面中点）与开口扳手。

### `sparks(ctx, { x, y, dt, dir, spread, n, speed, g, life, lw, color, seed })`
撞击后 `dt` 秒的火星（`dt < 0` 不画）。

### `gear(ctx, { x, y, r, rot, teeth, spokes, color, alpha })`
齿轮；咬合的两只转速比 = 齿数反比。

### `profile(ctx, { x, y, h, tilt, flip, dark, mid, lit, cap, alpha })`
几何化侧脸（朝右，`flip` 朝左）：`(x, y)` 外框左上角，`h` 头顶到领口。

### `crowd(ctx, { x0, y0, x1, y1, t, n, h, depth, speed, color, flag, seed })`
沿 `(x0, y0) → (x1, y1)` 斜线涌动的人群；`flag` 给颜色时扛旗的人举着小旗。

### `slab(ctx, { x, y, len, w, angle, skew, k, from, color })`
斜置的平行四边形色块（字幕卡底、横幅）；`k` 0→1 沿自身方向推出。

### `slogan(ctx, text, { x, y, size, angle, k, color, align, tracking, stretch })` → 字宽
标语大字：`k` 0→1 由 1.45 倍砸到原大。

### `expose(ctx, s, draw, { mode, alpha, base })`
叠印：`draw(g)` 画进离屏层，以 `screen`（亮部叠上）或 `multiply`（暗部叠上）合成。

```js
const K = wk.kino, P = K.palette;
K.begin(ctx, s);
K.sky(ctx, s, { x: 0.22, y: 0.08, dark: P.grey });
const tips = K.pylon(ctx, { x: 0.8 * s.W, y: 1.18 * s.H, h: 1.45 * s.H, w: 640 * s.u, angle: -0.42, lw: 11 * s.u });
K.wires(ctx, tips.map((p, i) => [p, [-0.1 * s.W, (0.05 + 0.12 * i) * s.H]]), { lw: 3 * s.u });
K.slab(ctx, { x: 0.36 * s.W, y: 0.7 * s.H, len: 1.15 * s.W, w: 330 * s.u, angle: -0.36, k: wk.seg(t, 1.2, 1.75, 'cubicOut') });
K.slogan(ctx, '起来', { x: 0.36 * s.W, y: 0.69 * s.H, size: 230 * s.u, angle: -0.36, k: wk.seg(t, 2.55, 2.9) });
K.finish(ctx, s);
```

## 性能要点

- 天空按参数缓存；齿轮外形按 `teeth:spokes` 缓存；叠印共用一张离屏画布。
- `finish` 里 `tone` 做一次整幅对比滤镜，是每帧最大的开销；不要在一镜里重复调用。
- 人群 `n` 取 30–50；火花 `n` ≤ 80。
