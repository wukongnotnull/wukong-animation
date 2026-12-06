# 蜡笔童趣 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 蜡笔笔触 | `drymedia`：粗纸齿（`scale` 3）、颗粒重（`grain` 0.62），multiply | 与铅笔、炭笔同一套机制 |
| 涂色 | `wk.dry.scribble`：裁切在形内的之字形长笔画 | 孩子涂色的来回笔道，进度可 seek |
| 歪线 | `wk.crayon.wobble` 对点列加种子抖动 | 每次同样歪 |

不需要 WebGL 或第三方库。1080p 一帧约 30–60 ms。

## 积木 API（`scripts/crayon.js` → `wk.crayon`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/drymedia/README.md`。

### `wk.crayon.palette`
`{ paper, red, orange, yellow, green, sky, blue, purple, pink, brown, black }`，见 STYLE.md「2. 色彩」。

### `wk.crayon.paper(ctx, s)` / `wk.crayon.wax(ctx, s, { view }, draw)`
图画纸（缓存）；一组蜡笔笔触，下面的函数画在 `draw(g)` 里。

### `outline(g, pts, { color, width, progress, seed })` · `fill(g, poly, { color, width, progress, angle, seed })` · `wobble(pts, amount, seed)`
描边、涂色、抖点。

### 符号：`sun({ x, y, r, u })` · `house({ x, y, w, h, u })` · `tree({ x, y, h, u })` · `person({ x, y, h, color, hair, wave, u, seed })` · `flower({ x, y, h, color, u })` · `rainbow({ x, y, r, u })` · `ground({ x0, x1, y, H, u })`
每个返回 `(g, progress) => void`；`house` 返回 `{ outline(g, pr), fill(g, pr) }`。`person` 的 `(x, y)` 是脚底，`wave` 用全片时间让手挥动。

```js
const view = wk.dry.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
const house = wk.crayon.house({ x: 0.34 * s.W, y: 0.82 * s.H, w: 340 * s.u, h: 270 * s.u, u: s.u });
wk.crayon.wax(ctx, s, { view }, (g) => {
  house.fill(g, kFill);
  house.outline(g, kLine);
});
```

### `wk.crayon.title(g, text, { x, y, size, progress, colors })`
蜡笔大字，`x` 为整行中心、`y` 为基线。

## 性能要点

- 一帧调用一次 `wax`；涂色的笔道数与形的对角线长度成正比，大面积（如草地）把 `width` 放大到 14 以上。
