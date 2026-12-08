# 点彩派 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 场景分区 | 1/4 分辨率的区域编号图（编号 ×16 存在红色通道，绿色通道存校验值） | 用普通的 Canvas 路径画区域，读回像素就知道每个点属于哪里 |
| 点阵 | 抖动的六角网格点，按区域点色表挑色，结果缓存 | 一次生成，之后每帧只按进度画圆 |
| 推拉 | 主画布变换 + 可见范围剔除 | 放大后点仍是矢量圆，清晰；看不见的点不画 |

不需要 WebGL 或第三方库。1080p 约两万多颗点，一帧约 40–80 ms。

## 积木 API（`scripts/pointillism.js` → `wk.dots`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.dots.palette`
纯色表，见 STYLE.md「2. 色彩」。

### `wk.dots.ground(ctx, s)`
画布底（缓存）。每帧第一句。

### `wk.dots.region(id)`
区域编号（0..15）对应的填充色，在 `build` 的 `paint` 里用。

### `wk.dots.build(s, { key, paint, sets, spacing = 9, size = 4.2, seed, map = 4 })` → `{ dots, byRegion }`
`paint(g, W, H)` 在区域图上画各区域（`g.fillStyle = wk.dots.region(id)`）；`sets[id]` 是该区域的点色表，空数组表示这个区域不撒点。结果按 `key` 与画布尺寸缓存。`map` 是区域图的缩小倍数，区域里有文字这样的细笔画时用 2。

```js
const B = wk.dots.build(s, {
  key: 'garden',
  paint: (g, W, H) => { g.fillStyle = wk.dots.region(2); g.fillRect(0, 0.5 * H, W, 0.5 * H); },
  sets: { 0: ['#7DB4E6', '#3D6FC2', '#FBF7EE'], 2: ['#3E9B52', '#9CCB4A', '#F2CE3A'] },
});
wk.dots.paint(ctx, B.byRegion.get(2), { progress: k });
```

### `wk.dots.paint(ctx, list, { progress, cull })` · `wk.dots.visible(s, view)`
按进度点出一个区域；`cull` 用 `visible` 算出的可见范围剔除画外的点。

### `wk.dots.view(ctx, s, { cx, cy, zoom })` / `wk.dots.blendView(a, b, k)`
取景与插值。

## 性能要点

- 点距越小点越多：`spacing` 低于 8 时一帧会超过 100 ms。
- 换区域图（如竖版）时换 `key`，否则会拿到旧的缓存。
