# 说明书插画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 等距零件 | `lineart` 的 `iso` 与 `box` | 每格一个投影，零件尺寸统一 |
| 箭头与轨迹 | `lineart` 的 `arrow` 与虚线 `path` | 与其他图解风格共用 |
| 步骤格 | 圆角折线按进度画出 | 格子与内容一起出现 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms。

## 积木 API（`scripts/manual.js` → `wk.manual`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.manual.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s)` · `panel(ctx, { x, y, w, h, num, progress, u })`
白纸与步骤格。

### `block(ctx, Pj, { x, y, z, w, d, h, grow, u })` · `cylinder(ctx, Pj, { x, y, z, h, r, thread, grow, u })`
等距方块与圆柱；`Pj` 来自 `wk.line.iso`。

### `hand(ctx, { x, y, size, angle, flip, alpha, u })`
手（`(x, y)` 为掌心）。

### `arrow(ctx, pts, { progress, u })` · `twist(ctx, { x, y, r, a0, span, progress, u })` · `track(ctx, pts, { progress, u })`
动作箭头、旋转箭头、轨迹。

### `count(ctx, text, { x, y, progress, u })` · `mark(ctx, { x, y, r, ok, progress, u })`
数量与对错符号。

```js
const Pj = wk.line.iso({ ox: px + pw / 2, oy: py + ph * 0.4, k: 46 * s.u });
wk.manual.block(ctx, Pj, { x: -1.5, y: -1.5, w: 3, d: 3, h: 0.45, u: s.u });
wk.manual.cylinder(ctx, Pj, { x: 1.1, y: 1.1, z: 0.45 + drop, h: 3, r: 9 * s.u, u: s.u });
wk.manual.arrow(ctx, [Pj(1.9, 1.1, 3.4), Pj(1.9, 1.1, 1.6)], { u: s.u, progress: k });
```

## 性能要点

- 都是少量路径与多边形。
