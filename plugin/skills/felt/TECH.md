# 毛毡 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 绒面 | `MeshPhysicalMaterial` sheen + 纤维凹凸 | 毛毡特有的柔光 |
| 剪片 | `ExtrudeGeometry` 带倒角 | 边缘圆钝 |
| 缝线 | 沿 `Shape.getSpacedPoints` 放小圆柱 | 跟着任意形状 |
| 软影 | 方向光 PCF 半径 6 | 片与片之间的阴影 |

场景只建一次，每帧改位置、缩放。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–300 ms。

## 积木 API（`scripts/felt.js` → `wk.felt`）

长度参数是世界单位（画面宽约 22），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.felt.palette`
见 STYLE.md「2. 色彩」。

### `mat(color, { seed })`
毛毡材质。

### `piece(parent, shape, color, { depth, z, seed })`
剪片；返回网格（`userData.shape` 留着形状给缝线用）。

### `stitches(piece, { color, inset, gap, len })`
缝线。

### `hill(w, h, { peak, base })` · `circle(r)` · `cloud(w, h)` · `flowerShape(r)` · `drop(r)`
形状。

### `text(ctx, str, {...})`
缝出来的字。

```js
const st = wk.three.scene('felt', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#fff', '#9DB8A8', 1], key: { pos: [-6, 8, 12], radius: 6 } });
  const hill = wk.felt.piece(scene, wk.felt.hill(32, 3), wk.felt.palette.hill2); hill.position.y = -4; wk.felt.stitches(hill);
  return { scene, cam: wk.three.perspective(34) }; });
wk.three.look(st.cam, [0, 0.5, 21], [0, 0.4, 0]);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
```

## 性能要点

- 每片缝线是几十个小圆柱，缝线总数控制在 1500 针以内。
- 纤维纹理按参数缓存，所有片共用一张。
