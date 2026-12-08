# 马克笔速写 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 肯定的线稿 | 折线逐段画成略弯的直线，两端按种子延长；`double` 再错开带一道 | 针管笔没有压力变化，不需要 `drymedia` 的颗粒与收尖；"出头"是最能认出设计手绘的特征 |
| 色带 | 每一笔是一个斜切的四边形，multiply 叠色；两侧各加一道窄边、中间几道笔毡细纹、两端加停顿深点 | 硬边、均匀、可叠加；同色重叠自然变深，不需要单独算叠痕 |
| 平涂一块面 | 按走笔方向把多边形切成一条条带子（求每条带子与多边形的交点），来回走笔，再按多边形裁切 | 任意凸多边形（透视里的四边形）都能涂；暗面换个角度再调一遍 |
| 留白 | `keepOut`：每个形状各做一次 evenodd 裁切 | 马克笔盖不出浅色，亮的小形体只能留出来；形状之间允许重叠 |
| 透视 | 示范片在 `shots/common.js` 里用一个三行的投影函数把米制坐标投到纸面 | 两点透视只需绕竖轴转一个角度，不需要 3D 库 |
| 换景别 | `view` 取景变换 | 全部是矢量绘制，放大不失真 |

只用 `canvas2d` 工具包（离屏缓存与路径平滑）。不需要 WebGL 或第三方库。1080p 一帧约 5–15 ms。

没有用 `wetmedia`：那是水彩的晕染与湿边，和马克笔的硬边色带相反。

## 积木 API（`scripts/marker.js` → `wk.marker`）

长度参数都是已乘 `s.u` 的像素；每个函数的参数对象里带 `u: s.u`（线宽、笔头宽、出头长度的缺省值按它算）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。除 `paper` 外，所有部件都画在取景变换之内。

```js
const M = wk.marker, C = M.palette, u = s.u, v = { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
M.paper(ctx, s);
ctx.save();
M.view(ctx, s, v);
// 先颜色（multiply，先后只影响动画），再线稿，最后高光
ctx.save();
M.keepOut(ctx, [windowPoly]);                                    // 大面让开窗
M.fill(ctx, front, { u, color: C.teal, angle: Math.PI / 2, nib: 40 * u, gap: 16, progress: k1 });
ctx.restore();
M.fill(ctx, side, { u, color: C.teal, angle: Math.PI / 2, progress: k2 });           // 暗面第一遍
M.fill(ctx, side, { u, color: C.teal, angle: 1.05, alpha: 0.62, progress: k3 });     // 暗面第二遍，换方向
M.ink(ctx, front, { u, width: 4 * u, close: true, double: true, progress: k0 });
M.gel(ctx, [[x0, y0], [x1, y1]], { u, width: 5 * u, progress: k4 });
ctx.restore();
```

### `palette`
`{ paper, ink, pencil, teal, red, yellow, kraft, green, pine, sky, g2, g5, g8, white }`，见 STYLE.md「2. 色彩」。

### 纸与取景：`paper(ctx, s)` · `view(ctx, s, v)` · `blendView(a, b, k)`
`v` 是 `{ cx, cy, zoom }`。`paper` 是缓存的整张纸，放在 `view` 之前。`blendView` 的倍数按对数插值。

### 线：`ink(ctx, pts, o)` · `guide(ctx, a, b, o)` · `ellipse(ctx, cx, cy, rx, ry, o)` · `ellipsePts(...)` · `hatch(ctx, poly, o)`
`ink` 的 `o`：`u`、`width`（缺省 3.2u）、`color`、`progress`、`over`（两端出头，1080p 像素，缺省 7）、`close`、`double`（再带一道）、`curve`（点列本身是曲线：整条平滑着画，不出头）、`wobble`、`seed`。`guide` 是很淡、出头很长的铅笔直线。`hatch` 的 `o`：`angle`、`spacing`、`width`、`progress`。

### 色：`stroke(ctx, a, b, o)` · `fill(ctx, poly, o)` · `swash(ctx, o)` · `keepOut(ctx, polys)`
- `stroke`：`{ u, color, nib, alpha, progress, skew, dwell, seed }`；`nib` 笔头宽（缺省 30u），`alpha` 一遍的浓度（缺省 0.8），`skew` 笔头斜切的程度。
- `fill`：`{ u, color, angle, nib, overlap, gap, alpha, progress, reverse, seed }`；`angle` 走笔方向（弧度），`overlap` 相邻两笔重叠的比例（缺省 0.14），`gap` 每笔两端离边线留白的最大长度（1080p 像素，0 为涂满）。多边形应为凸的；凹的形状拆成几块。
- `swash`：`{ x, y, w, h, u, color, count, angle, nib, alpha, progress, seed }`，在范围里扫 `count` 笔。
- `keepOut`：调用前后自己 `ctx.save()` / `ctx.restore()`。

### 树：`foliage(ctx, { x, y, r, u, progress, line, seed })`
`progress` 是上色进度，`line` 是轮廓进度。

### 高光与文字：`gel(ctx, pts, { u, width, progress })` · `dots(ctx, pts, { u, r, progress })` · `write(ctx, text, o)`
`dots` 的每个点是 `[x, y, 倍数]`。`write` 的 `o`：`{ x, y, size, color, bold, align, rotate, progress }`，`y` 为基线，返回整行宽度。

## 性能要点

- 全部是矢量路径；只有纸是缓存的离屏图。
- `fill` 每次调用求一遍带子与多边形的交点，一块面十几条带子；一帧上百次调用没有问题。
- `keepOut` 每个形状一次裁切；形状超过二十个时先把相邻的形状合并。
- 场景的几何（透视投影后的多边形）按画幅缓存一次，不要每帧重算。
