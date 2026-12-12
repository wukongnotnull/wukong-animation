# 白模 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 白模质感 | 哑光 `MeshStandardMaterial` + 天光 | 石膏感 |
| 棱边 | `EdgesGeometry` 细线 | 面与面分清 |
| 等高线 | 噪声轮廓的 `ExtrudeGeometry` 叠层 | 模型台阶感 |
| 日照 | 主光位置随时刻变化 | 影子就是信息 |

场景只建一次，每帧改落位进度、主光方向和相机。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。

## 积木 API（`scripts/whitemodel.js` → `wk.wm`）

长度参数是世界单位（按 1:100，1 = 10 米），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.wm.palette`
见 STYLE.md「2. 色彩」。

### `mat(color)` · `edges(mesh, { color, thresh })`
石膏白材质；棱边细线。

### `block(parent, w, h, d, { color, pos, rot })`
体块，原点在底面中心。

### `contours(parent, { r, layers, step, seed })`
等高线地形。

### `person(parent, pos)` · `tree(parent, pos, h)`
配景。

### `sun(hour, { radius, lat })`
时刻 → 主光位置。

### `backdrop(ctx, s)` · `note(ctx, s, p, title, sub, {...})` · `title(ctx, s, str, sub, {...})`
背景、图注、标题。

```js
const st = wk.three.scene('model', (T) => { const scene = new T.Scene(); const L = wk.three.lights(scene, { hemi: ['#fff', '#B9BEC6', 1.3], key: {} });
  wk.wm.contours(scene, { r: 8.5, layers: 5 }); wk.wm.block(scene, 4, 1.2, 2.6, { pos: [0, 1.25, 0] }); return { scene, L, cam: wk.three.perspective(30) }; });
st.L.key.position.set(...wk.wm.sun(wk.lerp(8, 16.5, s.p)));
wk.wm.backdrop(ctx, s);
wk.three.look(st.cam, [12, 16, 22], [0, 1, 0]);
wk.three.draw(ctx, s, st.scene, st.cam);
```

## 性能要点

- 阴影贴图 2048、范围罩住模型桌就够；日照扫过时阴影每帧重算，是主要开销。
