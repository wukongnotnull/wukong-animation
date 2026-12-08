# 浮世绘 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 色版叠印 | 每个色版先画在一块整幅缓冲上，加套版偏差（每版固定的 1–2 px 位移）、木纹（缓存的横纹以 `destination-out` 擦淡），再以 `multiply` 叠到画面 | 和真实套色一样，颜色会叠加；偏差让色面与墨线略错开 |
| 刷版动画 | 缓冲上用软边线性渐变 `destination-in` 擦出（横向或自上而下） | 一个参数 `k` 控制，可跳帧 |
| ぼかし | 色版里用线性渐变（满色 → 透明），在形体里裁剪 | 天空、水面、远山同一个函数 |
| 墨线版 | 控制点用 `wk.c2d.smoothPath` 平滑重采样，按总长进度依次勾出，粗细固定、圆头 | 符合木版线条「粗细均匀」；`k` 即勾线进度 |
| 云带 | 几条胶囊形合成：先以 2 倍线宽描墨线，再用和纸本色整体填满（`union` 裁剪），只剩外轮廓 | 不需要求多边形并集 |
| 卷浪 | 参数化的浪身轮廓 + 沿浪头外缘的浪沫爪 + 飞沫点，形状随相位平滑起伏 | 纯函数，可任意跳帧 |
| 和纸、印章、题签字 | `wk.c2d.paper`、`wk.c2d.seal`、`wk.c2d.verticalText` | 复用工具包 |

不需要 WebGL 或第三方库。1080p 一帧约 40–70 ms（约 15 次整幅色版合成）。

## 积木 API（`scripts/ukiyo.js` → `wk.ukiyo`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/canvas2d/README.md`、`engine/kits/film-post/README.md`。

### `wk.ukiyo.palette` · `paper(ctx, s)` · `view(ctx, s, v)` · `blend(a, b, k)`
色板见 STYLE.md「2. 色彩」；和纸底（在取景变换里画）；取景 `{ cx, cy, zoom }` 与插值。

### `plate(ctx, s, v, { color, k, dir, reg, grain, alpha }, draw)`
一个色版。`draw(g)` 在缓冲上填色面（`fillStyle` 已设为本版颜色）；`k` 刷版进度；`dir` `'x'` 或 `'y'`；`reg` 套版偏差 `[dx, dy]`（1080p 像素）。

### `bokashi(g, x, y, w, h, color, dir, amt)`
渐变：`'down'` 上深下浅，`'up'` 下深上浅。

### `path(g, pts, close)` · `union(g, polys)` · `curve(pts, close, spacing)`
折线路径、几个轮廓合成一条路径、平滑重采样。

### `keyline(ctx, lines, { k, width, color })`
墨线版：`lines` 为 `[{ pts, close?, w? }]`，按总长进度依次勾出。

### `capsule(x, y, w, h)` · `cloudBand({ x, y, w, h, tiers })` · `drawBand(ctx, s, caps, { k, width })`
胶囊轮廓、带台阶的云带（返回几条胶囊）、画云带（墨线 + 纸色填满）。

### `range({ x0, x1, base, amp, peaks, seed })`
远山轮廓（底边封到 base），基于 `wk.c2d.ridge`。

### `crest({ x, y, size, phase, curl, dir })`
程式化卷浪：返回 `{ body, claws, lines, spray }`。

### `ripples(ctx, { x0, x1, y0, y1, rows, t, width, color, alpha, k, u })` · `cartouche(ctx, {...})` · `finish(ctx, s)`
水纹、竖长题签、后期（极轻颗粒与四角压暗）。

```js
const v = { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
ctx.save(); wk.ukiyo.view(ctx, s, v); wk.ukiyo.paper(ctx, s); ctx.restore();
wk.ukiyo.plate(ctx, s, v, { color: wk.ukiyo.palette.prussian, k: 1, dir: 'y', reg: [1.5, 1] }, (g) => wk.ukiyo.bokashi(g, 0, 0, s.W, 0.4 * s.H, wk.ukiyo.palette.prussian, 'down'));
ctx.save(); wk.ukiyo.view(ctx, s, v); wk.ukiyo.keyline(ctx, [{ pts: hill, close: true }], { k: 1, width: 2.6 * s.u }); ctx.restore();
wk.ukiyo.finish(ctx, s);
```

## 性能要点

- 色版缓冲是整幅的，同色的形体放进同一次 `plate` 调用；一帧 ≤ 16 次。
- 不随时间变化的形体（远山、河岸、松）按画面尺寸缓存点列，只有小舟、浪和云带每帧重算。
