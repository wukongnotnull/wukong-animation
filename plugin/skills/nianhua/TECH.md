# 木版年画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 一版一色、平涂、套印 | Canvas 2D 离屏层 + `multiply` | 每版画在同一张离屏层上，挖木纹、做刷印遮罩，再整体 multiply 到纸上，和真实套印的叠色一致 |
| 木纹不匀 | 缓存的噪声纹理 + `destination-out` | 纹理与 t 无关，只生成一次 |
| 棕刷刷印 | 线性渐变遮罩 + `destination-in` | 前缘柔和，进度可 seek |
| 换景别 | 取景函数同时作用于每一版 | 各版在离屏层上用同一变换，错位与线宽一起放大 |

不需要 WebGL 或第三方库。1080p 一帧约 40–70 ms（七版）。

## 积木 API（`scripts/nianhua.js` → `wk.nianhua`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.nianhua.palette`
`{ paper, ink, red, peach, green, yellow, purple, skin }`，见 STYLE.md「2. 色彩」。

### `wk.nianhua.paper(ctx, s, seed = 11)`
粗纸背景（缓存）。每帧第一句。

### `wk.nianhua.print(ctx, s, { color, draw, progress = 1, offset = [0,0], grainSeed = 3, span }, view)`
刷印一版。`draw(g)` 在离屏层上画出这一版的全部形（`fillStyle`/`strokeStyle` 已是本色，可 `fill` 也可 `stroke`）；`view` 是 `wk.nianhua.view(s, v)` 返回的取景函数。

```js
const view = wk.nianhua.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
const kid = wk.nianhua.childWithCarp({ x: 0.47 * s.W, y: 0.33 * s.H, S: 122 * s.u });
wk.nianhua.print(ctx, s, { color: wk.nianhua.palette.ink, draw: kid.ink, progress: k }, view);
```

### 形：`childWithCarp({ x, y, S })` · `cloud({ x, y, S, flip })` · `lotus({ x, y, S, flip })` · `banner({ x, y, w, h, text, family })` · `frame({ x, y, w, h, u })`
返回各版的 draw 函数：`childWithCarp` → `{ ink, red, yellow, green, peach, purple }`；`cloud` → `{ ink, fill }`；`lotus` → `{ ink, green, peach }`；`banner` → `{ red, ink }`；`frame` 直接是墨线 draw。

### `wk.nianhua.offsets(u, seed = 5)`
每版的固定套版错位 `{ ink, red, yellow, green, peach, purple }`。

### `wk.nianhua.stamp(ctx, { x, y, size, text, progress })`
画坊印，参数同 `wk.c2d.seal`。

### `wk.nianhua.view(s, { cx, cy, zoom })`
返回取景函数 `(g) => void`，传给 `print`；也可直接作用于主画布。

## 性能要点

- 每版都要清空并重画整张离屏层，版数控制在 7 以内。
- 木纹纹理按画布尺寸缓存；取景放大时纹理不跟着放大（保持纸面颗粒感）。
