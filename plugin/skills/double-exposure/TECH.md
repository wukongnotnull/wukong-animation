# 双重曝光 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 剪影 | 单位框里的侧脸到肩轮廓，Catmull-Rom 平滑（`c2d.smoothPath`），按尺寸缓存 | 一条路径同时当人像形状和风景的遮罩 |
| 叠印 | 人像影调画在主画布；风景画在离屏层、`destination-in` 裁进剪影，再以 `screen` 叠上 | 与底片叠印同一原理：人像暗处显风景，亮处融进底色 |
| 内景 | Canvas 2D：渐变天、分层松林（视差）、雾带、斜光；夜空、月、海、月光碎影 | 全部代码绘制；位置由 `s.gt` 决定，可跳帧 |
| 叠化 | 同一离屏层里两幅内景按透明度混合 | 叠化只发生在剪影内部 |
| 胶片感 | `film-post` 的颗粒与暗角；漏光为缓慢起伏的暖色径向渐变（screen） | 复用工具包 |

规划表里写了 `webgl`，实际没有用：滤色混合与遮罩 2D 就能做到。1080p 一帧约 25–50 ms（叠化时两幅内景各画一次）。

## 积木 API（`scripts/dexp.js` → `wk.dexp`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.dexp.palette`
见 STYLE.md「2. 色彩」。

### `profile({ x, y, h })`
剪影：返回 `{ pts, eye, nose, chin, crown, nape, front, back, map, k }`，`map(x, y)` 把 1000 单位框坐标换成像素。

### `ground(ctx, s)` · `portrait(ctx, s, pr, { k })` · `expose(ctx, s, pr, draw, { k, view, feather })` · `eye(ctx, pr, { k, u })`
浅底；人像影调；叠印（`draw(g)` 画内景）；闭着的眼。

### `forest(g, s, t, b)` · `nightSea(g, s, t, b, { moon, horizon, rise })` · `pines(o)` · `mist(g, o)` · `bird(g, x, y, S, phase, color)`
内景：雾中松林、夜海与月；林线多边形、雾带、飞鸟。`b` 为内景范围 `{ x0, x1, y0, y1 }`，`t` 用 `s.gt`。

### `leak(ctx, s, t, k)` · `finish(ctx, s)` · `title(ctx, { x, y, size, title, sub, progress, u, align })`
漏光、胶片后期、片头式标题。

### `view(s, v)` · `blendView(a, b, k)` · `clampView(s, v)` · `pathOf(pts)`
取景、插值、限制不出画、点列转路径。

```js
const pr = wk.dexp.profile({ x: 0.17 * s.W, y: 0.06 * s.H, h: 0.95 * s.H });
ctx.save(); view(ctx); wk.dexp.ground(ctx, s); wk.dexp.portrait(ctx, s, pr, { k: 1 }); ctx.restore();
wk.dexp.expose(ctx, s, pr, (g) => wk.dexp.forest(g, s, s.gt, b), { k: 1, view });
wk.dexp.finish(ctx, s);
```

## 性能要点

- 离屏层按尺寸复用一张；剪影点列按尺寸缓存。
- 星点、波纹、松林的随机位置每帧用固定种子重算，数量控制在百级。
- 叠化期间两幅内景都要画，其余时间只画一幅。
