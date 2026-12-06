# 2.5D 像素 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 分层像素 | `pixel` 的多张缓冲（key 区分） | 每层独立画、独立虚化 |
| 景深 | 合成时 `ctx.filter = blur()` | Canvas 2D 即可，无需 WebGL |
| 泛光 | `film-post` 的 `crt`（glow，无扫描线） | 与其他风格共用 |

原规划的 WebGL 没有用到：Canvas 的模糊滤镜已能做景深，泛光由 `film-post` 完成。1080p 一帧约 25–40 ms。

## 积木 API（`scripts/hd2d.js` → `wk.hd2d`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/pixel/README.md` 与 `engine/kits/film-post/README.md`。

### `wk.hd2d.palette` / `W` / `H`
调色板与缓冲尺寸（320×180）。

### `layer(key)` · `compose(ctx, s, buf, { offset, blur, alpha, zoom, cx, cy })`
分层缓冲与合成。

### `sky(g, sunY)` · `castle(g, x0)` · `street(g, x0, lit)` · `lamp(g, x, on)` · `hero(g, x, y, t, walking)` · `foreground(g, x0)`
各层元素（`g` 是缓冲 ctx）。

### `rays(ctx, s, k, t)` · `dust(ctx, s, t, n, alpha)` · `glow(ctx, x, y, r, k)` · `finish(ctx, s)`
成片层光效与后期。

```js
const far = wk.hd2d.layer('far'), mid = wk.hd2d.layer('mid');
wk.hd2d.sky(far.ctx, 70); wk.hd2d.street(mid.ctx, -Math.floor(cam), 0.3);
wk.hd2d.compose(ctx, s, far, { blur: 6 * s.u });
wk.hd2d.compose(ctx, s, mid, { offset: cam - Math.floor(cam) });
wk.hd2d.finish(ctx, s);
```

## 性能要点

- 每帧三次整幅模糊（远、近与泛光），是主要开销。
