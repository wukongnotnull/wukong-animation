# 萤火光点 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 夜景 | 天空、远山、近山与树各缓存成一张大图，按视差层平移缩放 | 远景不随时间变，只画一次；视差让推拉、抬头有纵深 |
| 草丛 | 三层草叶（远、中、近），每帧按 t 轻摆后矢量重画，一层一次 `fill` | 摆动是正弦的纯函数；矢量放大到 ×2.5 仍锐利 |
| 光点 | 预渲染的发光贴图（清晰 1 张 + 失焦 5 档），`lighter` 叠加 | 上百个光点只是上百次 `drawImage`；失焦就是换贴图、放大 |
| 漂浮与闪烁 | 位置 = 起点 + 1D fBm 噪声 + 小正弦；亮度 = 按各自周期的脉冲曲线；同步 = 按波前到达时刻的脉冲 | 都是 t 的解析式，任意跳帧 |
| 草叶照明 | 亮着的光点作为屏幕空间光源，草叶中部与叶尖到光源的距离算出亮度，按 4 档描亮边 | 不需要光照模型，几千片草 × 几十个光源也很快 |

只用 `canvas2d` 工具包。规划表里写了 `webgl`，实际没有用到。

## 坐标

- **舞台**：1920 × 1080 设计像素，地平线约 y = 560–700，树根 y ≈ 612，前景草根 y ≈ 1100（画外）。天空向上延伸到 y = −820，抬头时露出来。
- **视差层**：每层一个系数 p——天空 0.05、远山 0.15、近山与树 0.35、远草 0.5、中草 0.75、近草 1，光点 0.42–1.05，飞到镜头前的 > 1。
- **机位**：`cam = { ox, oy, zoom }`。p 层的缩放 `S = (1 + (zoom − 1)·p)·base`，中心 `(960 + ox·p, 540 + oy·p)`。`base = FF.base(s)`：横版等于 `s.u`，竖版按舞台高度铺满。
- **时间**：一律用全片时间 `s.gt`。

## 积木 API（`scripts/firefly.js` → `wk.firefly`）

### 机位与层
- `layer(s, cam, p)` → `{ S, map(x, y), apply(ctx) }` · `base(s)` · `blend(a, b, k)` · `path(keys, t)`（相邻关键帧 sineInOut）

### 夜景与草
- `backdrop(ctx, s, cam, { moon: [x, y, r], tree: [x, 根 y, 大小], blur })`：天空、星、月、远山、近山与树（缓存）；`blur` 为远景失焦（对焦在近处时用）。
- `grass(ctx, s, cam, t, layer, lights, { wind })`：一层草。`layer = { p, y, n, h: [min, max], w: [min, max], color, seed }`；`lights` 为 `FF.lights` 的结果（只传同一深度附近的）。

### 光点
- `swarm({ n, seed, x, y, p, wake, sync })` → 群：`x / y / p` 为范围，`wake` 为醒来时刻范围，`sync(f)` 决定谁参与同步。按参数缓存。
- `state(sw, t, { waves, syncMix, gain })` → `[{ x, y, p, b, size }]`：某时刻的位置与亮度。`waves = [{ at, x0, speed, dur }]`。
- `pulse(x)`：一次闪烁的亮度曲线（x∈[0,1]：0.35 亮起、0.65 熄灭）。剧本里指定的光点可以直接用它写。
- `project(s, cam, list, { focus, dof })` → 屏幕坐标、半径、失焦程度 `blur`（离对焦视差 `focus` 越远越虚越大；p > 1 的按透视更快放大）。
- `lights(pts, s)`：草叶照明的光源。
- `draw(ctx, s, pts, { pMin, pMax, alpha })`：只画视差在 [pMin, pMax) 的光点，用来与草层前后穿插。
- `ambient(ctx, s, pts, { filter, gain, r })`：一群光点的环境光（同步闪烁时整片发亮）。

### 文字与收边
- `title(ctx, s, { text, x, y, size, k })`：小薇体题字，上浮淡入。
- `finish(ctx, s)`：暗角。

```js
const FF = wk.firefly, cam = { ox: 0, oy: 0, zoom: 1 };
const sw = FF.swarm({ n: 80, seed: 5, x: [0, 1920], y: [600, 980], p: [0.5, 1], wake: [0, 3] });
const pts = FF.project(s, cam, FF.state(sw, s.gt), { focus: 0.8 }), lights = FF.lights(pts, s);
FF.backdrop(ctx, s, cam);
FF.grass(ctx, s, cam, s.gt, { p: 0.75, y: 880, n: 700, h: [50, 125], w: [4, 7], color: FF.palette.grassMid, seed: 62 }, lights);
FF.draw(ctx, s, pts);
FF.finish(ctx, s);
```

## 性能要点

- 远景三张缓存图（按最大推近留了 1.25–1.6 倍分辨率），每帧三次 `drawImage`；远景失焦时加一次 `filter: blur`。
- 草：远 900 + 中 700 + 近 520 片，画外的跳过；每片草对同层光源算一次距离（几十个光源时约十万次运算）。
- 光点：一两百次 `drawImage`。
- 示范片 1080p 一帧实测约 60–110 ms（远景失焦与大光斑的帧最慢）。
