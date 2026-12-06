# 小人书连环画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 墨线 | 逐段描边，线宽按位置与哈希变化 | 有粗细起伏的白描线 |
| 遮挡 | 闭合笔画先填纸色再描线 | 不需要深度排序 |
| 按进度画出 | 笔画数组顺序分配进度 | 画面像被一笔笔勾出来 |
| 排线 / 画框 | `lineart` 的 `hatch` 与 `rect` | 按进度排出 |

不需要 WebGL 或第三方库。1080p 一帧约 5–12 ms。

## 积木 API（`scripts/lianhuanhua.js` → `wk.lhh`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.lhh.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `layout(s)` · `frame(ctx, r, k, u)`
纸页、版式（`{ frame, cap, folio }`）、画框。

### `arc(cx, cy, rx, ry, a0, a1, n)` · `smooth(pts, seg, closed)` · `ink(ctx, pts, { width, k, color, taper, seed })`
点列与一笔墨线。

### `draw(ctx, strokes, k, { width, seed })` · `hatch(ctx, poly, { spacing, angle, width, k })`
一组笔画（每笔 `{ p, closed, raw, seg, w, fill }`）与排线。

### `person(x, y, H, { kind, arm, flip })` · `waves(x0, x1, y0, y1, n, seed, u)` · `rocks(x, y, count, S, seed)` · `hills(x0, x1, y, amp, seed)` · `cloud(x, y, S)`
返回笔画数组的景物。

### `caption(ctx, text, r, { size, lead, k })` · `folio(ctx, s, n, k)` · `turn(ctx, s, k, oldPage, newPage)`
说明文字、页码、翻页。

```js
const L = wk.lhh.layout(s);
wk.lhh.paper(ctx, s);
wk.lhh.frame(ctx, L.frame, k0, s.u);
wk.lhh.draw(ctx, wk.lhh.person(x, y, 400 * s.u, { kind: 'official', arm: 'point' }), k1, { width: 3.4 * s.u });
wk.lhh.caption(ctx, '有人给曹操送来一头大象。', L.cap, { size: 40 * s.u, k: k2 });
```

## 性能要点

- 笔画的平滑结果按对象缓存：把一页的笔画数组建好后复用，不要每帧重建。
