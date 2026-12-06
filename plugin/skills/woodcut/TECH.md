# 木刻版画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 黑块里挖白 | 离屏层上先填黑，再用 `destination-out` 填刀痕多边形 | 和刻版的顺序一样：后画的黑块能盖住先刻的刀痕，层次自然 |
| 刀痕 | 四个点的楔形（直刀）或沿折线的楔形带（弯刀），一批合成一条路径一次填充 | 上千刀一帧只填几次；每一刀可以按进度伸长 |
| 明暗 | 刀痕宽度随位置变的函数 | 不用灰，深浅只靠宽窄 |
| 印痕 | 缓存一张两倍分辨率的木纹与空点图，印之前从墨层里挖掉 | 只画一次；跟着取景放大，推近不糊 |
| 拓印与换版 | 一串沿蛇形轨迹排开的圆作裁剪路径 | 纯函数，边缘是马连蹭出来的圆弧 |
| 换景别 | 墨层里做取景变换，矢量重画 | 特写时刀痕边缘仍然锐利 |

不需要 WebGL 或第三方库，只用 `canvas2d` 工具包。1080p 一帧约 20–40 ms（换版时画两遍）。

## 积木 API（`scripts/woodcut.js` → `wk.woodcut`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.woodcut.palette`
`{ paper, ink, red }`，见 STYLE.md「2. 色彩」。

### `paper(ctx, s)`
米白纸（缓存）。每帧第一句。

### `view(s, { cx, cy, zoom })` · `blendView(a, b, k)`
取景变换（传给 `print` 的 `view`）；两个取景之间插值。

### `print(ctx, s, { view, color, rub, wear, seed }, draw)`
印一版墨。`draw(g)` 里用下面的函数画黑块与刀痕；`color` 缺省为墨色，套红时传 `palette.red`；`rub` 0..1 为拓印进度；`wear` 0..1 为印痕强度。

### `lay(ctx, s, q, draw)`
换版：先把旧画面画好，再调用它；`draw()` 里画新的一帧（纸 + 各版墨），只落在马连蹭过的地方。

```js
const K = wk.woodcut;
K.paper(ctx, s);
K.print(ctx, s, { view: K.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 }), rub: wk.seg(t, 0.3, 1.6) }, (g) => {
  K.block(g, mountain);                                         // 山：整片黑
  K.knife(g, mountain, (k) => k.all(slopeCuts, wk.seg(t, 2, 3.4))); // 山坡上的排刀，一刀刀出现
  K.figure(g, [body, head, ...legs], 6 * s.u);                  // 牛：挖白边、留黑
  K.knife(g, null, (k) => k.curve(rib, 6 * s.u, p));            // 一道肋
});
```

### 黑与白：`block(g, pts)` · `clear(g, pts)` · `figure(g, polys, halo)` · `limb(pts, w0, w1)`
黑块、留白、形体（白边宽 `halo`，0 为不挖）；`limb` 把折线加粗成多边形并返回点列。

### 下刀：`knife(g, clip, fn)` · `ink(g, clip, fn)`
`fn(k)` 里调用 `k.cut(x0, y0, x1, y1, w, progress)`（一刀直的）、`k.curve(pts, w, progress)`（一道弯的）、`k.all(cuts, p)`（一组排刀按进度出现）。`knife` 挖白，`ink` 印黑；`clip` 为多边形时刀痕不出界。

### 排刀：`rows({ x, y, w, h, angle, spacing, len, gap, width, dir, inside, jitter, reverse, seed })`
矩形范围里成行的刀痕，返回 `[x0, y0, x1, y1, w][]`。`width` 可以是 `(x, y) => 宽度` 的函数；`dir` 给每一刀自己的方向；`reverse` 把刻的先后倒过来。结果与时间无关，放在只算一次的地方（按画面尺寸缓存）。

### 沿线排刀：`along(line, { spacing, len, width, angle, offset, seed })`
沿一条折线向一侧刻下去；`width` 与 `angle` 可以是 `(x, y, slope) => 值` 的函数（`slope` 为该段线的倾角）。

### `frame(g, x, y, w, h, t)` · `disc(cx, cy, R)` · `title(g, text, { x, y, size, progress, u })`
版框、刻出来的圆（返回点列）、阴刻的字牌（`(x, y)` 为左上角）。

## 性能要点

- 刀痕列表（`rows` / `along` 的结果）只依赖画面尺寸与种子，按尺寸缓存，不要每帧重算。
- 一次 `knife` 里的所有刀合成一条路径，尽量少开几次 `knife`。
- `print` 每次新建一张全幅离屏层；一帧里墨版加朱红版两次即可，换版时四次。
