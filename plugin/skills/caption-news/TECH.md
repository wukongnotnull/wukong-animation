# 字幕新闻 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 字幕块、大数字 | Canvas 2D 文字 + 矩形裁切 | 顶出、升起、换高亮底都是进度的纯函数，可任意跳帧 |
| 取景推拉 | `svg-gsap` 的 `view` / `blend` / `track` | 一条关键帧轨管全片取景，跨镜头连续 |
| 扁平插画 | 矢量形每帧重画 | 推到 2.5 倍以上仍然锐利；只有夜空用 `wk.c2d.cached` 缓存 |

不需要 WebGL 或第三方库（`svg-gsap` 不引入 gsap）。1080p 一帧约 5–12 ms。

## 积木 API（`scripts/caption.js` → `wk.caption`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.caption.palette`
见 STYLE.md「2. 色彩」。

### `layout(s)` → `{ x, bottom, size, align, margin, top }`
当前画幅下字幕块的缺省位置、字号、对齐，以及角标的边距。

### `block(ctx, s, lines, { k, out, theme, x, y, bottom, size, align })` → `{ x, y, w, h }`
字幕块。`lines` 每行一个字符串，关键词写在两个 `*` 之间；`k` 进场 0..1（逐行顶出，后半程关键词换底），`out` 退场 0..1；`theme` 取 `light`（白底黑字，缺省）、`dark`（墨底白字）、`brand`（红底白字）。

### `number(ctx, s, { value, from, step, k, out, x, y, size, unit, color, format })` → 数字宽度
大数字，`y` 为基线。缺省从 `from` 数到 `value`；给了 `step` 就直接显示该数（由外部按同步点推进）。

### `badge(ctx, s, { name, k })` · `sample(ctx, s, { k, text })` · `logo(ctx, cx, cy, r, color)`
栏目角标、「示意」角标、几何台标。

### `progress(ctx, s, p, { n, h })` · `scrim(ctx, s, { top, alpha, full })` · `wipe(ctx, s, k, { color })`
进度条、压暗、色块擦换。

### `stage(ctx, s, view, draw)`
在取景 `{ cx, cy, zoom }` 里执行 `draw`。

### `sky(ctx, s, { horizon, moon, stars, t, seed })` · `cloud(ctx, x, y, w, color)` · `skyline(ctx, { x0, x1, y, w, h, colors, seed, lit, shops, windows, u, t })`
夜空（缓存）、云、一排楼房（`seed` 决定宽高与亮窗；给 `t` 时每栋楼有一扇窗会开灯关灯）。

### `lamp(ctx, x, y, h, { u, dir, arm, glow })` · `tree(ctx, x, y, h)` · `glow(ctx, x, y, r, color, alpha, sy)` · `person(ctx, { x, y, h, coat, dir, walk, bag, phone, alpha })`
路灯、行道树、光晕、扁平小人（`walk` 为步行相位，0 为站立）。

```js
// 一句字幕：0.6 秒起逐行顶出，3.0 秒起退场
wk.caption.block(ctx, s, ['从今晚起', '*夜间公交*开进小城'], { k: wk.seg(t, 0.6, 1.6), out: wk.seg(t, 3.0, 3.35) });
// 大数字：由同步点推进到 3
wk.caption.number(ctx, s, { value: 3, step: n, k, x: wk.caption.layout(s).x, y: 0.6 * s.H, size: 400 * s.u, unit: '条夜间线路' });
```

## 性能要点

- 楼房的宽高与亮窗只算一次（按参数记在内存里），每帧只是画矩形。
- 取景移动越快帧差越大：夜景反差高，换焦点 ≥ 2 秒，或先压暗再移。
- 字幕块一次进场约 1 秒（两行），不要让两句的进退场重叠。
