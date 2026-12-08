# 视觉调查 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 航拍示意画面的静止部分（地面、道路、楼、树、停着的车） | `wk.vinv.still` → `wk.c2d.cached`，按 2.2 × `s.u` 分辨率缓存整幅素材 | 楼顶细节、投影、颗粒只画一次；推近到约 2.5 倍仍清楚，之后每帧一次 `drawImage` |
| 会动的部分（车流、行人、风筝、天台上的人） | Canvas 2D 每帧重画，位置是素材时间 `ft` 的纯函数 | 拖动时间轴就是改 `ft`，任意跳帧都对 |
| 推拉、旋转、分屏 | `cam`：素材坐标 → 屏幕坐标的仿射变换，每个视窗一个 | 分屏时两半各一个 cam；对应点连线用两个 cam 各自 `map` 同一个素材点 |
| 分析标注 | 屏幕坐标上的细线、文字（`cam.map` 换算） | 推近时线宽、字号不变，像软件界面叠在素材上 |
| 放大镜 | 同一套素材绘制函数，换一个更大倍率的 cam 画进裁切框 | 不另做素材；放大框里自动带上会动的东西 |
| 时间轴缩略图、素材卡片 | `wk.vinv.thumb` 缓存的小图 | 几十张缩略图只在首帧画一次 |

只用 `canvas2d` 工具包，不需要 WebGL 或第三方库。

## 坐标

- **素材单位**：素材画面固定为 `FW × FH = 1600 × 900`，示范片约定 1 单位 ≈ 0.25 米（比例尺按 `hud` 的 `unit` 换算）。楼、路、树、风筝都写素材单位。
- **屏幕像素**：版面、标注、文字；长度参数都乘 `s.u`。素材上的点用 `cam.map([x, y])` 换到屏幕再标注。
- **素材时间 `ft`**：秒，从素材的起点（示范片 14:02:00）算起；时间码用 `I.tc(ft)` 格式化。

## 积木 API（`scripts/vinv.js` → `wk.vinv`）

进度参数 `k` 都是 0..1。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### 版面与机位
- `palette` · `FW` · `FH` · `fonts`
- `layout(s)` → `{ bar, view, side, tl, portrait }`：顶栏、素材视窗、侧栏、时间轴的屏幕矩形；竖屏时侧栏移到视窗下方。
- `split(rect, k, gap)` → `[左, 右]`：分隔条从右边滑到正中；rect 竖长时改为上下分。
- `cam(rect, { cx, cy, zoom, rot })` → `{ map(p), apply(ctx), scale, zoom, rot, rect }`：zoom 1 时素材铺满 rect。
- `blend(a, b, k)` · `path(moves, t)`：机位插值与机位序列 `[[到达, 起步, 机位], …]`（`sineInOut`）。
- `clip(ctx, r, fn)` · `shoot(ctx, cam, draw)`：裁切；在 cam 里画素材（`draw(ctx, cam)` 在素材坐标里）。

### 素材画面（素材单位）
- `still(key, s, draw)` → `{ canvas, draw(ctx) }`：缓存静止层。
- `thumb(key, w, h, draw)`：缓存小缩略图。
- `ground(g, { color, seed })` · `lot(g, pts, { color, grain, seed, edge })`：地面与地块。
- `road(g, a, b, { w, lanes, center, seed })` · `zebra(g, x, y, w, len, ang)` · `junction(g, x, y, w, h)`：直路、斑马线、路口铺面。
- `building(g, pts, { h, roof, seed, items })` → 楼顶多边形：朝右下的投影、朝南朝东的墙与楼层线、女儿墙、楼顶设备（`tank` `stair` `ac` `vent` `solar` `plants`，位置为楼顶包围盒比例；缺省按种子摆）。
- `tree(g, x, y, r, seed)` · `car(g, x, y, ang, color, len)` · `walker(g, x, y, color)`。
- `kite(g, x, y, { ang, size, ft, color, shadow })` · `kiteString(g, a, b, { len, sag })` · `figure(g, x, y, { ang, color, size })`：风筝（尾巴随 `ft` 摆）、只看得见一截的风筝线、俯视的人与线轴。

