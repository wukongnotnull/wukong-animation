# 案情板 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 软木与木框 | `wk.c2d.cached` 按 2 倍分辨率缓存 | 颗粒、旧针眼、木纹只画一次；推近到 2 倍仍清楚 |
| 卡片、图钉、红线、手写字 | Canvas 2D 路径每帧重画 | 落下、摆动、拉线、写字都是进度的纯函数，可任意跳帧；推近时矢量仍锐利 |
| 卡片投影 | Canvas `shadowBlur` / `shadowOffset`，按当前 `zoom` 换算 | 投影随卡片「抬起」变大变远，落定后收拢；方向固定朝下，不随卡片转 |
| 照片里的场景 | 镜头里传入的绘制函数，在照片区里裁切后画 | 积木不关心照片内容，每支片子自己画 |
| 推拉 | `ctx` 平移缩放（`view` / `end`） | 板上的东西都写板面坐标，一次变换整体推拉 |

只用 `canvas2d` 工具包，不需要 WebGL 或第三方库。

## 坐标

「板面坐标」即 `zoom = 1`、看全景时的屏幕像素。卡片的 `x, y` 一律写**图钉所在的点**（卡片挂在图钉下面、绕图钉摆动），红线因此可以直接连两颗图钉的坐标。长度参数都已乘 `s.u`。

## 积木 API（`scripts/board.js` → `wk.board`）

进度参数 `k` 都是 0..1。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `palette` · `PIN_COLORS` · `frame(s)`
色板见 STYLE.md「2. 色彩」；图钉五色 `red` `yellow` `blue` `green` `white`。`frame(s)` → `{ x, y, w, h, frame }` 板框位置与木框宽，横竖屏边距不同。

### `view(ctx, s, { cx, cy, zoom })` · `end(ctx)` · `blend(a, b, k)` · `path(moves, t)`
推拉：以板面上的 `(cx, cy)` 为画面中心、放大 `zoom` 倍；`view` 与 `end` 成对使用，中间画板上的一切。`path` 按机位序列 `[[到达时刻, 起步时刻, 机位], …]` 依次 `sineInOut` 移动（第一项只取机位）。

### `board(ctx, s, { seed })` · `lamp(ctx, s, { x, y, k })`
`board` 是每帧第一句：墙、板的投影、软木、木框。`lamp` 在所有卡片之后画：上亮下暗与暖色光斑，`(x, y)` 缺省在板面上部正中。

### `hang(ctx, s, o, draw)`
钉卡的通用动作：`o = { x, y, w, h, rot, k, pin, swing }`，`k` 0→0.4 落下（变小、影子收拢），0.4→1 绕图钉摆动衰减；`pin` 为图钉颜色名或 `false`。`draw(ctx, shadow)` 在卡片本地坐标里画卡片（原点是图钉），`shadow` 是当前的投影参数。下面几种卡片都基于它。

### `photo(ctx, s, { x, y, w, h, rot, k, pin, caption, captionK }, picture)`
拍立得：`h` 缺省 `1.2w`；`picture(ctx, w, h)` 在照片区里画内容（已裁切）；`caption` 写在下沿，`captionK` 单独控制写出进度（缺省随 `k`）。

### `note(ctx, s, { x, y, w, color, rot, k, pin, lines, size, textK, ink })`
便签：`color` 为 `yellow` `pink` `blue` `green` 或色值。

### `scrap(ctx, s, { x, y, w, h, rot, k, pin, tape, lines, size, textK, seed, torn, ruled })`
撕下的纸条：`torn` 指定哪几条边撕开（`'t' 'r' 'b' 'l'` 组合）；`tape: true` 用两片胶带代替图钉，此时 `(x, y)` 是纸条中心。

### `map(ctx, s, { x, y, w, h, rot, k, seed }, draw)` · `tape(ctx, s, { x, y, w, h, rot, seed })`
平面图片段（胶带贴住，`(x, y)` 为中心），`draw(ctx, w, h)` 画内容；一片胶带。

### `pin(ctx, s, { x, y, color, k, r })`
单独一颗图钉（如红线的汇聚点、卡片角上的第二颗钉）。

### `string(ctx, s, a, b, { k, sag, color, width, alpha })`
红线：`k` 0→0.75 从 `a` 拉向 `b`（绷直），0.75→1 松开、垂下 `sag`（占线长比例，缺省 0.06）并晃一下。

### `scrawl(ctx, lines, { x, y, size, color, k, rot, align, lh, maxW, alpha })`
手写字（龙藏体）：`k` 从左到右写出；`maxW` 给定时超宽自动缩字号。

### `circle(ctx, s, { x, y, rx, ry, k, color, width, seed, rot })` · `arrow(ctx, s, pts, { k, color, width })`
红笔圈、红笔箭头。

### `finish(ctx, s)` · `sample(ctx, s, { k, text })`
在 `end` 之后画：暗角与细颗粒（缓存）；右上角「示意」小纸片。

```js
const B = wk.board;
B.view(ctx, s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
B.board(ctx, s);
B.photo(ctx, s, { x: 0.5 * s.W, y: 0.24 * s.H, w: 330 * s.u, k: wk.seg(t, 0.3, 1.4), caption: '现场' }, (g, w, h) => { g.fillStyle = '#D8C29A'; g.fillRect(0, 0, w, h); });
B.note(ctx, s, { x: 0.66 * s.W, y: 0.27 * s.H, w: 200 * s.u, color: 'yellow', k: wk.seg(t, 1.9, 3.0), lines: ['蛋糕', '少了一块！'] });
B.string(ctx, s, [0.5 * s.W, 0.57 * s.H], [0.17 * s.W, 0.63 * s.H], { k: wk.seg(t, 3.2, 3.9), sag: 0.1 });
B.lamp(ctx, s);
B.end(ctx);
B.finish(ctx, s);
B.sample(ctx, s);
```

## 性能要点

- 板上每样东西何时钉上、红线何时拉出，都写进片内 `shots/common.js` 的时间表，按全片时间 `s.gt` 算，镜头之间连续。
- 软木缓存按 2 倍分辨率生成，首帧较慢（低频斑驳逐像素计算、约每 26 平方像素一粒颗粒），之后每帧只是一次 `drawImage`。
- 撕边锯齿按「尺寸 + 种子」记在内存里；照片内容每帧重画，复杂场景控制在几十个路径以内。
- 帧差主要来自推拉的速度：全景↔特写给 ≥ 1.8 秒，否则会超过 `diff_max: 28`。
