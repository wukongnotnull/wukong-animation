# 产品发布 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 产品 | three 圆角盒 + 清漆材质 + 双色轮廓光 | 光洁的发布会质感 |
| 节拍 | 与配乐同一 BPM 的拍点函数 | 不依赖外部节拍检测 |
| 砸字 | 缩放 + 模糊滤镜 | 一拍内完成的冲击感 |
| 黑场 | 2D 底 + 透明 3D | 只照亮产品 |

场景只建一次，每帧改产品姿态、盖子与相机。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。规划里的 beat 工具包没有新建：拍点直接按 BPM 算。

## 积木 API（`scripts/launch.js` → `wk.pl`）

字号与线宽按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.pl.palette`
见 STYLE.md「2. 色彩」。

### `beat(n, { bpm, offset })` · `pulse(t, { bpm, offset, decay })`
第 n 拍的时间；拍后衰减脉冲。

### `stage(ctx, s, { glow, color })`
黑场与聚光。

### `slam(ctx, s, text, k, { x, y, size, color, gradient, family, weight, tracking })`
砸字。

### `product(parent)`
耳机盒，返回 `{ group, lid, led }`。

### `sweep(ctx, s, k, { x, y, w, h, alpha })`
光扫过。

### `spec(ctx, s, value, unit, label, k, {...})` · `disclaimer(ctx, s, text)`
参数与说明。

```js
wk.pl.stage(ctx, s, { glow: 0 });
const t0 = wk.pl.beat(2);
wk.pl.slam(ctx, s, '更久', (s.gt - t0) / 0.3, { x: s.W / 2, y: s.H / 2, size: 240 });
```

## 性能要点

- 清漆材质比普通材质慢约 20%，场景里只有产品用它。
