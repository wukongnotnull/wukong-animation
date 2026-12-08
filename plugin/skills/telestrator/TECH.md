# 体育战术板 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 透视球场、看台、球员 | Canvas 2D + 自写的针孔投影（`cam.p`） | 标注、球员、白线都在同一个球场坐标系（米）里，机位推拉时一起变，可任意跳帧 |
| 手绘标注 | 控制点 → `wk.c2d.smoothPath` 平滑 → 种子决定的手抖 → 四层描边发光 | 线是长度比例 `k` 的纯函数，画出与「吃掉」都只是取一段 |
| 机位与球员走位 | `svg-gsap` 的 `wk.vg.track` 关键帧插值 | 走位与机位写成数据表，跨镜头按全片时间连续 |
| 讲解条文字升起 | `svg-gsap` 的 `wk.vg.line` / `measure` / `font` | 排版进场现成可用 |
| 暗角与顶边压暗 | `wk.c2d.cached` 缓存 | 不随时间变化，只画一次 |

不需要 WebGL 或第三方库。每帧开销主要在看台的约 3700 个座位矩形上。

## 坐标

球场用「米」：X 沿长边（-52.5 … 52.5，进攻方向为 +X），Y 沿宽边（0 是近端边线，68 是远端边线）。所有标注的位置、半径都写球场坐标；屏幕上的线宽与字号已乘 `s.u`。

## 积木 API（`scripts/telestrator.js` → `wk.telestrator`）

进度参数 `k`、`alpha` 都是 0..1。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `palette` · `FIELD` · `safe(s)`
色板见 STYLE.md「2. 色彩」；`FIELD` 是半场长、场宽与球门两柱的 Y；`safe(s)` → `{ x, y }` 版面边距。

### `cam(s, { x, y, zoom, axis, sy })` → `cam` · `blend(a, b, k)`
机位看向球场上的 `(x, y)`，`zoom` 推近；横屏缺省 `axis: 'side'`（边线高位），竖屏缺省 `'end'`（本方半场后方高位）。返回的 `cam.p(X, Y, h)` 把球场点投到屏幕，`cam.scale(X, Y)` 是该处每米多少像素，`cam.squash(X, Y)` 是地面圆被压扁的比例。`blend` 在两组机位参数之间插值（`zoom` 按比例）。

### `pitch(ctx, s, cam, { t, net })`
每帧第一句：外围草地、草皮条纹、白线、两端球门、远端与右端看台和广告板。`t` 让零星观众起伏（定格时传比赛时间就会一起停住）；`net: { bulge, y, h }` 让 +X 端球网在 `(y, h)` 处鼓起。

### `player(ctx, s, cam, p)` · `ball(ctx, s, cam, b)` · `cast(ctx, s, cam, players, ball)`
`p`：`{ x, y, team: 'home'|'away'|'keeper', no, phase, speed, face, tilt, size, alpha }`，`speed` 0..1 为摆动幅度，`face` 1 朝右，`tilt` 为扑救倾倒，`size` 是示意放大倍数（缺省 2.1）。`b`：`{ x, y, h, spin }`。`cast` 按远近排序后一起画。

### `run(ctx, s, cam, pts, o)` · `pass(ctx, s, cam, pts, o)`
跑位实线（笔黄）与传球虚线（笔青），带箭头。`o`：`{ k, from, color, width, seed, alpha, head, wobble }`；`k` 画到哪，`from` 从哪开始（按线播放时把跑过的部分收掉）。

### `along(pts, k)` → `{ x, y, dx, dy }`
与 `run` / `pass` 同一条曲线（不带手抖）上长度比例 `k` 处的位置与朝向，用来让球员和球沿线走。

### `ring(ctx, s, cam, { x, y, r, k, color, width, seed, alpha })`
手绘圈，`r` 为半径（米）。

### `spot(ctx, s, cam, { x, y, r, k, t, color })`
聚光圆环：光盘、六段随 `t` 转动的弧、往上一道淡光柱。画在球员之前。

### `zone(ctx, s, cam, poly, { k, color, alpha, step })`
区域高亮：半透明多边形、随 `k` 扫出的斜向排线（间距 `step` 米）、外沿亮边。画在球员之前。

### `measure(ctx, s, cam, a, b, { k, text, alpha, color })`
距离标注：白色标尺两端短横，中间距离牌；`text` 缺省按两点距离写「N 米」。

### `label(ctx, s, cam, { x, y, text, k, color, size, alpha })`
人名小牌，指向球员头顶。

### `freeze(ctx, s, k)` · `finish(ctx, s)`
定格压暗与取景角线（画在球员之后、标注之前）；`finish` 画缓存的暗角与顶边压暗（标注之后、包装层之前）。

### `scorebug(ctx, s, o)` · `tag(ctx, s, o)` · `caption(ctx, s, o)` · `logo(ctx, x, y, size)`
比分牌：`{ k, home: { name, score, prev }, away: { … }, clock, flash }`，`flash` 0..1 时得分一方数字从 `prev` 翻到 `score`。角标：`{ k, text, mode: 'freeze'|'play' }`。讲解条：`{ k, out, no, text }`。`logo` 是几何台标。

```js
// 一帧：球场 → 脚下标注 → 球员 → 压暗 → 线与圈 → 暗角 → 包装层
const T = wk.telestrator, cam = T.cam(s, { x: 24, y: 38, zoom: 1.5 });
T.pitch(ctx, s, cam, { t: g });
T.spot(ctx, s, cam, { x: 13, y: 32, k: 1, t: s.gt });
T.cast(ctx, s, cam, players, ball);
T.freeze(ctx, s, 1);
T.ring(ctx, s, cam, { x: 13, y: 32, r: 2.6, k: wk.seg(t, 0.4, 1.1) });
T.pass(ctx, s, cam, [[14, 32.6], [25, 40.5], [36, 47]], { k: wk.seg(t, 1.2, 1.9) });
T.finish(ctx, s);
T.scorebug(ctx, s, { home: { name: '蓝队', score: 1 }, away: { name: '橙队', score: 1 }, clock: '67:13' });
T.tag(ctx, s, { mode: 'freeze' });
T.caption(ctx, s, { k: wk.seg(t, 0.2, 0.8), no: '1', text: '圈出持球人' });
```

## 性能要点

- 球员走位、球、机位、讲解条都写进片内 `shots/common.js`，按全片时间 `s.gt` 算；比赛时间 `g` 在定格时停住，球员位置只由 `g` 决定，所以定格是真停、跳帧也一致。
- 手绘线的平滑与手抖按「控制点 + 种子」记在内存里（上限 300 条），每帧只做取段与投影。
- 看台座位的颜色表只生成一次（种子 907）；屏幕外的座位直接跳过。机位推得很近时看台基本出画，开销随之下降。
- 发光笔画是同一条路径描四遍；同屏不要超过约 8 条线，否则定格画面会糊成一片光。
