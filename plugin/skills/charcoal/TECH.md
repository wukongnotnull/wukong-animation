# 炭笔素描 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 带粗颗粒的炭笔触 | `drymedia`：同层画完统一挖纸齿，multiply | 与铅笔同一套机制，纸齿更粗（`scale` 2.4）、略带横纹（`streak`） |
| 白粉笔 | `drymedia` 的 `source-over` 叠加 | 浅色画材盖在暗色上 |
| 老树 | 带种子的递归分枝 | 每次种子相同、形状相同；分枝按粗细排序画出 |
| 换景别 | `wk.dry.view` | 同一幅画放大 |

不需要 WebGL 或第三方库。1080p 一帧约 50–90 ms。

## 积木 API（`scripts/charcoal.js` → `wk.charcoal`）

长度参数都是已乘 `s.u` 的像素；笔触函数另收 `u: s.u`。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/drymedia/README.md`。

### `wk.charcoal.palette`
`{ paper, char, mid, chalk }`，见 STYLE.md「2. 色彩」。

### `wk.charcoal.paper(ctx, s)`
有色纸（缓存）。每帧第一句。

### `wk.charcoal.char(ctx, s, o, draw)` / `wk.charcoal.chalk(ctx, s, o, draw)`
一组炭笔 / 白粉笔笔触，参数同 `wk.dry.paint`（`view`、`grain`、`alpha`）。下面的笔触函数画在 `draw(g)` 里。

```js
const view = wk.dry.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
const tree = wk.charcoal.tree({ x: 0.6 * s.W, y: 0.665 * s.H, h: 0.78 * s.H, lean: 0.35, u: s.u });
wk.charcoal.char(ctx, s, { view }, (g) => {
  wk.charcoal.mass(g, tree.trunk, { u: s.u, progress: k });
  tree.strokes.forEach((b, i) => wk.charcoal.gesture(g, b.pts, { width: b.width, progress: k2, seed: i }));
});
```

### 笔触：`gesture(g, pts, { width, progress, seed })` · `mass(g, poly, { u, progress, alpha, blur, angle })` · `glow(g, poly, { u, progress, alpha })` · `light(g, pts, { width, progress, alpha })`
姿态线、暗块、揉亮、提亮。

### 风景：`hill({ x0, x1, y, amp, H })` · `tree({ x, y, h, lean, seed, u })` · `clouds({ x0, x1, y, h, drift })` · `crow(g, x, y, S, phase, u)`
`hill` 返回 `{ ridge, body }`；`tree` 返回 `{ strokes: [{ pts, width, depth }], trunk, main }`；`clouds` 返回 `{ blobs, edges }`，`drift` 用全片时间算出。

### `wk.charcoal.title(ctx, s, text, { x, y, size, progress })`
草书竖排题字，`x` 为列中心、`y` 为首字顶部。

## 性能要点

- 一帧调用一次 `char`、一次 `chalk`；暗块的模糊半径越大越慢，云团控制在 8 团以内。
