# 扁平尺度漫游 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 跨六个数量级的连续变焦 | 一个以米为单位、焦点为原点的世界；取景只由视野宽的对数 `l` 决定（`track` → `view`） | 一条曲线贯穿全片，任意时刻都能直接算出画面，可 seek；对数匀速让每级停留的时间相同 |
| 多级嵌套 | 每级场景都画在同一个世界里，下一级主角摆在原点；每级只在自己的 `l` 区间里画（`fade`） | 不需要拼接图片或切换场景，上一级自然缩成下一级里的一个点 |
| 细节层级（LOD） | 按「一样东西在屏幕上有多少像素」淡入细节（`lod`）：树从圆点 → 树干与三档明暗 → 叶团；叶子的侧脉；叶面的网眼与气孔 | 和时间无关，只和缩放有关；同一棵树在任何镜头里画法一致 |
| 极端缩放下的数值精度 | 大块地形只在看得见的 x 范围里取样（`land`）；格子类细节只枚举看得见的格子（`mesh`、`stomata`）；极近时跳过远处的大场景 | 每米 60 万像素时也不会画出上亿像素的坐标 |
| 刻度与比例尺 | 屏幕层：对数尺按 `l` 平移；比例尺在 1、2、5 × 10ⁿ 之间换档 | 变焦一动，读数就跟着连续变 |

不依赖工具包，只用 Canvas 2D 原生接口，不需要 WebGL 或第三方库；画面全程在缩放，没有不随时间变化、值得缓存的层。示范片 16 秒在本机代理渲染 7–16 秒（视机器负载；林子一级要画几百棵树，叶脉一级要画几千条网眼边）。

## 积木 API（`scripts/scalezoom.js` → `wk.scalezoom`）

屏幕层的长度都是已乘 `s.u` 的像素；世界层（`world` 之后）的单位是米。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.scalezoom.palette`
见 STYLE.md「2. 色彩」。

### `track(t, { t0, t1, from, to, ramp })` → `l` · `peakSpeed(o)`
指数变焦曲线：返回视野宽的 log10（米）。`ramp` 是两端升降速各占的比例。`peakSpeed` 返回最快的数量级 / 秒。

### `view(s, l, fx, fy)` → `{ l, f, k, ox, oy, x0, x1, y0, y1 }` · `world(ctx, v)` · `sees(v, x0, y0, x1, y1)`
取景：视野宽 `f = 10^l` 米，焦点落在画面 `(fx·W, fy·H)`；`k` 每米多少像素；`x0..y1` 看得见的世界范围。`world` 进入世界坐标（用完 `ctx.restore()`）。

### `fade(l, a, b, c, d)` · `lod(v, m, p0, p1)`
一级场景在 `[a, b]` 淡入、`[c, d]` 淡出（不需要的一端给 ±Infinity）；`m` 米在屏幕上从 `p0` 到 `p1` 像素之间淡入。

### `profile(pts)` → `y(x)` · `land(ctx, v, fn, { color, top, x0, x1, n })`
地形剖面（`[x, y, 斜率]` 的三次埃尔米特曲线，y 向下）；`land` 填 `fn(x)` 以下（给 `top` 时只填 `top(x)` 与 `fn(x)` 之间）。

### `makeTree(rng, { x, ground, h, kind, tone })` · `tree(ctx, v, tr)`
生成并画一棵扁平树。`kind`：`broad` 阔叶、`pine` 针叶。

### `leafGeom(len, wid, n)` · `leafAt(g, ang, a, b)` · `leafPt(lf, a, b)` · `leafPath(ctx, lf)` · `leaf(ctx, v, lf)`
叶子几何（叶子坐标：`a` 沿主脉、`b` 横向，米）；`leafAt` 让叶子上的点 `(a, b)` 落在原点；`leaf` 画叶子，`lf.inner(ctx)` 在叶面与叶脉之间画更细一级的细节（已裁切到叶片）。

### `mesh(ctx, v, { pitch, width, color, fills, keep, jit, rot, bend, seed, minPx })` · `stomata(ctx, v, { pitch, size, keep, seed, color, slit, minPx })`
叶脉网（弯曲的网眼，可填两色）与气孔；只枚举看得见的格子，网眼或气孔在屏幕上太小时不画。

### `ruler(ctx, s, { l, stops, x, top, bottom, pitch, u })` · `fmt(m, digits)`
数量级刻度与当前尺度读数；`stops` 是 `[{ at, name }]`（`at` 为 log10 米）。`fmt(0.032)` → `「3.2 厘米」`。

### `scalebar(ctx, s, v, { x, y, minPx, u, note })` · `tag(ctx, text, x, y, u)` · `title(ctx, s, { text, sub, x, y, u, alpha })`
比例尺（`note` 写在旁边的标签，如「示意」）、小标签、片名卡。

```js
// 从 1 毫米拉远到 10 米：一片叶子 + 一棵树
const Z = wk.scalezoom, l = Z.track(s.gt, { t0: 0.5, t1: 6, from: -2.5, to: 1.5, ramp: 0.2 }), v = Z.view(s, l, 0.4, 0.52);
const g = Z.leafGeom(0.09, 0.042), lf = Z.leafAt(g, -1, 0.05, 0.008);
ctx.fillStyle = Z.palette.sky; ctx.fillRect(0, 0, s.W, s.H);
Z.world(ctx, v);
if (l > -2) Z.tree(ctx, v, s.state.tree); // setup 里：s.state.tree = Z.makeTree(s.rng, { x: -1.2, ground: 6, h: 9 })
if (l < 0.8) Z.leaf(ctx, v, { ...lf, alpha: Z.fade(l, -Infinity, -Infinity, 0.3, 0.8), inner: (c) => Z.mesh(c, v, { pitch: 0.0009, width: 0.00008, color: Z.palette.leafVein }) });
ctx.restore();
Z.ruler(ctx, s, { l: l - Math.log10(3), stops: [{ at: -3, name: '叶脉' }, { at: 1, name: '树' }], u: s.u });
Z.scalebar(ctx, s, v, { x: 76 * s.u, y: s.H - 72 * s.u, u: s.u, note: '示意' });
```

## 性能要点

- 场景表（树、叶子、地形控制点）只在脚本加载时生成一次；每帧只做取景和绘制。
- 每级场景先用 `l` 判断要不要画，再用 `sees` 跳过画面外的东西；大块地形只取看得见的一段。
- `mesh` 一次最多枚举 3 万个格子，超出就不画（说明网眼已经小到看不见，应该已经淡出）；同一种颜色的网眼合成一条路径一次填充。
- 帧差主要来自变焦速度：示范片的对数速度峰值约 0.55 数量级 / 秒，实测最大相邻帧差 15.2（qc 采样 10fps）。
- 配乐要和画面同步的时刻（每跨过一个数量级）在 `audio/music.mjs` 里用同一条变焦曲线算出，不用声音同步点驱动画面。
