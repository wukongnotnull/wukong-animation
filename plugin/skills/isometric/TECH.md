# 等距视角 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 平行投影 | three 正交相机，方位 45°、仰角 35.264° | 平行线不汇聚，就是等距图 |
| 实色明暗 | `MeshToonMaterial` 三级色阶 | 顶面、两个侧面三种明度，像手绘等距插画 |
| 投影 | 方向光 PCF 阴影 | 物件落地，不飘 |
| 标注 | 2D 画布：`wk.three.project` 把 3D 点换成画面坐标 | 字永远清晰，不随视角变形 |

场景只建一次（`wk.three.scene` 按 key 缓存），每帧只改位置、缩放和取景，画面是全片时间的纯函数。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 80–200 ms。

## 积木 API（`scripts/isometric.js` → `wk.iso`）

长度参数是世界单位（1 = 一格地砖），画面上的字号、线宽按 1080p 写、内部乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.iso.palette`
见 STYLE.md「2. 色彩」。

### `backdrop(ctx, s)`
上浅下深的竖向渐变底和一圈淡光晕。

### `view(cam, s, { target, viewHeight, azimuth })`
等距取景。`viewHeight` 是画面高度看到的世界单位，越小越近；竖版自动放大 1.9 倍。

### `lights(scene, area)` · `slab(parent, w, d, { top, side, h })`
标准灯光；带厚度的底座。

### `house(parent, { w, d, h, wall, roof })` · `tree(parent, { h, color, seed })` · `car(parent, { color })`
三种常用物件，原点在底面中心。

### `pop(k)`
带回弹的 0→1，物件"长"出来时用作缩放。

### `text(ctx, str, {...})` · `callout(ctx, s, cam, p, label, { alpha, side, rise })`
2D 文字；从 3D 点拉折线到白色圆角标签。

```js
const st = wk.three.scene('town', (T) => { const scene = new T.Scene(); wk.iso.lights(scene); wk.iso.slab(scene, 12, 12); return { scene, cam: wk.three.ortho() }; });
wk.iso.backdrop(ctx, s);
wk.iso.view(st.cam, s, { target: [0, 0.5, 0], viewHeight: 15 });
wk.three.draw(ctx, s, st.scene, st.cam);
```

## 性能要点

- 阴影贴图 2048，覆盖范围 `area` 只要罩住底座；范围越大影子越糊。
- 物件用缩放控制出现，缩放接近 0 时设 `visible = false`，避免细线残影。
