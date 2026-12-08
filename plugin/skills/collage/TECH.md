# 拼贴 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 纸材 | 每种材质一张缓存纹理：`wk.c2d.paper` 打底，再画报纸假字、方格线、网点、星点 | 只画一次；同一材质换尺寸、换种子就是另一张纸 |
| 剪边 / 撕边 | 纸片轮廓按边生成：剪边是四个略歪的角；撕边沿边每 6px 一个点，平滑噪声 + 细抖动往里缩，外圈留一条白纤维边 | 一眼分得清「剪」和「撕」，纯函数、按种子固定 |
| 纸片 | 白纤维边 + 材质 + 内容（字、手写）一起缓存成一张图，每帧只做变换和投影 | 一页几十张纸片也很快 |
| 网点剪影 | 物件先在离屏层画成灰度，读出像素，用 `wk.post.halftone` 按灰度转成黑白网点；把物件朝 12 个方向平移叠起来再涂白，得到剪刀剪出的白边 | 不用照片，任何代码画的物件都能变成「剪下来的报纸照片」 |
| 撕开一角 | 毛边撕线把纸片分成两半：留下的一半裁剪绘制并补白纤维；翻起的一半以撕线为轴压扁翻过来，过 90° 后画纸背 | 下面一层自然露出来 |
| 一拍二 | 时间量化到每秒 15 张（`C.onTwos`），每张纸片每张画面各自轻抖 | 定格动画的顿挫感 |

960×540 小样一帧约 15–30 ms；第一次用到某张纸片时生成缓存（网点剪影约 50–150 ms）。

## 积木 API（`scripts/collage.js` → `wk.collage`）

坐标是设计像素（示范片在 1920×1080 的设计坐标里画，由取景统一缩放；竖版按画高放大、以 `fx` 为中心裁切，规则见 STYLE.md「4. 构图 · 画幅重排规则」）。`C.res` 为纸片纹理的缓存倍数，`C.base` 为桌面与整页底的缓存倍数。

### `palette` · `onTwos(t, fps)` · `stick(t, t0, dur)` · `slap(k)` · `boil(id, t, amp)`
色板见 STYLE.md「2. 色彩」；一拍二量化；贴上进度；「啪」的变换（落下、放大、投影远近、回弹）；逐帧轻抖。

### `material(kind, w, h, { seed, color, dot, step, density })`
材质：`kraft` 牛皮纸、`news` 报纸、`grid` 方格纸、`card` 彩色卡纸、`dots` 网点纸、`stars` 星空报纸、`back` 纸背。

### `outline(w, h, edges, seed, shape)` · `pieceImage(o)` · `piece(ctx, o)`
纸片轮廓（`edges` 如 `'cctc'`：上右下左，`c` 剪、`t` 撕；`shape: 'circle'` 剪成圆）；纸片图像（缓存）；画一张纸片：`{ id, x, y, w, h, rot, material, color, edges, k, t, draw, shadow, boil }`，`draw(g, w, h)` 在纸面上画内容。

### `peel(ctx, o, k, part)`
撕开一角：`o.a`、`o.b` 为撕线两端（纸片局部坐标），`k` 0..1 翻起的程度，`part` 为 `'base'` / `'flap'` / 缺省两者。

### `cutoutImage(kind, w, h, { step, margin })` · `cutout(ctx, { id, kind, x, y, w, h, rot, k, t })`
黑白网点剪影：`bicycle` 自行车、`sun` 太阳、`mountains` 山、`moon` 月亮（`objects` 列出全部）。

### `tape(ctx, { id, x, y, w, h, rot, k, color })` · `staple(ctx, { x, y, rot, k, w })`
胶带（半透明、锯齿撕口）；订书钉。

### `hand(ctx, text, { x, y, size, color, rot, k, align })` · `letters(ctx, text, { id, x, y, size, k, t, styles })`
手写字（龙藏体，按 `k` 逐字写出）；贴纸字母（每字一块不同的纸，`k(i)` 为第 `i` 个字的贴上进度）。

### `scribble(ctx, { pts, k, color, width })` · `doodle(kind, x, y, s, seed)` · `arrow(a, b, c, head)`
马克笔涂鸦（按 `k` 一笔画出）；常用涂鸦点列（`underline`、`zigzag`、`loop`、`heart`、`star`、`spiral`）；弯箭头（返回箭身与箭头两段）。

### `table(ctx)` · `page(ctx, { x, y, w, h })` · `view(ctx, s, v, draw)` · `polyPath(g, pts)` · `starPath(...)`
深色桌面；一页牛皮纸底；取景；路径工具。

```js
const C = wk.collage, K = C.palette, T = C.onTwos(s.gt);
C.res = (s.W / 1920) * 2; C.base = s.W / 1920;
C.table(ctx); C.page(ctx, { x: 60, y: 40, w: 1800, h: 1000 });
C.piece(ctx, { id: 'title', x: 440, y: 270, w: 560, h: 280, rot: -0.05, material: 'card', color: K.yellow, edges: 'tttt', k: C.stick(T, 0.55), t: T });
C.letters(ctx, '周末', { id: 'lt', x: 255, y: 300, size: 180, t: T, k: (i) => C.stick(T, 0.85 + i * 0.3) });
C.cutout(ctx, { id: 'bike', kind: 'bicycle', x: 1000, y: 735, w: 420, h: 260, k: C.stick(T, 6.45), t: T });
C.peel(ctx, { id: 'sky', x: 1060, y: 420, w: 900, h: 540, material: 'card', color: K.blue, edges: 'cctc', a: [60, -300], b: [480, 120] }, wk.seg(T, 8.1, 9.5));
C.tape(ctx, { id: 'tp', x: 700, y: 150, w: 170, h: 46, rot: 0.55, k: C.stick(T, 2.4, 0.27) });
C.scribble(ctx, { pts: C.doodle('underline', 225, 428, 430), k: wk.seg(T, 12.95, 13.3), color: K.red });
```

## 性能要点

- 纸片图像缓存的键是 `id + 材质 + 颜色 + 边 + 尺寸`；同一张纸不要每帧换尺寸（缩放用变换，不改 `w/h`）。
- 网点剪影的缓存最慢（读像素 + 上万个点），每种物件每种尺寸只生成一次。
- 投影用 `shadowBlur`，一张纸片一次；撕开一角时留下与翻起的两半各一次。
