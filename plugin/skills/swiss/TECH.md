# 瑞士国际主义 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 网格 | `svg-gsap` 的 `grid` 取格函数 | 位置全部由网格算出 |
| 文字进场 | `svg-gsap` 的 `line` / `paragraph`（行框裁切升起） | 排版类风格共用 |
| 翻牌 | 逐位裁切 + 纵向滚动 | 进度的纯函数 |

不需要 WebGL 或第三方库（`svg-gsap` 不引入 gsap）。1080p 一帧约 5–10 ms。

## 积木 API（`scripts/swiss.js` → `wk.swiss`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.swiss.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `grid(s)` · `gridLines(ctx, s, cell, k)`
纸面与网格（`grid` 返回 `cell(c, r, nc, nr)`）。

### `rule(ctx, x, y, w, k, width, color)` · `roll(ctx, text, { x, y, size, k, color, weight })`
横线与翻牌数字。

### `title(ctx, text, o)` · `body(ctx, text, o)` · `label(ctx, text, o)` · `clock(ctx, s, cx, cy, r, k, hand)`
文字与时钟（文字参数同 `wk.vg.line` / `paragraph`）。

```js
const g = wk.swiss.grid(s), r = g(0, 0, 6, 2);
wk.swiss.title(ctx, '准时', { x: r.x, y: r.y + 150 * s.u, size: 170 * s.u, rise: k });
wk.swiss.roll(ctx, '07:45', { x, y, size: 330 * s.u, k: k2 });
```

## 性能要点

- 只有文字与矩形，开销很小。
