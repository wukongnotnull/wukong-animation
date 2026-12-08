# 波普网点 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 规则大网点 | `film-post` 的 `wk.post.halftone`，外面包一层「由小变大」与「从一点铺开」 | 工具包已有规则网格与按深浅定点径；风格只加时间维度 |
| 平涂 + 网点 + 粗黑线 | `P.shape`：一条路径依次填色、裁剪画网点、描边 | 每个形都是同一套三步，保证轮廓永远压在网点上 |
| 爆炸框 / 气泡 / 拟声字 | 带种子的锯齿多边形、椭圆加尖尾、逐字描边的粗体字，统一用回弹曲线弹出 | 纯函数，可任意跳帧 |
| 转场「网点铺开」 | 用一格格圆点组成裁剪路径，新画面只画在点里 | 不需要离屏层；点越长越大直到连成一片，正是这个风格的语言 |
| 纸 | `wk.c2d.paper` 缓存 | 只画一次 |

不需要 WebGL 或第三方库。960×540 小样一帧约 20–40 ms（网点最多的格约一万个点）。

## 积木 API（`scripts/popart.js` → `wk.popart`）

长度参数都是已乘 `s.u` 的像素（示范片在 1920×1080 的设计坐标里画，统一由取景缩放）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `palette`
`{ paper, ink, red, yellow, blue }`，见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `panel(ctx, s, { gutter, line })`
每帧第一句铺纸；最后一句画漫画格（纸白格边 + 粗黑格框）。

### `view(ctx, s, { cx, cy, zoom }, draw)`
取景变换。

### `shape(ctx, path, { fill, dots, line, lineColor, rule }, bounds)`
一个形：`path(g)` 往路径里加子路径（不要 `beginPath`）；`dots` 同 `dots()` 的参数，`bounds = [x, y, w, h]` 为网点范围。

### `dots(ctx, { x, y, w, h, step, angle, color, density, grow, front })`
规则网点。`density` 为数或 `(x, y) => 0..1`；`grow` 0..1 让点由小变大；`front = { x, y, r, soft }` 让点从一点向外铺开。

### `shade(cx, cy, r, { dir, from, to, max })`
圆形体上的明暗函数（背光方向网点变大），给 `density`。

### `rays(ctx, { x, y, r, n, rot, colors, width })` · `lines(ctx, { x, y, r0, r1, n, width, k, angle, spread, seed, color })`
放射线背景（两色相间的楔形）；集中线（不给 `angle`）或平行速度线（给 `angle`），`k` 为伸出多少。

### `burst(ctx, { x, y, rx, ry, pop, rot, fill, inner, line, spikes, jag, seed })` · `burstPts(o)`
锯齿爆炸框（带黑投影，`inner` 再套一圈色框）。

### `bubble(ctx, { x, y, rx, ry, tail, pop, line, fill })`
对话气泡，`tail` 为尖尾指向的点。

### `word(ctx, text, { x, y, size, pop, fill, line, shadow, rot, tilt, rise, spacing, seed })`
拟声大字：逐字描粗黑边、压黑投影、交替倾斜、逐字弹出。

### `caption(ctx, text, { x, y, size, pop, fill, line, pad })`
黄底旁白框，从左向右展开；返回 `[w, h]`。

### `dotWipe(ctx, s, k, draw, { x, y, step, soft })` · `pop(k)` · `shake(t, t0, dur, amp)`
转场「网点铺开」（先画旧画面，再调用它，`draw()` 画新画面；`x, y` 为起点的画面比例）；回弹曲线；撞击后的衰减晃动 `[dx, dy]`。

```js
const P = wk.popart, K = P.palette;
P.paper(ctx, s);
P.rays(ctx, { x: 960 * s.u, y: 540 * s.u, r: 2400 * s.u, n: 22, rot: s.gt * 0.05, colors: [K.yellow, K.paper] });
P.shape(ctx, (g) => g.arc(cx, cy, R, 0, Math.PI * 2), { fill: K.red, dots: { color: K.ink, step: 20 * s.u, density: P.shade(cx, cy, R) }, line: 9 * s.u }, [cx - R, cy - R, 2 * R, 2 * R]);
P.burst(ctx, { x, y, rx: 360 * s.u, ry: 200 * s.u, pop: wk.seg(t, 0.5, 1.2), fill: K.red, inner: K.yellow, line: 10 * s.u });
P.word(ctx, '叮铃铃', { x, y, size: 120 * s.u, pop: wk.seg(t, 0.7, 1.3), fill: K.red });
P.panel(ctx, s);
```

## 性能要点

- 网点数 ≈ 面积 ÷ 点距²；整屏背景点距 30–40（1080p），主体阴影 14–22。
- `dotWipe` 期间新旧两格都要画，一帧耗时约翻倍；裁剪路径约一千个圆，开销很小。
- 形体外形与爆炸框的点列与时间无关，复杂的可以放在闭包里只算一次。
