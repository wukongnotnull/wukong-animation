# 彩铅科普 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 纸齿与笔触颗粒 | `drymedia` 工具包：整页笔触画在同一层，统一挖纸齿，multiply 叠到纸上 | 一帧只上一次纹理；与铅笔、炭笔、蜡笔共用 |
| 有方向的叠色 | 风格积木自带的 `shade`：多边形内一排排短线，按扫过方向依次出现 | `wk.dry.hatch` 的线是通长的，适合铅笔暗部；彩铅要短线、每根有轻重，且要能留白 |
| 高光与浅色形体留白 | 两道裁切：外形（nonzero）+「整幅减去孔」（evenodd） | 孔可以伸到外形外面，不会被反填 |
| 起稿线、定形线、引线 | `wk.dry.line` | 压力起伏、两端收尖 |
| 换景别 | `wk.dry.view` 取景函数 | 同一页放大，笔触与纸齿一起放大 |

不需要 WebGL 或第三方库。1080p 一帧约 60–120 ms（整页约 6000–9000 根短线时）。

## 积木 API（`scripts/cpencil.js` → `wk.cpencil`）

长度参数都是已乘 `s.u` 的像素；笔触函数另收 `u: s.u` 控制线宽与线距的缺省值。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/drymedia/README.md`。

### `wk.cpencil.palette`
`{ paper, graphite, ink, cream, ochre, sienna, brown, umber, lime, green, pine, sky, violet, yellow, red }`，见 STYLE.md「2. 色彩」。

### `wk.cpencil.paper(ctx, s)`
暖白画纸（缓存）。每帧第一句。

### `wk.cpencil.layer(ctx, s, { view, grain = 0.42, alpha }, draw)`
一组彩铅笔触。下面这些函数都画在 `draw(g)` 里。

```js
const view = wk.dry.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
const K = wk.cpencil, P = K.palette, u = s.u;
const lf = K.leaf({ x: 0.5 * s.W, y: 0.6 * s.H, len: 170 * u, wid: 90 * u, angle: -0.5 });
K.layer(ctx, s, { view }, (g) => {
  K.sketch(g, K.ring(lf.outline), { u, progress: k1 });
  K.layers(g, lf.outline, [
    { color: P.lime, angle: -0.7 },
    { color: P.green, poly: lf.lower, angle: -1.0 },
    { color: P.pine, poly: lf.lower, angle: -1.25, spacing: 6 * u, alpha: 0.42 },
  ], { u, progress: k2, holes: [lf.light] });
  K.contour(g, K.ring(lf.outline), { u, color: P.pine, progress: k3 });
  K.label(g, '叶', { x: 0.7 * s.W, y: 0.4 * s.H, to: lf.rib[12], size: 44 * u, u, progress: k4 });
});
```

### `shade(g, poly, o)`
一层方向排线。`o`：`u`、`color` 必填；`angle`（排线方向，缺省 −0.9）、`spacing`（行距，缺省 4.2u）、`len`（短线长度，缺省 44u）、`width`（缺省 2.3u）、`alpha`（缺省 0.55）、`progress`、`sweep`（上色扫过的方向，缺省与排线垂直）、`holes`（留白的多边形列表，彼此不要重叠）、`within`（再裁一道的外形）、`loose`（不裁外形，向外接椭圆边缘渐疏）、`bounds`、`jitter`、`seed`。

### `layers(g, poly, list, { u, progress, seed, holes, sweep })`
叠色：`list` 每项是一层的 `shade` 参数，可带自己的 `poly`（只盖一部分，如背光的半片）与 `within`；后一层在前一层铺到约六成时起笔。

### 线：`sketch(g, pts, o)` · `contour(g, pts, o)`
起稿线与定形线。`o` 至少含 `u`，可加 `progress`、`seed`；`contour` 另收 `color`、`weight`、`alpha`。

### 标注：`write(g, text, o)` · `label(g, text, o)` · `caption(g, num, text, o)` · `heading(g, text, o)` · `swatches(g, colors, o)`
`write` 的 `o`：`{ x, y, size, color, alpha, progress, align }`（`y` 为基线）。`label` 另收 `to: [x, y]`（引线所指的点）与 `u`。`caption` 的 `x` 是整行中心。`heading` 另收 `line`（底线颜色）。`swatches` 的 `o`：`{ x, y, w, h, gap, u, progress }`。

### 几何：`ring(pts)` · `blob(o)` · `drop(o)` · `tube(pts, w0, w1)` · `leaf(o)`
- `blob({ x, y, rx, ry, rot, wobble, dent, dentAt, dentWidth, n, seed })`：有机的闭合外形，可压出一处凹口。
- `drop({ x, y, r })`：水滴形。
- `tube(pts, w0, w1)`：沿中线粗细渐变的带子，返回 `{ poly, axis, left, right }`。
- `leaf({ x, y, len, wid, angle, bend, flip })`：叶片，返回 `{ outline, rib, veins, upper, lower, light }`；`flip` 对调两个半片，让 `upper` 朝向光源。

## 性能要点

- 一帧只调用一次 `layer`：每次调用都要清空并上纹理一张整幅离屏层。
- 短线数量 ≈ 面积 ÷（行距 × 线长 × 0.7）。大面积（土壤、天空）把行距放到 4.4px 以上、线长 60px 以上；补色层更稀。
- 几何（点列、孔列表）按画幅尺寸算一次后缓存，并保持同一个数组对象：裁切路径按对象缓存，每帧新建数组会让缓存失效。