### 分析标注（屏幕坐标）
- `box(ctx, s, r, { k, color, width, corner, fill })`：角框从中心扩开，再补细边框。
- `chip(ctx, s, { x, y, num, text, color, k, size, side, align })` → 矩形：编号块 + 文字的深底标签，从左往右展开。
- `point` · `reticle` · `ellipse`：对应点小环、准星、虚线误差椭圆。
- `ray(ctx, s, a, b, { k, color, width, dash, ext, extK })`：标注线从 a 拉到 b，再以虚线延长 `ext` 像素。
- `angle(ctx, s, { x, y, r, dir, north, k, label, labelR })`：北向虚线、角度弧与读数（`north = cam.rot - π/2`）。
- `measure(ctx, s, a, b, { k, label, off })`：平行偏移的测距线，两端箭头。
- `cone(ctx, s, { x, y, dir, spread, len, k })`：渐隐的视线锥。
- `match(ctx, s, a, b, { k, n })`：跨分屏的对应点连线与编号。
- `loupe(ctx, s, { src, dst, k, label }, draw)`：放大镜——原处小框、两条引线、放大框；`draw(ctx, dst)` 在裁切后的放大框里画。
- `scan(ctx, s, r, k)`：载入时的扫描线。

### 工作台界面
- `desk(ctx, s, L)`（缓存）· `topbar(ctx, s, L, { app, crumbs, status })` · `sample(ctx, s, L)`：台面、顶栏、「示意」角标。
- `hud(ctx, s, cam, { k, label, tc, state, grid, meters, unit, north, scale })`：视窗四角刻度、素材名、时间码、北针（随 `cam.rot` 转）、比例尺（缺省按倍率自动取 5–200 米）、倍率、十字网格。
- `section` · `row` · `card` · `meter`：侧栏小节、标注列表行、素材卡片、读数条。
- `timeline(ctx, s, r, { span, head, k, tracks, base })` → `{ x(t), headX, headY }`：刻度尺、缩略图轨道、关键帧菱形、播放头与时间码。
- `cursor(ctx, s, { x, y, k, press })` · `finish(ctx, s)`：鼠标指针、轻暗角。
- 工具：`tc(sec, base)` · `bearing(a, b)` · `intersect(p1, d1, p2, d2)` · `text` · `measureText` · `shade`。

```js
const I = wk.vinv, L = I.layout(s);
const still = I.still('demo', s, (g) => { I.ground(g); I.building(g, [[600, 300], [800, 300], [800, 460], [600, 460]], { h: 50, seed: 3 }); });
I.desk(ctx, s, L);
I.topbar(ctx, s, L, { crumbs: ['案卷 01', '示范'] });
const cam = I.cam(L.view, I.path([[0, 0, { cx: 800, cy: 450, zoom: 1 }], [2, 0.5, { cx: 700, cy: 380, zoom: 2 }]], t));
I.shoot(ctx, cam, (g) => { still.draw(g); I.kite(g, 700, 300, { ft: t }); });
I.hud(ctx, s, cam, { label: 'A · 航拍', tc: I.tc(t) });
const p = cam.map([700, 300]);
I.box(ctx, s, { x: p[0] - 40 * s.u, y: p[1] - 40 * s.u, w: 80 * s.u, h: 80 * s.u }, { k: wk.seg(t, 2, 2.5) });
I.timeline(ctx, s, L.tl, { span: [0, 60], head: t, tracks: [{ name: '航拍', tag: 'A', from: 0, to: 60 }] });
I.finish(ctx, s);
```

## 性能要点

- 整幅素材缓存约 3520 × 1980（1080p），首帧较慢（楼顶颗粒逐个画），之后每帧是一次放大的 `drawImage` 加几十个会动的小物件。
- 放大镜与分屏会把素材多画一到两遍；放大框不要超过视窗面积的 1/6。
- 缩略图按「轨道 + 序号」缓存，时间轴上的缩略图不随 `ft` 变（它们代表素材各处，不是当前帧）。
- 帧差主要来自推拉和分屏：全景↔中景给 ≥ 1.4 秒，分屏展开 ≥ 0.6 秒；拖动时间轴时画面里只有车和风筝在动，帧差不大。
