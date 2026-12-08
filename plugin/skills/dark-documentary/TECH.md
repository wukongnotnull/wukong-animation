# 暗调纪录 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 暗屋、桌面、信封等「场景」 | 每个场景画一次、整幅缓存；镜头里只做缩放与平移（推轨） | 物件细节多（木纹、喇叭布、邮戳），逐帧重画浪费；推轨幅度小，放大缓存不失真 |
| 景深与焦点转移 | 前景、背景各一层缓存，按焦点进度用 `ctx.filter = blur()` 贴回 | Canvas 模糊足够做浅景深；一升一降两个半径就是焦点转移 |
| 体积光 | 光束四边形 + 线性渐变 + 大半径模糊，`screen` 叠加；里面挖几道淡的浓淡条纹（缓存） | 柔边、无硬影，亮度只随 `alpha` 变（窗光变暗） |
| 浮尘 | 每粒尘的位置是 t 的闭式函数（取模 + 1D 噪声），裁在光束里 | 纯函数，可任意跳帧；只在光里可见 |
| 窗格光斑 | 窗格坐标映射到落点四边形，四块柔边亮斑 | 一个映射函数就能把窗光铺到桌面、地面或信封上 |
| 叠化 | 下一镜的场景先画进一张复用的离屏层，再按进度盖上 | 两镜都在动，叠化时两边的推轨都不停 |
| 胶片感 | `film-post`：去饱和、轻颗粒、较重的暗角 | 复用工具包；不加闪烁与片门抖动 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms（焦点转移时有两次整幅模糊）。

## 积木 API（`scripts/darkdoc.js` → `wk.darkdoc`）

长度参数都是已乘 `s.u` 的像素。画物件的函数第一个参数是任意 ctx，通常画进 `wk.c2d.cached` 的离屏层。

### `wk.darkdoc.palette`
见 STYLE.md「2. 色彩」。

### `wall(g, { x, y, w, h, lx, ly, reach, seed, u })`
近黑的青灰墙面，`(lx, ly)` 附近略亮，带极淡的灰泥斑驳。

### `window(g, { x, y, w, h, bright, bar, seed, u })`
四格窗与窗棂、窗外的冬日天光与枯枝、四周柔光；`bright` 0..1。

### `beam(ctx, s, { key, quad, alpha, blur, tint })`
体积光（按 `key` 缓存形状）；`quad` 为窗边两点 + 落点两点。

### `dust(ctx, { quad, t, n, size, alpha, seed, drift })`
光束里的浮尘。

### `patch(g, { map, bar, alpha, blur, u })`
窗格光斑：`map(u, v)` 把窗格坐标映射到落点。

### `wood(g, { x, y, w, h, seed, tone, u })`
深色木纹面。

### `radio(g, { x, y, w, light, seed, u })` · `envelope(g, { x, y, w, h, lines, mark, light, seed, u })` · `stamp(g, {...})` · `postmark(g, { x, y, r, text, date, u })` · `cup(g, { x, y, w, light, u })` · `keys(g, { x, y, s, light, u })`
物件：旧收音机、信封（手写地址 + 邮票 + 邮戳）、邮票、邮戳、凉掉的茶、一串钥匙。光都从左上来，`light` 调受光强度。

### `focus(ctx, img, blur, x, y, w, h)`
按景深模糊贴图。

### `caption(ctx, text, { x, y, size, alpha, tracking, weight, color, align })` → 字宽
细的宽字距字幕；`alpha` 由调用方按淡入淡出给。

### `finish(ctx, s, { saturate, grain, vignette })`
每帧最后一句：去饱和、轻颗粒、暗角。

```js
const D = wk.darkdoc, u = s.u;
const fg = wk.c2d.cached(`fg:${s.W}`, s.W, s.H, (g) => D.radio(g, { x: 0.03 * s.W, y: 0.2 * s.H, w: 0.47 * s.W, u }));
const bg = wk.c2d.cached(`bg:${s.W}`, s.W, s.H, (g) => D.wood(g, { x: 0, y: 0, w: s.W, h: s.H, u }));
const f = wk.seg(t, 1.4, 3.5, 'sineInOut');
D.focus(ctx, bg, 9 * u * (1 - f));
D.focus(ctx, fg, 12 * u * f);
D.finish(ctx, s);
```

## 性能要点

- 场景层全部 `wk.c2d.cached`；推轨只改变换。
- 每帧整幅模糊不超过两次；不需要虚的层（`blur` < 0.3）直接贴。
- 浮尘 `n` 60–120；`beam` 的形状缓存，变暗只改 `alpha`。
