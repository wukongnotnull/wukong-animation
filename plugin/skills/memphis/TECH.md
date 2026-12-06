# 孟菲斯 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 图形 | Canvas 路径 + 裁切图案 | 贴纸感 |
| 变形 | `svg-gsap` 的 `morph`（重采样 + 起点对齐） | 任意简单形之间变形 |
| 回弹 | `svg-gsap` 的 `backOut` | 俏皮的弹出 |

不需要 WebGL 或第三方库。1080p 一帧约 5–10 ms。

## 积木 API（`scripts/memphis.js` → `wk.memphis`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.memphis.palette` / `colors`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s)` · `piece(ctx, s, { kind, x, y, size, color, rot, pattern, pop, line })`
底与彩纸图形。

### `squiggle(ctx, x, y, len, amp, phase, color, width, k)` · `zigzag(ctx, x, y, len, amp, n, color, width, k)`
波浪线与锯齿。

### `morphing(ctx, s, shapes, k, color)` · `title(ctx, s, text, { x, y, size, k, t })`
变形块与标题。

```js
wk.memphis.piece(ctx, s, { kind: 'circle', x, y, size: 160 * s.u, color: '#FF8FB1', pattern: 'dots', pop: k });
wk.memphis.title(ctx, s, '周末派对', { x: s.W / 2, y: 0.33 * s.H, size: 190 * s.u, k: k2, t: s.gt });
```

## 性能要点

- 十几个图形，开销很小。
