# 玻璃折射 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 折射 | 片元着色器：按圆角矩形距离场算出边缘斜面的朝向和坡度，偏移采样底图 | 透镜和玻璃板用同一套公式 |
| 彩边 | 红、绿、蓝三个通道用略微不同的偏移量采样 | 边缘的色散 |
| 磨砂 | 每个像素在一个圆盘里取 12 个样本平均 | 柔光且不随时间闪动 |
| 底图 | 2D 画布作为纹理传入（`webgl` 工具包 0.1.1） | 任何 2D 内容都能放到玻璃后面 |

不需要第三方库。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 60–120 ms。

## 积木 API（`scripts/glass.js` → `wk.glass`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`。

### `wk.glass.palette`
见 STYLE.md「2. 色彩」。

### `layer(s)` · `backdrop(g, s, t)` · `grid(g, s, step, alpha)` · `text(g, text, { x, y, size, family, weight, color, align, tracking, alpha })`
底图画布与画在上面的内容。

### `lens(x, y, r, { mag, tint, tintAmount })` · `panel(x, y, w, h, { r, bevel, power, frost, tint, tintAmount })`
返回一块玻璃的描述。

### `project(shape, view, s)` · `render(ctx, s, scene, shapes)`
取景换算与出片（最多 6 块，后面的压在前面的上面）。

```js
const L = wk.glass.layer(s);
wk.glass.backdrop(L.ctx, s, s.gt);
wk.glass.text(L.ctx, '看见', { x: s.W / 2, y: s.H / 2, size: 400 * s.u, weight: '700' });
wk.glass.render(ctx, s, L.canvas, [wk.glass.lens(x, s.H / 2, 190 * s.u, { mag: 1.45 })]);
```

## 性能要点

- 每帧上传一次底图纹理；磨砂玻璃每个像素采样 36 次，大面积磨砂会明显变慢。
