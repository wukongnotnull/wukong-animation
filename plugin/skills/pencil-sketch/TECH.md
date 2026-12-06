# 铅笔速写 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 带纸齿的石墨笔触 | `drymedia` 工具包：同层画完统一挖纸齿，multiply 叠到纸上 | 一帧只上一次纹理，几百根线也快；炭笔、粉笔、蜡笔共用 |
| 排线、揉擦 | `wk.dry.hatch` / `wk.dry.smudge` | 裁切到多边形内画平行短线；柔边填充 |
| 擦亮 | 主画布上的纸色模糊线 | 橡皮擦掉的是已经叠上的石墨，必须在石墨之后画 |
| 换景别 | `wk.dry.view` 取景函数 | 同一页放大，笔触与纸齿一起放大 |

不需要 WebGL 或第三方库。1080p 一帧约 40–80 ms（三件静物全部排线时）。

## 积木 API（`scripts/pencil.js` → `wk.pencil`）

长度参数都是已乘 `s.u` 的像素；笔触函数另收 `u: s.u` 控制线宽。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/drymedia/README.md`。

### `wk.pencil.palette`
`{ paper, hb, b2, b6, eraser }`，见 STYLE.md「2. 色彩」。

### `wk.pencil.paper(ctx, s)`
速写本纸（缓存）。每帧第一句。

### `wk.pencil.graphite(ctx, s, { view, grain = 0.45, alpha }, draw)`
一组石墨笔触。下面这些函数都画在 `draw(g)` 里。

```js
const view = wk.dry.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
const pot = wk.pencil.teapot({ x: 0.43 * s.W, y: 0.5 * s.H, R: 215 * s.u });
wk.pencil.graphite(ctx, s, { view }, (g) => {
  pot.contours.forEach((p, i) => wk.pencil.contour(g, p, { u: s.u, progress: k, seed: i }));
  wk.pencil.shade(g, pot.shade, { u: s.u, progress: k2, cross: 0.7 });
});
```

### 笔触：`guide(g, pts, o)` · `contour(g, pts, o)` · `halftone(g, poly, o)` · `shade(g, poly, o)` · `castShadow(g, poly, o)`
`o` 至少含 `u`，可加 `progress`、`seed`；`contour` 另收 `weight`，`shade` 另收 `cross`、`angle`、`spacing`。

### `wk.pencil.erase(ctx, pts, { width, progress, u })`
擦亮，画在主画布上（取景变换要自己套上）。

### 静物：`teapot({ x, y, R })` · `cup({ x, y, R })` · `apple({ x, y, R })`
返回 `{ guides, contours, mid, shade, shadow, … }` 点列；茶壶另有 `spout`（壶嘴暗部）、`highlight`（擦亮路径），杯另有 `inner`（杯内阴影）。

### `wk.pencil.signature(ctx, s, text, { x, y, size, progress, align })`
手写落款（龙藏体），`align` 可为 `left` / `center` / `right`。

## 性能要点

- 一帧尽量只调用一次 `graphite`：每次调用都要清空并上纹理一张整幅离屏层。
- 排线数量与多边形对角线长度成正比，暗部多边形不要比形体大太多。
