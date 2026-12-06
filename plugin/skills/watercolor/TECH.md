# 水彩晕染 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 透明晕染、水迹边、颗粒 | `wetmedia` 工具包：离屏层上填色（模糊柔边）+ 形内描边模糊（水迹边）+ 挖颗粒纹理，multiply 叠到纸上 | 一块颜色一次合成；水边用噪声推出，不规则且可复现 |
| 洇开 | 以起点为心的不规则圆遮罩随 progress 扩大 | 纯函数，可 seek |
| 天与海 | 线性渐变 + 湿边 + `exclude` 留白 | 大面积湿画一步完成，同时空出白色物体 |
| 干笔细节 | `wk.c2d.brush` | 飞白笔触 |

原规划的 WebGL 没有用到：Canvas 的模糊与合成已能表现水迹边与渗化。1080p 一帧约 60–120 ms（二十余块颜色时）。

## 积木 API（`scripts/watercolor.js` → `wk.watercolor`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/wetmedia/README.md`。

### `wk.watercolor.palette`
`{ paper, ultramarine, cerulean, teal, sap, ochre, sienna, rose, payne, pencil }`，见 STYLE.md「2. 色彩」。

### `wk.watercolor.paper(ctx, s)`
冷压水彩纸（缓存）。每帧第一句。

### `sketch(ctx, pts, { u, progress, alpha })` · `dryBrush(ctx, pts, { color, width, progress, dry })` · `glow(ctx, x, y, r, k)` · `gull(ctx, x, y, S, phase, u)`
起稿、干笔、灯光、海鸥，都画在主画布上（取景变换要自己套上）。

### 形：`headland({ x0, x1, y, h })` · `rock({ x, y, w, h, seed })` · `lighthouse({ x, y, h })` · `boat({ x, y, S })`
返回多边形：`rock` → `{ body, cracks, shadow }`；`lighthouse` → `{ tower, shade, bands, gallery, lantern, dome, light, outline }`；`boat` → `{ hull, sail, sail2, mast }`。

```js
const view = wk.wet.view(s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
const lh = wk.watercolor.lighthouse({ x: 0.23 * s.W, y: 0.71 * s.H, h: 0.56 * s.H });
wk.wet.gradient(ctx, s, { x: -0.2 * s.W, y: -0.2 * s.H, w: 1.4 * s.W, h: 0.8 * s.H, colors: ['#5BA3C9', '#F0C9A8'], progress: k, view, exclude: [lh.tower] });
lh.bands.forEach((b, i) => wk.wet.wash(ctx, s, b, { color: '#D9636A', alpha: 0.85, progress: k2, view, seed: i }));
```

### `wk.watercolor.title(ctx, text, { x, y, size, progress, align })`
赭色手写落款，`y` 为基线。

## 性能要点

- 每次 `wash` 都清空并合成一张整幅离屏层：一帧控制在 30 块以内。
- 纸纹与颗粒纹理按尺寸缓存。
