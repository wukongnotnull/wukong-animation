# CRT 字符终端 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 字符画 | 亮度函数 → 字符梯度 | 任何图形都能写成亮度函数，按时间变化就能动 |
| 大字 | 小画布取样文字 → 字符 | 取样结果缓存 |
| 显像管 | `film-post` 的 `crt`（发光 + 扫描线 + 暗角） | 与街机等风格共用 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/terminal.js` → `wk.term`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.term.palette`
见 STYLE.md「2. 色彩」。

### `screen(ctx, s)` · `grid(s, size)`
屏幕与字符格。

### `print(ctx, s, lines, { x, y, size, progress, color, cursor, lead })`
打字输出（`y` 为首行顶边）。

### `art(ctx, { x, y, cols, rows, size, f, reveal, color })` · `banner(ctx, text, { x, y, cols, rows, size, reveal, color })` · `bar(ctx, s, { x, y, size, k, cells, label, color })`
字符画、大字、进度条。

### `finish(ctx, s)`
终端后期。

```js
wk.term.print(ctx, s, ['> RUN PLANET.BAS'], { x: 110 * s.u, y: 110 * s.u, size: 40 * s.u, progress: k });
wk.term.art(ctx, { x, y, cols: 70, rows: 32, size: 22 * s.u, f: (nx, ny) => 1 - Math.hypot(nx - 0.5, ny - 0.5) * 2 });
wk.term.finish(ctx, s);
```

## 性能要点

- 字符画每行一次 `fillText`；70 × 32 格很快。
