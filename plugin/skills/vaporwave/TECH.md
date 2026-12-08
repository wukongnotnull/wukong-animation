# 蒸汽波 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 滚动网格 | 横线按深度等距（y = 地平线 + 深度 / z），z 随 t 平移取模；竖线从灭点放射 | 无限滚动、是 t 的纯函数 |
| 切缝落日 | 离屏圆 + `destination-out` 切横缝，缝的相位随 t 循环 | 每帧只画一个小离屏层 |
| 石膏柱 | 柱身按竖条算法线着色（凹槽随转角移动），柱础 / 柱顶是绕竖轴转的方台 | 2D 画布就能看出旋转与石膏质感 |
| 立方体 | 8 个顶点三维旋转、弱透视、背面剔除、按法线受光 | 简单、确定 |
| 老式窗口 | 立体边框（亮边左上、暗边右下）、渐变标题栏、线框缩放动画 | 通用的老式界面语言，不复制任何具体系统 |
| 录像带质感 | `film-post` 的 `tone` / `crt` / `grain` + 自带的通道色差与跟踪噪带 | 色差按红、青两个通道分开平移，暗底上不发灰 |

不需要 WebGL 或第三方库。1080p 一帧约 40–80 ms（色差与噪带各需一次整帧拷贝）。

## 积木 API（`scripts/vapor.js` → `wk.vapor`）

长度参数都是已乘 `s.u` 的像素；坐标是世界坐标（1 倍取景时等于屏幕坐标）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.vapor.palette` · `mix(a, b, k)`
色板（见 STYLE.md「2. 色彩」）与颜色混合。

### 取景
- `camera(s, keys, t)` → `{ cx, cy, zoom }`：`keys = [[时刻, [cx 比例, cy 比例, 倍数]], …]`，两帧之间 sineInOut。
- `view(ctx, s, v)` 进入取景变换（与 `ctx.restore()` 成对）；`blend(a, b, k)`。

### 场景
- `sky(ctx, s, { horizon })`（缓存）· `sun(ctx, s, { x, y, r, t, speed, slits })` · `mountains(ctx, s, { horizon, x0, x1, height, seed })`（缓存）· `grid(ctx, s, { horizon, t, speed, cols, color })`
- `palm(ctx, { x, y, h, lean, t, seed, u })` · `column(ctx, { x, y, h, r, angle, step, u })` · `cube(ctx, { x, y, size, ax, ay, u })` · `sphere(ctx, { x, y, r })`

### 界面与文字
- `window(ctx, { x, y, w, h, title, open, min, target, draw(ctx, inner), u })`：`open` 0→1 弹出、`min` 0→1 缩向 `target`
- `bevel(ctx, x, y, w, h, { u, pressed, fill })` · `button(ctx, { x, y, w, h, label, pressed, u })` · `cursor(ctx, x, y, size, u)` · `taskbar(ctx, { x, y, w, h, tasks, clock, u })` · `zoomRects(ctx, a, b, k)`
- `wide(ctx, text, { x, y, size, color, tracking, reveal })` · `chrome(ctx, text, { x, y, size, skew, reveal, u })`

### 后期
- `finish(ctx, s, { t, chroma, band, fade, lines, grain })`：褪色、色差、跟踪噪带、扫描线、颗粒、暗角。
- `osd(ctx, s, { t, label })`：录像带屏显，`finish` 之后画。

```js
const v = wk.vapor.camera(s, [[0, [0.5, 0.5, 1]], [4, [0.6, 0.55, 1.8]]], gt);
wk.vapor.view(ctx, s, v);
wk.vapor.sky(ctx, s, { horizon: 0.6 * s.H });
wk.vapor.sun(ctx, s, { x: 0.5 * s.W, y: 0.44 * s.H, r: 0.21 * s.H, t: gt });
wk.vapor.grid(ctx, s, { horizon: 0.6 * s.H, t: gt });
ctx.restore();
wk.vapor.finish(ctx, s, { t: gt });
wk.vapor.osd(ctx, s, { t: gt });
```

## 性能要点

- 天空与远山缓存；落日、网格每帧重画（几十条线，很快）。
- 石膏柱竖条数 = 2r / step，推近时 step 变小，条数随之增多，单根柱子仍在 200 条以内。
- 色差与噪带各一次整帧拷贝；不要再叠加别的整帧滤镜。
