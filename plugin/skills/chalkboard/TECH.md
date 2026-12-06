# 粉笔黑板 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 粉笔笔触与字 | `drymedia`，`blend: 'source-over'` | 浅色画材盖在深色板上；同层画完统一挖板面颗粒，字和线的颗粒一致 |
| 逐字写出 | 每个字按宽度从左往右裁切露出 | 字体字形不可拆笔画，裁切露出最接近"写"的效果 |
| 黑板 | 缓存的板面 + 旧粉笔雾 + 木框 | 与 t 无关，只画一次 |

不需要 WebGL 或第三方库。1080p 一帧约 30–60 ms。

## 积木 API（`scripts/chalkboard.js` → `wk.chalk`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/drymedia/README.md`。

### `wk.chalk.palette`
`{ board, boardDeep, frame, white, yellow, pink, blue }`，见 STYLE.md「2. 色彩」。

### `wk.chalk.board(ctx, s, { frame = true, seed = 3 })`
黑板（缓存）。推拉时画在取景变换里。

### `wk.chalk.draw(ctx, s, { view, grain = 0.5 }, draw)`
一组粉笔笔触，下面的函数都画在 `draw(g)` 里。

```js
const view = wk.dry.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
wk.chalk.draw(ctx, s, { view }, (g) => {
  const w = wk.chalk.write(g, '天空为什么是蓝的？', { x: 0.07 * s.W, y: 0.17 * s.H, size: 92 * s.u, color: wk.chalk.palette.yellow, progress: k });
  wk.chalk.underline(g, 0.07 * s.W, 0.07 * s.W + w, 0.19 * s.H, { width: 5 * s.u, color: wk.chalk.palette.yellow, u: s.u });
});
```

### `write(g, text, { x, y, size, color, progress, family, align })` → 行宽
粉笔字，`y` 为基线。

### `line(g, pts, o)` · `arrow(g, pts, { width, color, progress, head })` · `circle(g, x, y, rx, ry, o)` · `underline(g, x0, x1, y, o)` · `dots(g, pts, { r, color, progress })`
基本笔画，`o` 含 `width`、`color`、`progress`、`seed`。

### `sun(g, { x, y, r, progress, u })` · `eye(g, { x, y, r, progress, u })`
示意图标。

### `wk.chalk.erase(ctx, s, { x0, x1, y, h, k })`
板擦擦过（画在主画布上、粉笔之后）。

## 性能要点

- 一帧调用一次 `draw`；文字用 `measureText` 逐字裁切，一屏 30 字以内很快。
