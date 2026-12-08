# 地铁线路图 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 线路几何 | 折线 + 统一半径的圆弧倒角，预先算出每段的起始距离 | 只允许 0°/45°/90° 走向（不合规直接报错）；按距离取点，线可以「开」到任意位置，列车点沿同一几何跑 |
| 线、站、河、公园、站名 | Canvas 2D 矢量，每帧在 cam 变换里重画（单位是「格」） | 推到换乘站近景仍锐利；线宽、字号随图一起缩放，像在看一张真图 |
| 纸面颗粒 | `wk.c2d.cached` 按画幅缓存一张屏幕层 | 只画一次；不随推拉放大 |
| 标题卡、图例、行程卡 | 屏幕坐标的圆角卡片 | 推拉时界面不动 |

只用 `canvas2d` 工具包，不需要 WebGL 或第三方库。

## 坐标

- **格**：线路图的设计网格（示范片 31 × 17 格，整张图在 x 0–30、y 0–16）。线路、站点、河、公园、站名都写格坐标；线宽 0.24 格、站名 0.36 格（见 `SPEC`）。
- **cam**：`cam(s, { cx, cy, zoom, cols, rows })` 在 zoom 1 时把整张图装进画面；`cx, cy` 是画面中心看的格点。
- **屏幕像素**：界面卡片，长度乘 `s.u`。

## 积木 API（`scripts/transit.js` → `wk.transit`）

### 尺寸与机位
- `palette`（`lines` 为 5 种线路色）· `SPEC = { width, radius, tick, capsule, ring, label, gap }`：统一的线宽、转角半径、刻度长、换乘胶囊尺寸、黑圈粗细、站名字号与离线距离。
- `cam(s, v)` → `{ map, scale, apply }` · `blend(a, b, k)` · `path(moves, t)`：机位序列 `[[到达, 起步, 机位], …]`（`sineInOut`）。

### 线路几何
- `route(pts, r)` → `{ segs, total, at(d), locate(p), trace(ctx, d0, d1) }`：`at(d)` 给出距离 d 处的 `{ x, y, ang }`；`locate(p)` 把直线段上的点换成距离；`trace` 把一段加进当前路径。
- `journey(legs, { t0, speed, dwell })` → `{ pos(t), done(t), starts, end, duration }`：多段行程（`legs = [[线路, d0, d1, 颜色], …]`），每段缓起缓停，换乘处停 `dwell` 秒；`done(t)` 返回已走过的部分供高亮。

### 底图（格坐标，在 `cam.apply` 之后画）
- `paper(ctx, s)`（屏幕层，缓存）· `frame(ctx, { x0, y0, x1, y1, k })`：纸面与图框。
- `river(ctx, rt, { k, width, name, nameAt })`：沿一条（也是 0/45/90°）几何铺开的浅蓝河带。
- `park(ctx, [x0, y0, x1, y1], { k, name })` · `district(ctx, name, x, y, { k, size })`：公园块与很淡的片区名。
- `label(ctx, text, x, y, side, { size, weight, k, halo, off })`：统一字号的站名，`side` 为 `n s e w ne nw se sw c`，对齐方式由方位决定。

### 线路与车站
- `line(ctx, rt, { color, head, from, alpha, dot })`：画 `[from, head]` 一段；`dot` 时画头带白心圆点。
- `tick(ctx, rt, d, { color, side, k })` · `terminus(ctx, rt, d, { color, k })` · `interchange(ctx, x, y, { dir, k })`：普通站刻度、终点短杠、白底黑圈换乘胶囊。
- `stations(ctx, rt, list, { color, head, alpha })`：一条线的全部车站，`list = [{ name, at, side, kind: 'stop'|'end'|'x' }]`，画头经过后依次出现（`'x'` 只写站名，胶囊另画）。
- `train(ctx, { x, y, color, k, pulse, r })`：列车圆点与到站扩散圈。

### 界面卡片（屏幕像素）
- `title(ctx, s, { x, y, title, sub, k })` · `legend(ctx, s, { x, y, lines, k })`（还没画出的线显示为灰色虚线「规划中」）· `tripCard(ctx, s, { x, y, from, to, legs, note, progress, k })` · `compass` · `sample` · `text`。

```js
const T = wk.transit, [RED, BLUE] = T.palette.lines;
const L1 = T.route([[2, 4], [10, 4], [13, 7], [24, 7]]);
const L2 = T.route([[14, 0], [14, 12]]);
const cam = T.cam(s, T.path([[0, 0, { cx: 15, cy: 8, zoom: 1 }], [3, 1, { cx: 14, cy: 7, zoom: 2 }]], t));
T.paper(ctx, s);
ctx.save(); cam.apply(ctx);
const h = L1.total * wk.seg(t, 0.5, 2.5, 'sineInOut');
T.line(ctx, L1, { color: RED, head: h, dot: true });
T.stations(ctx, L1, [{ name: '起点', at: [2, 4], side: 'n', kind: 'end' }, { name: '河口', at: [6, 4], side: 's' }], { color: RED, head: h });
T.line(ctx, L2, { color: BLUE, head: L2.total * wk.seg(t, 2, 3) });
T.interchange(ctx, 14, 7, { k: wk.seg(t, 2.6, 2.9) });
ctx.restore();
T.sample(ctx, s);
```

## 性能要点

- 线路几何在镜头文件顶层建一次（`route` 只做几何计算，与时间无关）；每帧只是几十条路径与几十个站名。
- 站名用放大 64 倍的字号再缩回格坐标绘制，避免浏览器对极小字号取整造成的抖动。
- 帧差主要来自推拉：全景与近景之间给 ≥ 1.5 秒（示范片 1.5 秒拉回全图，实测最大 14.2）。
