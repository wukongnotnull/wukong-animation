# 平板速写讲解 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 细而匀、带轻微压感的数字笔迹 | 控制点 Catmull-Rom 平滑后按弧长重采样（`c2d.smoothPath`），沿路径算每点的半宽（起笔、收笔两段 smoothstep，加 7% 的低频起伏），拼成一个多边形填充，两端补圆头 | 数位板笔迹没有颗粒，但起收笔有粗细变化；多边形一次填充比逐段描线快，也没有接缝 |
| 发亮 | 全部笔迹先画在一张离屏层上，层整体模糊后用 `lighter` 叠一次，再叠清晰的一层 | 一帧只做一次模糊；光晕半径按屏幕算，放大缩小都一样 |
| 按书写顺序、匀速 | `script()` 按顺序排笔画，每笔时长 = 长度 ÷ 速度，速度按书写时的取景倍数折算 | 改一处内容，后面的时间自动顺延；不用手算每笔的起止 |
| 笔尖光标 | 从排好的笔画里找当前时刻在写的那一笔取笔尖；两笔之间在上一笔末尾与下一笔起点之间插值 | 纯 `t` 的函数，能任意跳帧 |
| 无限画布与平移 | 取景变换 `{ cx, cy, zoom }`，关键帧之间按对数插值倍数 | 所有内容是矢量，放大不失真；定位点在屏幕上大小不变，平移时看得出画布在动 |
| 手写字 | 龙藏体逐字裁切露出 | 与 sketchnote、chalkboard 同一做法，字体在 `KNOWN_FONTS` 里 |

只用 `canvas2d` 工具包（离屏层、路径平滑、缓存）。不需要 WebGL 或第三方库；干性画材的 `drymedia` 不适用（数字笔迹不要纸齿）。

## 积木 API（`scripts/tablet.js` → `wk.tablet`）

长度参数都是已乘 `s.u` 的像素，坐标是画布（世界）坐标；`script` 里的 `width`、`head`、`spacing` 是**屏幕上的** 1080p 像素，会按 `zoom` 折算。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

```js
const T = wk.tablet, P = T.palette, u = s.u;
// 只依赖画幅的笔画表，建一次缓存起来
const sc = T.script({ u, zoom: 1.75, start: 0.1 });
sc.circle(cx, cy, R, R, { color: P.cyan })
  .stroke([[x0, y0], [x1, y1]], { color: P.pink, width: 4 })
  .text('θ ≈ 23.5°', { x, y, size: 38 * u / 1.75, color: P.pink });
// 每帧
const v = T.camera(t, [[0, V.B], [3.6, V.B], [4.4, V.C]]);
T.canvas(ctx, s, v);
const info = T.render(ctx, s, v, [{ items: before, t: Infinity }, { items: sc.items, t }]);
T.hud(ctx, s, v, info);
```

### `palette` · `inks`
`{ canvas, grid, ui, uiLine, dim, white, yellow, cyan, pink, green }`，见 STYLE.md「2. 色彩」；`inks` 是工具条上的笔色顺序。

### 取景：`view(ctx, s, v)` · `blendView(a, b, k)` · `camera(t, keys)` · `toScreen(s, v, p)`
`v` 是 `{ cx, cy, zoom }`。`camera` 的 `keys` 为 `[[t, v], …]`，相邻两帧之间 `sineInOut`。

### 画布：`canvas(ctx, s, v, { step, grid })`
`step` 是定位点间距（画布坐标，1080p 像素，缺省 64），拉远到点距小于 34px 时自动隔一个画一个。

### 书写脚本：`script({ u, zoom, start, speed, gap, width, perChar, seed })`
返回链式对象，`.items` 是排好的笔画（每项带 `t0`、`t1`），`.t` 是下一笔的时间：

- `stroke(pts, { color, width, curve, alpha, dur, speed, gap, wobble, taper })` —— 一笔；`curve: true` 表示点列本身是曲线（只平滑、不加起伏）；`speed` 是相对缺省速度的倍数。
- `text(str, { x, y, size, color, align, track, dur, gap })` —— 手写字，`y` 为基线；时长按非空格字数 × `perChar`。
- `circle(x, y, rx, ry, { turns, start, tilt, … })` —— 圈画，缺省 1.12 圈、比直线快 1.5 倍。
- `arrow(pts, { head, … })` —— 线加一笔折出的箭头，最后一点是箭尖。
- `dashes(a, b, n, {...})` —— n 段短线的虚线。
- `hatch(cx, cy, r, toward, { spacing, angle, alpha, … })` —— 圆里背光半边的折线排线，`toward` 是光来的方向（弧度）。
- `marker(pts, { color, width, alpha })` —— 半透明平头宽笔，画在线稿下面。
- `at(t)` · `wait(dt)` —— 调整下一笔的时间。

### 绘制：`render(ctx, s, v, parts, { glow })`
`parts` 是 `[{ items, t }]`，写完的组给 `t: Infinity`。返回光标 `{ tip, color, down, alpha }`（屏幕坐标），光标跟着最后一组走。

### 界面：`hud(ctx, s, v, info, { toolbar, zoomLabel, color })` · `cursor(ctx, s, info)`
工具条（横版在左边竖排，竖版在底部横排）、右上角缩放比例、笔尖光标。每帧最后一句。

### 工具：`measure(ctx, str, size, track)` · `arc(cx, cy, rx, ry, a0, a1, rot, n)`
`arc` 返回椭圆弧的点列（可旋转），用来画角度弧、赤道、自转箭头。

## 性能要点

- 笔画表（平滑后的路径）只依赖画幅，在 `common.js` 里按 `W×H` 缓存，不要每帧重建。
- 每帧新建一张离屏层画笔迹（复用同一块画布在 Chromium 下偶发残影，见 canvas2d 的说明），模糊只做一次；1080p 一帧约 15–30 ms。
- 文字宽度在第一次绘制时量好缓存在笔画对象上（字体由管线先加载完）。
