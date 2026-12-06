# 火柴人 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 骨骼 | `rig2d` 工具包：骨架表 + 姿态 → 关节位置 | 姿态可插值，走跑有循环 |
| 踩地 | 解两次：先找最低的脚再平移 | 任何姿态都贴地 |
| 线条 | Canvas 圆头粗线 | 极简 |

不需要 WebGL 或第三方库。1080p 一帧约 2–5 ms。

## 积木 API（`scripts/stick.js` → `wk.stick`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md`。

### `wk.stick.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `figure(ctx, J, { width, head, color, face })`
纸与火柴人（`J` 为 `wk.rig.solve` 的结果）。

### `line(ctx, pts, { width, color, dash, k })` · `mark(ctx, text, { x, y, size, color, rot, k })` · `flag(ctx, x, y, h, t, { width, k })`
手画线、符号、小旗。

```js
const def = wk.rig.humanoid(230 * s.u);
const J = wk.rig.solve(def, wk.rig.walk(s.gt * 1.6), { x, y: hipY });
wk.stick.figure(ctx, J, { width: 7 * s.u, head: 22 * s.u, face: 'smile' });
```

## 性能要点

- 十几条线，开销极小。
