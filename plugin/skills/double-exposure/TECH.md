# 双重曝光 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 剪影 | 单位框里两条三次贝塞尔路径（脸颈肩、长发），按尺寸缓存为 `Path2D`；飘出的细发是由根部渐细的弧，末端随 `s.gt` 缓慢摆动 | 贝塞尔轮廓柔和、没有多边形感；发型让剪影读得出是一位年轻女性 |
| 遮罩 | 每帧一张离屏遮罩：脸颈肩 + 长发与细发，头发沿左下方向线性渐隐到发梢 | 人像影调与风景共用同一张遮罩，头发同样是风景的窗口 |
| 叠印 | 人像影调在离屏层里按遮罩裁出后画到主画布；风景画在离屏层、`destination-in` 遮罩（可羽化），再以 `screen` 叠上 | 与底片叠印同一原理：人像暗处显风景，亮处融进底色 |
| 内景 | Canvas 2D：渐变天、分层松林（视差）、雾带、斜光；灰蓝夜空与星点、两层光晕的月、七层涌浪、波光、月下亮带与碎影 | 全部代码绘制；位置由 `s.gt` 决定，可跳帧 |
| 叠化 | `tide`：后一幅内景画在另一张离屏层，用一条上移的柔边线性渐变裁出，从下往上漫过前一幅 | 过程中两幅各占一半、都看得清；叠化只发生在剪影内部 |
| 胶片感 | `film-post` 的颗粒与暗角；漏光为缓慢起伏的暖色径向渐变（screen） | 复用工具包 |

规划表里写了 `webgl`，实际没有用：滤色混合与遮罩 2D 就能做到。1080p 一帧约 30–60 ms（每帧多一张遮罩与人像层；叠化时两幅内景各画一次）。

## 积木 API（`scripts/dexp.js` → `wk.dexp`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.dexp.palette`
见 STYLE.md「2. 色彩」。

### `profile({ x, y, h })`
剪影：返回 `{ body, hair, eye, nose, chin, crown, nape, front, back, map, k }`；`body`、`hair` 为 `Path2D`（贝塞尔），`map(x, y)` 把 1000 单位框坐标换成像素。

### `mask(s, pr, t, view)` · `strands(g, pr, t)`
每帧的剪影遮罩（整张画布，含长发、细发与发梢渐隐），返回画布；细发单独画在当前变换下。`portrait` 与 `expose` 传入同一张 `mask` 可省一次绘制。

### `ground(ctx, s)` · `portrait(ctx, s, pr, { k, view, mask, t })` · `expose(ctx, s, pr, draw, { k, view, feather, mask, t })` · `eye(ctx, pr, { k, u })`
浅底；人像影调（画在整张画布上，取景由 `view` 给出）；叠印（`draw(g)` 画内景）；闭着的眼。

### `tide(g, s, b, k, drawA, drawB, { soft })`
潮汐式叠化：`drawB` 从内景底部向上漫过 `drawA`，`k` 0..1，`soft` 柔边占内景高度的比例（默认 0.35）。在 `expose` 的 `draw` 里调用。

### `forest(g, s, t, b)` · `nightSea(g, s, t, b, { moon, horizon, rise })` · `pines(o)` · `mist(g, o)` · `bird(g, x, y, S, phase, color)`
内景：雾中松林、夜海与月；林线多边形、雾带、飞鸟。`b` 为内景范围 `{ x0, x1, y0, y1 }`，`t` 用 `s.gt`。

### `leak(ctx, s, t, k)` · `finish(ctx, s)` · `title(ctx, { x, y, size, title, sub, progress, u, align })`
漏光、胶片后期、片头式标题。

### `view(s, v)` · `blendView(a, b, k)` · `clampView(s, v)` · `pathOf(pts)`
取景、插值、限制不出画、点列转路径。

```js
const pr = wk.dexp.profile({ x: 0.17 * s.W, y: 0.06 * s.H, h: 0.95 * s.H });
ctx.save(); view(ctx); wk.dexp.ground(ctx, s); ctx.restore();
const mask = wk.dexp.mask(s, pr, s.gt, view);
wk.dexp.portrait(ctx, s, pr, { k: 1, view, mask });
wk.dexp.expose(ctx, s, pr, (g) => wk.dexp.tide(g, s, b, k, (h) => wk.dexp.forest(h, s, s.gt, b), (h) => wk.dexp.nightSea(h, s, s.gt, b)), { k: 1, view, mask });
wk.dexp.finish(ctx, s);
```

## 性能要点

- 离屏层按名字与尺寸复用（hair、mask、tone、scene、tide 各一张）；剪影路径按尺寸缓存。遮罩每帧只画一次，传给 `portrait` 与 `expose` 共用。
- 星点、波光、涌浪、松林的随机位置每帧用固定种子重算，数量控制在百级。
- 叠化期间两幅内景都要画，其余时间只画一幅。
