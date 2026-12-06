# 油画厚涂 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 厚笔触 | Canvas 2D：沿路径的颜料带 + 带内几条深浅不一的鬃毛线 + 两侧的亮边 / 暗边 | 一笔的凸起只需按法线朝向决定哪侧亮；CPU 光栅即可 |
| 一层笔触 | 区域内按方向场、带种子随机生成，并打乱顺序 | 纯函数，结果可缓存；顺序打乱后落笔不呆板 |
| 刮刀 | 锐边四边形 + 上缘亮脊 | 与笔触对比出"压平"的质感 |

原规划的 WebGL 没有用到：笔触的凸起用亮暗边模拟即可。1080p 一帧约 120–250 ms（上千笔时），渲染较慢，属预期。

## 积木 API（`scripts/impasto.js` → `wk.impasto`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.impasto.palette` / `wk.impasto.shade(hex, k)`
颜料表（见 STYLE.md「2. 色彩」）；`shade` 按 `k`（-1..1）调明度。

### `wk.impasto.canvas(ctx, s)`
亚麻画布（缓存）。每帧第一句。

### `wk.impasto.stroke(ctx, pts, { width, color, progress = 1, relief = 1, u, seed })`
单笔厚涂。`relief: 0` 是不带凸起的薄涂。

### `wk.impasto.field({ poly, angle, len, width, colors, density = 1, curl = 0.25, jitter = 0.35, seed })` → `{ pts, width, color }[]`
在区域里生成一层笔触；`colors` 按区域内由上到下的位置选取并带跳色。

### `wk.impasto.layer(ctx, strokes, { progress, relief, u, seed })`
按进度依次落笔。**`progress` 必须显式传**。

```js
const sky = wk.impasto.field({ poly: skyPoly, angle: 0.05, len: 90 * s.u, width: 22 * s.u, colors: ['#6E9BC9', '#C9DDEB', '#F3EADA'], seed: 1 });
wk.impasto.layer(ctx, sky, { progress: k, relief: 0.8, u: s.u });
```

### `wk.impasto.underpaint(ctx, poly, { color, alpha, progress, u })` · `wk.impasto.knife(ctx, { x, y, w, h, angle, color, progress, u })`
铺底、刮刀。

### `wk.impasto.signature(ctx, text, { x, y, size, color, progress })`
右下签名（右对齐，`y` 为基线）；另收 `color`、`outline`（垫在字下的深色）。

### `wk.impasto.view(ctx, s, { cx, cy, zoom })` / `wk.impasto.blendView(a, b, k)`
取景与插值。

## 性能要点

- `field` 结果按画布尺寸缓存；一帧总笔触数控制在 1500 以内。
- 笔宽越小、鬃毛线越多越慢；远景用更宽更少的笔触。
