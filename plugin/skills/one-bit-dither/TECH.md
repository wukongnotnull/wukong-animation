# 1-bit 点阵 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 1-bit 抖动 | `pixel` 的 `onebit`：亮度 + 4×4 Bayer 阈值 | 经典有序抖动，纹理规则 |
| 灰度作画 | Canvas 渐变与合成 | 光影自然，再统一转两色 |
| 推拉 | 在低分辨率缓冲上缩放场景 | 抖动网格固定在屏幕，避免闪烁 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms（320×180 逐像素抖动）。

## 积木 API（`scripts/onebit.js` → `wk.onebit`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/pixel/README.md`。

### `wk.onebit.palette` / `W` / `H`
两色与缓冲尺寸（320×180；1080p 放大 6 倍、小样放大 3 倍，都满幅）。

### `gray(v)` · `gradient(g, x, y, w, h, v0, v1)` · `glow(g, x, y, r, v, alpha)`
灰度工具。

### `sea(g, y0, phase, v)` · `lighthouse(g, x, y, h, beam, beamOn)` · `rock(g, x, y, w, h)` · `boat(g, x, y, size, tilt, lantern)` · `stars(g, t, n, maxY, alpha)` · `clouds(g, t, y0, y1, v, alpha)` · `hills(g, y, seed)` · `shimmer(g, x, y0, y1, phase, v, alpha)`
场景元素。

### `present(ctx, s, buf, { bias })`
转两色并放大。

```js
const buf = wk.px.buffer(320, 180, '#000');
buf.ctx.translate(200, 112); buf.ctx.scale(zoom, zoom); buf.ctx.translate(-cx, -cy);
wk.onebit.sea(buf.ctx, 112, s.gt, 0.2);
buf.ctx.setTransform(1, 0, 0, 1, 0, 0);
wk.onebit.present(ctx, s, buf);
```

## 性能要点

- 逐像素抖动 9 万像素，几毫秒。
