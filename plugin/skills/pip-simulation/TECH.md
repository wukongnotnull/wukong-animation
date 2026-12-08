# 画中画模拟 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 主画面的模拟 | 纯 JS 积分（跟驰模型 + 两相位信号），首帧按参数预计算并缓存全片每帧的位置与速度 | 结果是 `t` 的纯函数：任意跳帧、并行渲染都一样；几百辆车、几十秒只要几百毫秒 |
| 城市底图、车、信号 | Canvas 2D 矢量，每帧在 cam 变换里重画 | 同一份绘制函数既画主画面，也画小窗里的放大；推到 ×6 仍锐利 |
| 小窗 | 圆角裁切 + 投影 + 标题栏；内容是同一份数据的另一个 cam 或另一种图 | 换位时只要插值窗口矩形，内容自动跟着缩放 |
| 曲线、时空图、小曲线卡 | 直接从模拟数据取样画折线 | 与主画面的车完全同步，不另做数据 |

只用 `canvas2d` 工具包，不需要 WebGL 或第三方库。

## 坐标

- **世界米**：模拟与底图都用米（示范片路网 630 × 400 米）。`cam(rect, { cx, cy, span })` 把世界上 `span` 米宽的范围映射进屏幕矩形 `rect`。
- **屏幕像素**：小窗、标题、标注；长度都乘 `s.u`。主画面上的点用 `cam.map([x, y])` 换到屏幕再连引线、贴标注。
- **时间**：模拟时间就是全片时间 `s.gt`（秒），`traffic` 记录 `[t0, t1]` 每帧的状态；`t0` 可以取负数，留出曲线的历史。

## 积木 API（`scripts/pip.js` → `wk.pip`）

### 模拟
- `traffic(o)` → `sim`：方格路网车流。`o = { xs, ys, ext, cycle, amber, offsets, cars, t0, t1, warmup, fps, seed, v0, accel }`：竖路 x 坐标、横路 y 坐标、世界范围、信号周期与黄灯、各路口东西向绿灯开始时刻 `offsets[i][j]`、每条车道的车数 `cars.x[i] = [东行, 西行]` / `cars.y[j] = [南行, 北行]`。按参数缓存。
- `sim.lane(axis, road, dir)` · `sim.car(lane, k, t)` → `{ s, v }` · `sim.world(lane, s)` → `[x, y, 朝向]`
- `sim.signal(i, j, axis, t)` → `'g' | 'a' | 'r'` · `sim.queueLane(lane, c, t)` · `sim.queue(i, j, t)`：某进口 / 某路口的排队辆数。
- `sim.dist(lane, c, s)`：离第 c 条停车线的距离 · `sim.wave(lane, c, tg)` → `[[起步时刻, 离线距离, 车号], …]`：tg 变绿时排队车辆依次起步。

### 机位与底图
- `cam(rect, { cx, cy, span })` → `{ map, apply, scale }` · `blend` · `path(moves, t)` · `lerpRect(a, b, k)` · `clip(ctx, r, fn)`
- `cityPlan(sim, { seed, parks })`：按路网生成街区、沿街的楼与树（缓存）；`parks` 为 `[[行, 列], …]` 街区号。
- `city(ctx, sim, plan, { detail })`：纸色底、街区、带投影的楼、公园、道路；`detail` 0..1 加车道线、停车线、斑马线。
- `signals(ctx, sim, t, { width })`：每个进口停车线处的信号色条。
- `cars(ctx, sim, t, { big, filter })`：车（颜色按 `speedColor(v)`：行驶石板蓝、减速橙、停车红）；`big` 时画车窗、车灯与刹车灯。

### 小窗与界面
- `window(ctx, s, { rect, title, sub, k, live, bar, from }, draw)` → 内容区：圆角小窗，`k` 从 `from` 放大到位，`bar` 0..1 为标题栏高度（换位时收起）。
- `leader(ctx, s, rect, p, { k })`：从小窗最近的角拉到主画面上的点。
- `chart(ctx, s, rect, { series, t0, t1, y1, now, bands, yLabel, xLabel })`：曲线图（只画到 `now`，末端读数）；`bands` 为时间轴下的色带（信号相位）。
- `spacetime(ctx, s, rect, sim, lane, c, { t0, t1, d0, d1, now, wave, waveK })`：时空图，每条线一辆车，停车线处信号色带，起步波连线。
- `spark(ctx, s, { x, y, title, data, t0, t1, y1, now, k, hot })`：路口旁的小曲线卡。
- `title` · `legend` · `clock` · `note` · `sample`：标题块、图例、模拟时钟、白底标注牌、「示意」角标。
- 工具：`text` · `measure` · `speedColor` · `palette`。

```js
const P = wk.pip;
const sim = P.traffic({ xs: [0, 150], ys: [0, 120], ext: [-90, -80, 240, 200], offsets: [[0, 6], [12, 18]], cars: { x: [[10, 10], [10, 10]], y: [[6, 6], [6, 6]] }, t0: 0, t1: 12 });
const plan = P.cityPlan(sim, { seed: 3 });
const full = { x: 0, y: 0, w: s.W, h: s.H, r: 0 };
const cam = P.cam(full, { cx: 75, cy: 60, span: 300 });
ctx.save(); cam.apply(ctx); P.city(ctx, sim, plan); P.signals(ctx, sim, s.gt); P.cars(ctx, sim, s.gt); ctx.restore();
const pip = { x: s.W - 520 * s.u, y: s.H - 340 * s.u, w: 480 * s.u, h: 300 * s.u, r: 16 * s.u };
P.window(ctx, s, { rect: pip, title: '路口放大', k: wk.seg(t, 1, 1.6) }, (g, b) => { const c2 = P.cam(pip, { cx: 140, cy: 120, span: 70 }); g.save(); c2.apply(g); P.city(g, sim, plan, { detail: 1 }); P.cars(g, sim, s.gt, { big: 1 }); g.restore(); });
P.leader(ctx, s, pip, cam.map([150, 120]), { k: wk.seg(t, 1.5, 2) });
P.sample(ctx, s);
```

## 性能要点

- `traffic` 在首帧积分：预热 `warmup` 秒 + 记录 `t1 - t0` 秒，步长 1/fps；示范片约 300 辆车、101 秒，约 0.4 秒。记录量为 帧数 × 车数 × 2 个浮点数。
- 底图每帧矢量重画（约 20 个街区、两三百栋楼）；小窗与换位会多画一遍。小窗不超过两个。
- 曲线与时空图每帧从数据取样：曲线 0.25 秒一点，时空图 0.1 秒一点；12 张小曲线卡 0.5 秒一点。
- 帧差主要来自换位：小窗张开成主画面给 ≥ 0.8 秒（示范片 0.8 秒，实测最大 17.0）。
