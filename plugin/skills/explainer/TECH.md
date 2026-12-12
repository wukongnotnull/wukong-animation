# 科普讲解 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 图形 | Path2D + 虚线进度 | 描边像当场画出 |
| 切拼 | 每块扇形独立的平移与旋转插值 | 画面仍是 t 的纯函数 |
| 公式 | 按符号分段绘制 | 逐个写出、分别上色 |
| 不用 3D | 2D 画布 | 黑板推导要的是清楚 |

每帧重画全部图形（几十个路径），画面是 t 的纯函数。1080p 一帧约 10–25 ms。规划里原写的 manim 管线没有实现，本风格用 browser 管线完成。

## 积木 API（`scripts/explainer.js` → `wk.ex`）

字号与线宽按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.ex.palette`
见 STYLE.md「2. 色彩」。

### `board(ctx, s)`
黑板背景。

### `drawIn(ctx, path, len, k, { stroke, fill, width, fillAlpha })`
当场画出。

### `wedge(r, a0, a1)` · `wedges(ctx, s, { cx, cy, r, n, k, row, colors, width })`
扇形；圆切开并排成一行，返回长方形边界。

### `measure(ctx, s, a, b, label, { color, k, offset, size })`
尺寸标注（offset 正负决定在哪一侧）。

### `formula(ctx, s, tokens, { x, y, size, k, align })`
逐个写出的公式，返回宽度。

### `caption(ctx, s, text, {...})` · `box(ctx, s, x, y, w, h, k, {...})`
说明与高亮框。

```js
wk.ex.board(ctx, s);
const c = new Path2D(); c.arc(0, 0, 250 * s.u, 0, Math.PI * 2);
ctx.save(); ctx.translate(s.W / 2, s.H / 2); wk.ex.drawIn(ctx, c, Math.PI * 500 * s.u, wk.seg(t, 0.2, 1.6), { fill: wk.ex.palette.blue }); ctx.restore();
wk.ex.caption(ctx, s, '一个圆，半径是 r', { k: wk.seg(t, 2, 2.5) });
```

## 性能要点

- 扇形数量 12–24 都很快；更多时描边线宽要减小。
