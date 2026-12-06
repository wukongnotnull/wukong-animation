# 线稿剖面 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 一半剖开 | 裁切矩形随进度从中线展开 | 切开是进度的纯函数，内部照常画在裁切区里 |
| 剖面线、引线 | `lineart` 的 `hatch` 与 `callout` | 与其他图解风格共用 |
| 流动箭头 | 沿折线等距排列、按时间平移 | 循环流动，位置由全片时间决定 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms。

## 积木 API（`scripts/cutaway.js` → `wk.cutaway`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.cutaway.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s)` · `outline(ctx, pts, o)` · `inner(ctx, pts, o)` · `fill(ctx, poly, { color, alpha })` · `shadeSide(ctx, poly, x0, x1, { alpha })`
底、线、平涂、一侧暗带；线函数的 `o` 至少含 `u`。

### `cut(ctx, { x, y, w, h, progress, dir }, draw)`
在随进度打开的矩形里执行 `draw(ctx)`。

### `section(ctx, poly, { progress, angle, spacing, u })`
剖面。

### `flow(ctx, pts, { color, t, speed, gap, size, alpha, u })`
流动箭头，`t` 用全片时间。

### `callout(ctx, from, to, { text, progress, u })` · `title(ctx, text, { x, y, size, progress })` · `text(ctx, text, { x, y, size, color, progress })`
标注、标题、结论。

```js
wk.cutaway.cut(ctx, { x: cx, y: top, w: R, h: H, progress: k }, (c) => {
  wk.cutaway.section(c, wallPoly, { u: s.u, progress: k2 });
});
wk.cutaway.flow(ctx, [[x0, y], [x1, y]], { color: wk.cutaway.palette.hot, t: s.gt, u: s.u });
```

## 性能要点

- 都是少量路径；箭头数量与路径长度成正比。
