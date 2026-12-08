# 流体 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 水流 | 随时间变化的噪声把坐标扭曲两层 | 每一帧只由时间决定，可以从任意一帧开始渲染 |
| 颜料 | 按扭曲后的坐标到滴入点的距离算浓度，再乘上丝缕的明暗 | 卷曲的边缘和丝缕 |
| 混色 | 颜色相乘 | 像真实颜料一样越混越深 |
| 成字 | 文字画布作为纹理（`webgl` 工具包 0.1.1），按轻微扭曲后的坐标采样 | 字的边缘带水流的毛刺 |

不需要第三方库。着色器按一半分辨率渲染后放大；无头浏览器里 1080p 一帧约 60–100 ms。

## 积木 API（`scripts/fluid.js` → `wk.fluid`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`。

### `wk.fluid.palette`
见 STYLE.md「2. 色彩」。

### `render(ctx, s, { t, view, drops, flow, mask, maskAmount, maskColor, quality })`
`drops` 每项 `{ x, y, r, color, strength }`（最多 4 滴）；`view` 为 `{ cx, cy, zoom }`。

### `textMask(s, text, { x, y, size, family, weight })` · `caption(ctx, text, { x, y, size, alpha, tracking, color })`
文字形状（缓存）与小字。

```js
const r = wk.ease.cubicOut(wk.seg(s.gt, 0.6, 6.5)) * 0.42 * s.H;
wk.fluid.render(ctx, s, { t: s.gt, drops: [{ x: 0.38 * s.W, y: 0.46 * s.H, r, color: wk.fluid.palette.indigo }] });
```

## 性能要点

- 每个像素约 19 次噪声采样；`quality` 是最有效的提速手段。
