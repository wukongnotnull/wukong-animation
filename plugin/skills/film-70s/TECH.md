# 70 年代胶片 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 胶片后期 | `film-post`：faded 调色、光晕（crt 的 glow）、颗粒、尘点、遮幅 | 与其他胶片风格共用 |
| 公路透视 | 一点透视多边形 + 按幂次分布的中线 | 中线滚动是时间的纯函数 |
| 变焦 | 围绕主体的缩放变换 | 景别连续变化，不产生硬切 |

不需要 WebGL 或第三方库。1080p 一帧约 20–35 ms（光晕需要一次模糊）。

## 积木 API（`scripts/seventies.js` → `wk.seventies`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.seventies.palette`
见 STYLE.md「2. 色彩」。

### `road(ctx, s, { sun, dash })`
公路景；`sun` 太阳高度，`dash` 中线滚动。

### `car(ctx, { x, y, w, plate, u })` · `dust(ctx, x, y, size, t)` · `flare(ctx, s, x, y, k)`
旅行车、扬尘、光斑。

### `title(ctx, s, text, { x, y, size, progress, align, family })` · `finish(ctx, s)`
片名与后期。

```js
wk.seventies.road(ctx, s, { sun: 0.3, dash: t * 0.6 });
wk.seventies.car(ctx, { x: s.W / 2, y, w, u: s.u });
wk.seventies.finish(ctx, s);
```

## 性能要点

- 台地与沙地缓存；光晕每帧一次整幅模糊。
