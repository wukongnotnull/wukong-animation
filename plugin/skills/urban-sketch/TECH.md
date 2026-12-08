# 钢笔淡彩 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 钢笔线 | Canvas 2D 折线：等距重采样 + 噪声抖动 + 整体弯曲 + 两端出头 + 分段线宽 | 一根线几十段描边，几百根线每帧也只要几毫秒；纯函数，可 seek |
| 排线 | 平行线与多边形求交，两端随机参差 | 结果是普通线组，交给同一个 `U.ink` 写出 |
| 一点透视 | `U.face` 把墙面写成 (深度, 高度) → 画面坐标 | 窗、门、遮阳棚都按比例摆，换画幅只改墙面参数 |
| 淡彩 | `wetmedia` 的 `wet.wash`（透明、水迹边、颗粒），`U.tint` 包一层错位与缩放 | 复用工具包，不重写水彩 |
| 晕映 | 画内坐标的软边遮罩（缓存）× 屏幕空间的纸 | 遮罩随取景缩放，纸纹不放大，接缝看不出 |

没有用 WebGL：2D 能完成全部效果。1080p 一帧约 80–150 ms（主要花在二十来块 `wet.wash` 的模糊上）。

## 积木 API（`scripts/urban.js` → `wk.urban`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.urban.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `vignette(ctx, s, { cx, cy, rx, ry, feather, seed, view })`
水彩纸（屏幕空间）；晕映：把纸盖回四周（比例值，相对 W/H）。

### `pen(ctx, pts, { u, width, alpha, progress, over, wobble, bow, seed })` · `ink(ctx, lines, k, { u, seed, overlap })`
一根钢笔线；一组线按总进度依次写出。`lines` 每项 `{ pts, width?, alpha?, over?, wobble? }`。

### `edges(poly, { open, line })` · `hatch(poly, { angle, spacing, loose, width, alpha, seed })`
把框拆成每边一笔；排线（返回线组）。

### `face(vp, { xn, yt, yb, xf })` · `wire(a, b, sag)` · `ellipse(cx, cy, rx, ry, a0, a1, n)` · `swatch(x, y, w, h, seed)` · `slip(poly, shift, scale)`
一点透视墙面（返回 `F(a, b)`，另有 `F.quad`、`F.scale`）；下垂电线；椭圆点列；一抹色块的形；多边形错位缩放。

### `tint(ctx, s, poly, { color, color2, alpha, shift, scale, progress, from, view, seed })` · `dots(ctx, dots, { color, progress, u, alpha })`
淡彩；点彩。

### `note(ctx, text, { x, y, size, progress, align, rotate })`
手写日期与地点。

### `view(s, v)` · `blendView(a, b, k)` · `clampView(s, v)`
取景（同 `wet.view`）、插值、限制不出画。

```js
const view = wk.urban.view(s, wk.urban.clampView(s, v));
wk.urban.paper(ctx, s);
wk.urban.tint(ctx, s, wallPoly, { color: P.ochre, shift: [-10 * s.u, 8 * s.u], scale: 0.94, progress: k1, view });
wk.urban.vignette(ctx, s, { rx: 0.45, ry: 0.44, view });
ctx.save(); view(ctx); wk.urban.ink(ctx, lines, k0, { u: s.u, seed: 2 }); ctx.restore();
```

## 性能要点

- `wet.wash` 每块都要整幅模糊一次，同屏淡彩控制在 30 块以内；进度为 0 的块直接跳过。
- 几何（墙面、线组、色块的形）只依赖画幅，在 `shots/common.js` 里按尺寸缓存一次。
- 噪声对象按种子缓存（`pen` 内部），不要每根线新建 `wk.noise`。
