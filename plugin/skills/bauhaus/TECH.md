# 包豪斯几何 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 几何形 | Canvas 路径 | 七种基本形够用 |
| 构图动画 | `svg-gsap` 的 `track` 关键帧轨道 | 所有形共用一张表，任何时刻可求值 |
| 回弹 | `svg-gsap` 的 `backOut` | 积木落地感 |

不需要 WebGL 或第三方库。1080p 一帧约 3–6 ms。

## 积木 API（`scripts/bauhaus.js` → `wk.bauhaus`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.bauhaus.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `shape(ctx, { kind, x, y, size, color, rot, scale, alpha, w })`
纸面与几何形。

### `compose(ctx, pieces, keys, t)`
`pieces[i] = { kind, size, color, poses: [{ x, y, rot, scale }, …], delay }`；`keys = [[时间, 姿态序号, 缓动], …]`。

### `title(ctx, text, o)`
标题（参数同 `wk.vg.line`）。

```js
wk.bauhaus.compose(ctx, [
  { kind: 'circle', size: 300 * s.u, color: '#D7261E', poses: [{ x, y: -300 }, { x, y: 600 }] },
], [[0.2, 0], [1.6, 1, 'backOut']], s.gt);
```

## 性能要点

- 几个形，开销极小。
