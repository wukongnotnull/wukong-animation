# 霓虹招牌 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 灯管三层光 | 灯管层（白芯 + 管身）+ 光层（同色形）缩小到 1/2、1/4、1/8 后 `blur` 再 `lighter` 叠加 | 2D 画布就能做出近晕、外光与大范围柔光，不需要 WebGL |
| 墙面受光 | 光层大模糊后与底图 `multiply` 再叠加 | 砖面亮、灰缝暗，光像真的照在墙上，而不是一层彩色雾 |
| 湿地面倒影 | 灯光翻转压扁 → 按行横向错位（波纹）→ 积水遮罩 | 只由 t 决定，水洼里清楚、别处模糊 |
| 灯管字 | 手写体字形当作圆管（白芯 + 彩色描边） | 任意文字都能做成灯管，不用手画每个字 |
| 图形灯管 | 折线圆角路径（`arcTo`），两端电极护套、按间距加支架 | 像烧弯的玻璃管 |
| 底层 | 砖墙、湿地面缓存（墙 1.5 倍分辨率，特写不糊） | 只画一次 |

每帧新建离屏层（光层、灯管层、前景层），不复用画布、不跨帧累积。1080p 一帧约 60–120 ms（几次全屏合成与小图模糊）。

## 积木 API（`scripts/neon.js` → `wk.neon`）

长度参数都是已乘 `s.u` 的像素；坐标是世界坐标（1 倍取景时等于屏幕坐标）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/canvas2d/README.md`、`engine/kits/film-post/README.md`。

### `wk.neon.palette` · `mix(a, b, k)`
色板（见 STYLE.md「2. 色彩」）与颜色混合。

### 时间函数
- `ignite(t, t0, dur?)` → 0..1：通电一闪、回暗、升到全亮。
- `flicker(t, t0, pattern?)` → 0..1：接触不良，默认两次短亮再稳住。
- `hum(t, seed)` → 0.97..1：亮着的灯管极轻的电流起伏。
- `chase(t, t0, i, n, step?, lo?)` → 追逐灯第 i 节的亮度。

### 一帧
- `begin(ctx, s, view)` → 帧对象 `F`；`view = { cx, cy, zoom }`。`blend(a, b, k)` 插值两个取景。
- 底层（画在主画布）：`wall(F)` · `ground(F)` · `plate(F, { x, y, w, h, r?, bolts? })` · `bolt(F, x, y, r)` · `cable(F, a, b, { sag })` · `conduit(F, pts)` · `chain(F, a, b)` · `box(F, { x, y, w, h, label, on })` · `door(F, { x, y, w, h, on })` · `lamp(F, x, y, r, color, on)`
- 灯管：`text(F, text, { x, y, size, color, on, font?, tracking? })`（`on` 可逐字：函数 `(i, ch) => 亮度`）；`tube(F, strokes, { color, width, on, round?, caps?, supports? })`（`strokes` 每段一根管，`{ pts, closed, black }`，`black` 为涂黑连接段）
- 形状点列：`arcPts` · `starPts` · `wavePts` · `rectPts`
- `finish(F, { t, wash, glow, reflect, squash, ripple, drips })`：合成与后期，每帧最后调用。

```js
const F = wk.neon.begin(ctx, s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
wk.neon.wall(F); wk.neon.ground(F);
wk.neon.plate(F, { x: 0.2 * s.W, y: 0.1 * s.H, w: 0.6 * s.W, h: 0.28 * s.H });
wk.neon.text(F, '营业中', { x: 0.5 * s.W, y: 0.24 * s.H, size: 0.2 * s.H, color: wk.neon.palette.pink, on: (i) => wk.neon.ignite(gt, 1 + i * 0.3) });
wk.neon.finish(F, { t: gt });
```

## 性能要点

- 光晕全部在缩小的离屏层上模糊（1/2、1/4、1/8），不要在全尺寸画布上用大半径 `blur`。
- 倒影按 3 像素一行错位，地面不在画面里（推近时）自动跳过。
- 推近到 4 倍以上时砖墙会略糊，正好像浅景深；特写尽量让主体落在金属底板上。
