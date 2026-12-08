# 青花瓷 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 纹样、勾线、分水 | Canvas 2D（`canvas2d` 工具包） | 路径、柔边、裁切即可；CPU 光栅，无 GPU 也快 |
| 纹样卷到瓶身上转动 | 圆柱映射：按列 `drawImage` | 纹样先画成一整圈宽的纹理，每 2px 一列按 `asin` 取纹理坐标；比 WebGL 贴图简单，且不需要纹理接口 |
| 釉光 | 线性渐变叠加 | 明暗与高光与转角无关，叠在纹样上即可 |

不需要 WebGL 或第三方库。1080p 一帧约 30–60 ms（四条纹样带）。

## 积木 API（`scripts/qinghua.js` → `wk.qinghua`）

长度参数都是已乘 `s.u` 的像素（纹样函数另收 `u` 控制线宽）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.qinghua.palette`
`{ glaze, glazeShade, ground, cobalt0, cobalt1, cobalt2, cobalt3, cobalt4, sheen }`，见 STYLE.md「2. 色彩」。

### `wk.qinghua.ground(ctx, s, seed = 3)`
釉白背景（缓存）。每帧第一句。

### `wk.qinghua.stroke(g, pts, { width, color, progress = 1, alpha = 0.92 })` / `wk.qinghua.wash(g, pts, { color, progress = 1, edge = 0.5, u })`
勾线 / 分水，可画在任何画布上（主画布、纹理）。

### 纹样带：`lotusScroll` · `fret` · `ruyi` · `waves`
签名都是 `(g, { x, y, w, h, n?, progress = 1, u })`，在矩形 `(x, y, w, h)` 里画一条首尾相接的纹样带。`n` 是缠枝莲的波数 / 如意云头的个数。

### `wk.qinghua.vase(ctx, s, { x, top, h, rot = 0, bands, rings, alpha = 1 })`
转动的瓶。`bands` 每项 `{ kind: 'lotus'|'fret'|'ruyi'|'waves', v0, v1, n?, progress? }`，`v0`/`v1` 是该带在瓶高上的起止（0 = 瓶口，1 = 瓶足）。画完的纹理按尺寸缓存；`progress < 1` 时每帧重画纹理。每条带先按单位圆柱投成一张等宽的图，再按 3px 一条、照该高度的瓶身半径横向缩放贴上，所以带子跨过半径变化大的肩部也贴着轮廓。`rings` 是弦纹 `[[v, 线宽, 是否浓线], …]`，默认 `wk.qinghua.RINGS`（对应示范片的四条带）；带的位置改了就同时给出自己的弦纹。

```js
wk.qinghua.vase(ctx, s, {
  x: 0.5 * s.W, top: 0.1 * s.H, h: 0.8 * s.H,
  rot: 0.35 * s.gt,                       // 全片时间 → 跨镜连续
  bands: [{ kind: 'lotus', v0: 0.36, v1: 0.745, n: 4, progress: k }],
});
```

### `wk.qinghua.profile(v)`
瓶形半径（相对瓶高）。要换器型，改这里的关键点表。

### `wk.qinghua.tile(ctx, s, { x, y, w, h })` · `wk.qinghua.lotus(g, { x, y, R, progress, u })` · `wk.qinghua.leaf(g, { x, y, len, angle, progress, u })`
特写用的瓷板与单朵莲、单片叶。

### `wk.qinghua.title(ctx, text, o)` / `wk.qinghua.mark(ctx, { x, y, r, text, progress, u })`
题名（参数同 `wk.c2d.verticalText`）与款识（四字，右列先读）。

### `wk.qinghua.view(ctx, s, { cx, cy, zoom })`
以画内点为中心放大取景，用法同 `wk.gongbi.view`。

## 性能要点

- 纹样画完即缓存成纹理；转动只做按列取图，每条带约 `2R / 2px` 次 `drawImage`。
- 画纹样的过程中纹理每帧重画，带越宽越慢；让各带的绘制错开，不要四条同时画。
