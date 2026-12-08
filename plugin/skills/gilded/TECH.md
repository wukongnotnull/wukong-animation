# 金箔彩绘 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 羊皮纸 | `c2d.paper` + 低频斑驳与微皱浮雕（缓存） | 只画一次 |
| 矿物色平涂 | 多边形裁剪 + 平涂 + 颜料颗粒纹理 + 深边；进度为沿某方向刷过的参差前沿 | 平涂本身不需要湿画；纹理只贴形的外接框那一块 |
| 金箔 | 裁剪到形 → 按网格一片片贴（进度）→ 随取景相位变化的金属线性渐变 → 箔缝、裂纹、压印纹理（缓存，multiply）→ 斜向高光带（screen） | 2D 渐变就能做出"随视角流动"的反光，不需要 WebGL |
| 缠枝 | 沿边框中线的正弦偏移茎 + 波峰处的卷须、叶、花 | 生长进度就是沿线长度，纯函数 |
| 首字 | 字体字形 + 渐变填色 + 白描 + 黑边，扫入 | 字形用登记字体，换字即换首字 |

规划表里写了 `webgl`，实际没有用：上面几项 2D 都能完成，且帧帧确定。1080p 一帧约 60–120 ms。

## 积木 API（`scripts/gilded.js` → `wk.gilded`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.gilded.palette` · `mix(a, b, k)`
见 STYLE.md「2. 色彩」；两色插值。

### `parchment(ctx, s)`
羊皮纸（画内坐标，画在取景变换里）。

### `outline(ctx, pts, { u, progress, width, closed, color })` · `tracery(ctx, pts, { u, progress })`
细黑线按进度描出；白色细描。

### `flat(ctx, s, pts, { color, progress, angle, light, hole, edge, seed })`
矿物色平涂；`hole` 挖空内形（环形边带）。

### `gold(ctx, s, polys, { progress, phase, sheen, punch, sheet, seed })` · `goldDot(ctx, x, y, r, { progress })`
金箔（一个或多个多边形一起贴）；金色小圆点。

### `vine(ctx, s, path, { progress, amp, period, flowers, seed })`
缠枝沿 `path` 生长。

### `initial(ctx, s, { x, y, size, char, family }, { line, fill, gold, curl, phase, sheen })`
装饰首字。

### `script(ctx, lines, { x, y, size, lead, progress, rubric })`
手抄正文逐字写出，`rubric` 让每行首字用朱红。

### `leaf` · `petal` · `circle` · `arch` · `branch` · `path` · `bbox`
形的点列与工具。

### `view(s, v)` · `blendView(a, b, k)` · `clampView(s, v)` · `phaseOf(s, v)`
取景、插值、限制不出画、金属反光相位（随取景变化）。

```js
const v = G.clampView(s, v0), phase = G.phaseOf(s, v);
ctx.save(); G.view(s, v)(ctx);
G.parchment(ctx, s);
G.gold(ctx, s, archInner, { progress: k, phase, sheen, punch: true });
G.flat(ctx, s, bird.body, { color: P.lapis, light: P.lapisLight, progress: k2 });
G.outline(ctx, bird.body, { u: s.u, progress: k1 });
ctx.restore();
```

## 性能要点

- 纹理（羊皮纸、颜料颗粒、金箔纹、压印）都按画幅缓存，贴图时只取形的外接框（`sub`）。
- 平涂的深边用两道半透明描边，不用 `filter: blur`。
- 形的点列只依赖画幅，在 `shots/common.js` 里按尺寸缓存一次。
