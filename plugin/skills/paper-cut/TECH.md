# 剪纸 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 红纸挖洞 | Canvas 2D 离屏层 + `destination-out` | 先填纸形再挖洞，洞的边是硬边，正是剪刀的效果；同一张离屏层复用，不额外分配内存 |
| 投影 | `shadowBlur` / `shadowOffset` | 纸离窗的高度直接映射为投影偏移与模糊 |
| 换景别 | 画布变换（`wk.jianzhi.view`） | 同一扇窗放大取景 |

不需要 WebGL 或第三方库。1080p 一帧约 20–40 ms。

## 积木 API（`scripts/jianzhi.js` → `wk.jianzhi`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.jianzhi.palette`
`{ red, redDeep, window, windowGlow, lattice, gold, shadow }`，见 STYLE.md「2. 色彩」。

### `wk.jianzhi.window(ctx, s, { lattice = true, seed = 5 })`
窗纸背景（缓存）。每帧第一句。

### `wk.jianzhi.sheet(ctx, s, shape, holes, { color, lift = 1, alpha = 1 })`
剪纸的底层。`shape(g)` 在离屏层上填出纸形（`fillStyle` 已设为红），`holes(g)` 填出的部分会被挖掉（`fill`、`stroke` 都可）。

```js
wk.jianzhi.sheet(ctx, s,
  (g) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); },
  (g) => { wk.jianzhi.crescent(g, x, y, r * 0.3, 0); },
  { lift: 1 });
```

### `wk.jianzhi.sawtooth(g, pts, { depth, step, side = 1 })`
在 `holes` 回调里用：沿 `pts` 排一列三角洞。`side` 决定齿尖朝哪侧。

### `wk.jianzhi.crescent(g, x, y, r, angle = 0, thick = 0.35)` / `wk.jianzhi.drop(g, x, y, len, wid, angle)`
月牙洞 / 水滴洞。

### `wk.jianzhi.rosette(ctx, s, { x, y, r, n = 8, unfold = 1, rotate = 0, lift = 1, alpha = 1, seed })`
团花窗花。`unfold` 0→1 从一瓣扇形展开到整圆。

### `wk.jianzhi.fish(ctx, s, { x, y, size, angle = 0, flip = false, cut = 1, scales = 1, lift = 1, alpha = 1 })`
`size` 是体长的一半。默认鱼头朝左，`flip` 朝右。`cut < 1` 时画方纸和前进中的剪痕。

### `wk.jianzhi.doufang(ctx, s, { x, y, size, text, family, reveal = 1, rotate = 0, lift = 1 })`
斗方字。`size` 是方纸边长。

### `wk.jianzhi.title(ctx, s, text, { x, y, size, gap = 1.15, progress = 1, family })`
一行剪纸字，`x` 是整行中心，逐字贴上。

### `wk.jianzhi.goldFlecks(ctx, s, { n = 40, alpha = 0.7, seed = 9 })`
洒金点。

### `wk.jianzhi.view(ctx, s, { cx, cy, zoom })`
以画内点为中心放大取景，用法同 `wk.gongbi.view`。窗纸画在 `view` 之外。

## 性能要点

- 离屏层按尺寸复用（每次 `sheet` 都会清空它），不要在镜头里自己 `new` 画布。
- 团花的洞数约 `n × 40` 个三角，n 超过 12 会明显变慢。
