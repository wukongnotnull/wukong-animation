# 敦煌壁画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 墙、形象、边饰 | Canvas 2D（`canvas2d` 工具包） | 平涂加粗线，路径即可；CPU 光栅 |
| 剥落斑块 | 1/4 分辨率噪声阈值 → 平滑放大 | 软边不规则斑块，只算一次并缓存 |
| 飘带起伏 | 沿中线法向的正弦位移 | 纯函数，t 决定形状 |
| 洞窟灯照 | 径向渐变遮罩 | 光圈大小与位置可 seek |

原规划的 WebGL 没有用到：墙面与岁月层都是静态纹理，缓存后每帧只 `drawImage`。1080p 一帧约 30–50 ms。

## 积木 API（`scripts/dunhuang.js` → `wk.dunhuang`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.dunhuang.palette`
`{ wall, wallDeep, red, ochre, green, lapis, white, line, gold, cave }`，见 STYLE.md「2. 色彩」。

### `wk.dunhuang.wall(ctx, s, seed = 21)` / `wk.dunhuang.age(ctx, s, { amount = 1, seed = 33 })`
墙底与岁月层（都缓存）。两者都画在取景变换之内：墙最先画，岁月层在形象之后、灯照与榜题之前。

### `wk.dunhuang.apsara(ctx, { x, y, S, angle = 0, flip = false, t = 0, ribbonA, ribbonB, skirt, wrap, u })`
一身飞天，`(x, y)` 是胸口，`S` 约为头到腰的长度；默认头朝左，`flip` 朝右。`t` 用全片时间。

### `wk.dunhuang.ribbon(g, spine, { width, color, t, amp, phase = 0, u })`
单条飘带，`spine` 是静止时的中线点列。

### `wk.dunhuang.cloud(ctx, { x, y, S, flip, drift, u })` / `wk.dunhuang.petals(ctx, { x, y, w, h, n = 16, t, alpha, u, seed })` / `wk.dunhuang.flower(ctx, x, y, r, rot, color, u)`
卷云、散花区域、单朵花。

### `wk.dunhuang.border(ctx, { x, y, w, h, u })`
卷草边饰带。

### `wk.dunhuang.cartouche(ctx, { x, y, size, text, progress, u })`
榜题，`x` 为框中心、`y` 为框顶。画在取景变换之外（不随推拉缩放）。

### `wk.dunhuang.lamp(ctx, s, { x, y, r, open })`
洞窟灯照遮罩，`open` 为 1 时不画。

### `wk.dunhuang.view(ctx, s, { cx, cy, zoom })`
以画内点为中心放大取景，用法同 `wk.gongbi.view`。

```js
ctx.save();
wk.dunhuang.view(ctx, s, { cx: 0.36 * s.W, cy: 0.38 * s.H, zoom: 1.9 });
wk.dunhuang.wall(ctx, s);
wk.dunhuang.apsara(ctx, { x: 0.36 * s.W, y: 0.42 * s.H, S: 220 * s.u, angle: -0.3, t: s.gt, u: s.u });
wk.dunhuang.age(ctx, s);
ctx.restore();
```

## 性能要点

- 岁月层第一次生成约 0.3 秒（噪声计算），之后缓存。
- 散花数量控制在 30 以内，每朵 5 个椭圆加描边。
