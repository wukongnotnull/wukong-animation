# 液态金属 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 形状 | 每一滴的影响叠加成一张高度图（中心封顶） | 靠近自动粘连，合并后是平缓的拱面 |
| 反射 | 按高度图的坡度算出表面朝向，去查一个程序生成的环境 | 不需要环境贴图 |
| 成字 | 模糊过的文字画布作为纹理叠加进高度图 | 金属可以流成任意形状 |

不需要第三方库。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。

## 积木 API（`scripts/metal.js` → `wk.metal`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`。

### `wk.metal.palette`
见 STYLE.md「2. 色彩」。

### `render(ctx, s, { balls, t, view, mold, moldAmount, tint })`
`balls` 每项 `[x, y, r]`（最多 12 滴）；`view` 为 `{ cx, cy, zoom }`；`moldAmount` 0..1。

### `mold(s, key, draw, blur)` · `textMold(s, text, { x, y, size, family, weight, tracking, blur })`
模具（按 key 缓存，返回画布）。

### `caption(ctx, text, { x, y, size, alpha, tracking, color })`
小字。

```js
const mold = wk.metal.textMold(s, '流动', { x: s.W / 2, y: 0.46 * s.H, size: 450 * s.u });
wk.metal.render(ctx, s, { balls: [[x1, y1, 120 * s.u], [x2, y2, 96 * s.u]], t: s.gt, mold, moldAmount: k });
```

## 性能要点

- 每个像素要算三次高度（每次遍历所有金属滴），金属滴越多越慢。
