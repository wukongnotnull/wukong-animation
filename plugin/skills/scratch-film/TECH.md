# 胶片直刻 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 刻痕跳动 | 按帧号与线条种子取随机偏移 | 同帧同结果，可重复渲染 |
| 节拍 | 指数衰减的拍点脉冲 | 画面与配乐用同一 BPM |
| 胶片后期 | `film-post` 的颗粒、划痕、闪烁 | 与其他胶片风格共用 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms。

## 积木 API（`scripts/scratch.js` → `wk.scratch`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.scratch.palette`
见 STYLE.md「2. 色彩」。

### `leader(ctx, s)` · `sprockets(ctx, s, offset)`
黑片与片孔。

### `line(ctx, s, pts, { color, width, jitter, strands, closed, progress, seed })` · `circlePts(cx, cy, r, n)`
刻痕线与圆的点列。

### `dye(ctx, s, poly, { color, alpha, seed })` · `text(ctx, s, text, { x, y, size, color, seed })` · `burst(ctx, s, cx, cy, r0, r1, n, { colors, rot, width, seed })`
染色、刻字、星芒。

### `pulse(t, bpm, offset, decay)` · `finish(ctx, s)`
节拍包络与后期。

```js
const p = wk.scratch.pulse(s.gt, 120, 3.5);
wk.scratch.line(ctx, s, wk.scratch.circlePts(cx, cy, (180 + 90 * p) * s.u), { closed: true, width: 6 });
wk.scratch.finish(ctx, s);
```

## 性能要点

- 每条线 2–3 股，几十条线也很快。
