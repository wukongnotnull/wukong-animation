# 构成主义海报 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 几何块面 | Canvas 多边形（楔形、粗条、箭头、圆环） | 构成主义的基本语汇 |
| 斜排字 | `svg-gsap` 的 `chars` + 旋转坐标系 | 逐字冲出 |
| 纸纹 | 缓存纸纹 + 纸色铺底 | 推拉不露黑边 |

不需要 WebGL 或第三方库。1080p 一帧约 5–10 ms。

## 积木 API（`scripts/constructivism.js` → `wk.constructivism`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.constructivism.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `wedge(ctx, x, y, angle, len, base, color, k)` · `bar(ctx, x, y, angle, len, w, color, k)`
纸面、楔形、粗条。

### `arrow(ctx, x, y, angle, len, w, color, k)` · `rings(ctx, x, y, r, rot, color, k)` · `factory(ctx, x, y, w, h, color, k)`
箭头、圆环、工厂剪影。

### `slant(ctx, text, { x, y, size, angle, k, color, bg, tracking })`
斜排粗字。

```js
const A = -0.44;
wk.constructivism.wedge(ctx, -0.05 * s.W, 1.05 * s.H, A, 1.3 * s.W, 0.55 * s.H, '#C8102E', k);
wk.constructivism.slant(ctx, '向前', { x: 0.2 * s.W, y: 0.64 * s.H, size: 260 * s.u, angle: A, k: k2 });
```

## 性能要点

- 块面少，开销很小。
