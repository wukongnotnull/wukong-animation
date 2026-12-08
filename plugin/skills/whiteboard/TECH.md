# 白板讲解 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 白板笔圆头粗线 | 折线细分加极轻起伏，转角处补点保持尖角，Catmull-Rom 平滑后按弧长截断；`lineCap: round` 等宽描线 | 白板笔头是圆的、压力变化很小，等宽圆头线最像；转角补点避免柱子、方框被圆成胶囊 |
| 墨色与断墨 | 描完线后用 `destination-out` 在线中间挖淡一道（笔墨中间略浅），断墨的笔画在后半段顺着走向挖掉三道细纹 | 一层离屏画完再 multiply 叠到板面，板面的反光和浅痕会微微透出来 |
| 板擦 | 擦除路径按进度在同一离屏层上 `destination-out`（不透明度 0.92），只擦它之前写的；之后写的照常画 | 留下 8% 的浅痕，就是"擦过没擦净"的样子；纯 `t` 的函数 |
| 白板、边框、笔槽 | 板面纹理（反光、浅痕）用 `c2d.cached` 缓存；边框与笔槽每帧按取景画矢量 | 推近时边框不发虚；静止的纹理只画一次 |
| 白板笔跟着笔画 | 从排好的笔画里找当前在写的那一笔取笔尖；两笔之间抬笔移过去；一组写完后笔往右下方移走 | 只画笔，不画手；笔大小按取景倍数的平方根放大 |
| 手写字 | 龙藏体逐字裁切露出，描边加粗 | 字体在 `KNOWN_FONTS` 里；描边让细笔画的字体有白板笔的粗细 |

只用 `canvas2d` 工具包（离屏层、路径平滑、缓存）。不需要 WebGL 或第三方库。

## 积木 API（`scripts/whiteboard.js` → `wk.whiteboard`）

长度参数都是已乘 `s.u` 的像素，坐标是画布（世界）坐标；`script` 里的 `width`、`head`、`spacing` 是**屏幕上的** 1080p 像素，会按 `zoom` 折算。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

```js
const B = wk.whiteboard, P = B.palette, u = s.u;
// 只依赖画幅的笔画表，建一次缓存起来
const sc = B.script({ u, zoom: 1.5, start: 0.15 });
sc.text('每年 +10', { x, y, size: 54 * u })
  .wait(0.45).erase([x - 15 * u, y - 55 * u, 300 * u, 76 * u])
  .text('每年 ×1.1', { x, y, size: 54 * u, color: P.red });
// 每帧
const v = B.camera(t, [[0, V.M], [4.7, V.M], [5.4, V.N]]);
B.room(ctx, s, v, { board: [x0, y0, w, h], using: 'red' });
const info = B.render(ctx, s, v, [{ items: before, t: Infinity }, { items: sc.items, t }]);
B.pen(ctx, s, v, info);
```

### `palette` · `inks` · `inkName(color)`
`{ board, wall, frame, frameDark, ghost, black, blue, red, green, note, magnet }`，见 STYLE.md「2. 色彩」；`inks` 是笔槽里的笔色顺序；`inkName` 把颜色换回笔名（给 `room` 的 `using`）。

### 取景：`view(ctx, s, v)` · `blendView(a, b, k)` · `camera(t, keys)` · `toScreen(s, v, p)`
`v` 是 `{ cx, cy, zoom }`；`camera` 的 `keys` 为 `[[t, v], …]`，相邻两帧之间 `sineInOut`。

### 白板：`room(ctx, s, v, { board, seed, using, erasing })`
墙、板在墙上的投影、铝边框与护角、板面纹理、笔槽与槽里的笔和板擦。`board` 为板面 `[x, y, w, h]`；`using` 的那支笔、`erasing` 时的板擦不在槽里。每帧第一句。

### 书写脚本：`script({ u, zoom, start, speed, gap, width, perChar, seed })`
返回链式对象，`.items` 是排好的笔画（每项带 `t0`、`t1`），`.t` 是下一笔的时间：

- `stroke(pts, { color, width, curve, dur, speed, gap, wobble, dry })` —— 一笔；`dry` 0..1 是断墨程度，缺省按种子随机（约三成笔画断墨）。
- `text(str, { x, y, size, color, align, track, bold, dur, gap })` —— 手写字，`y` 为基线。
- `circle(x, y, rx, ry, { turns, start, tilt, … })` —— 手画圆。
- `arrow(pts, { head, … })` —— 线加一笔折出的箭头。
- `box(x, y, w, h, { over, … })` —— 四边各一笔、转角出头的方框。
- `bar(x, base, w, h, { fill, spacing, … })` —— 柱子：三边一笔，里面 45° 来回涂。
- `dashes(a, b, n, {...})` —— n 段短线的虚线。
- `erase([x, y, w, h], { passes, dur, gap })` —— 板擦横着来回擦。
- `note({ x, y, w, h, text, size, color, rot })` —— 磁贴便签，`text` 用 `\n` 分行。
- `at(t)` · `wait(dt)` —— 调整下一笔的时间。

### 绘制：`render(ctx, s, v, parts)` · `pen(ctx, s, v, info)`
`parts` 是 `[{ items, t }]`，写完的组给 `t: Infinity`。`render` 返回 `{ tip, color, down, alpha, eraser, eraserAlpha }`（画布坐标），交给 `pen` 画白板笔与板擦；`pen` 是每帧最后一句。

### 工具：`measure(ctx, str, size, track)`

## 性能要点

- 笔画表（平滑后的路径）只依赖画幅，在 `common.js` 里按 `W×H` 缓存，不要每帧重建。
- 每帧新建一张离屏层画笔迹（复用同一块画布在 Chromium 下偶发残影，见 canvas2d 的说明）；板面纹理缓存，1080p 一帧约 10–25 ms。
- 文字宽度在第一次绘制时量好缓存在笔画对象上（字体由管线先加载完）。
