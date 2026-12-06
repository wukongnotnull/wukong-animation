# 杂志版式 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 版面 | 页边距与栏宽直接计算 | 跨页结构固定 |
| 文字进场 | `svg-gsap` 的 `line`（行框裁切升起）与自写的分栏换行 | 逐行排出 |
| 大图 | 裁切区内的 Canvas 插画 + 遮罩揭开 | 不依赖图片素材 |

不需要 WebGL 或第三方库。1080p 一帧约 8–15 ms。

## 积木 API（`scripts/magazine.js` → `wk.magazine`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.magazine.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `photo(ctx, r, k, draw)` · `cityscape(ctx, r, { sun, lit, t, u })`
纸面、大图揭开、城市黄昏插画。

### `label(ctx, text, { x, y, size, k, u, color })` · `headline(ctx, lines, { x, y, size, k, lead, color })` · `dropcap(ctx, ch, { x, y, size, k, color })`
标签、大标题、首字下沉。

### `flow(ctx, text, { x, y, w, gap, cols, rows, size, lead, indent, k, color })`
分栏正文（`y` 为第一行基线，`indent: { lines, w }`）。

### `pullquote(ctx, text, { x, y, size, k, u, color })` · `folio(ctx, s, left, right, name, k)` · `small(ctx, text, o)`
引文、页码、小字。

```js
wk.magazine.photo(ctx, r, k, (c) => wk.magazine.cityscape(c, r, { sun: 0, lit: 0.2, t: s.gt, u: s.u }));
wk.magazine.headline(ctx, ['一座', '慢下来的城'], { x, y: 290 * s.u, size: 132 * s.u, k: k2 });
wk.magazine.flow(ctx, body, { x, y, w: cw, gap: 50 * s.u, cols: 2, rows: 6, size: 24 * s.u, indent: { lines: 3, w: 132 * s.u }, k: k3 });
```

## 性能要点

- 插画里一百多个矩形，纸面缓存。
