# 低多边形 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 三角面 | `PlaneGeometry` 抖动顶点后 `toNonIndexed`，每面一色的顶点色 | 面面分明，不需要贴图 |
| 平面明暗 | `flatShading` + 方向光 | 光一照棱角都在 |
| 远近层次 | `THREE.Fog` | 远处自然压淡 |
| 天空 | 2D 画布渐变 | 比 3D 天空盒简单、可控 |

场景只建一次，每帧更新水面顶点、鸟的位置和相机。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–300 ms。

## 积木 API（`scripts/lowpoly.js` → `wk.lp`）

长度参数是世界单位，字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.lp.palette`
见 STYLE.md「2. 色彩」。

### `sky(ctx, s, { sunX, sunY, sunR })`
天空与太阳，sunX / sunY 是画面比例。

### `terrain(parent, { size, seg, height, seed, jitter })`
height(x, z) 给出高度；jitter 打乱网格让三角形不规整。

### `colorAt(h, r, slope)`
按高度和坡度取面的颜色，可覆写。

### `water(parent, { w, d, y, seg })` · `waves(mesh, t, amp)`
水面与起伏（每帧调一次）。

### `tree(parent, { h, seed })` · `rock(parent, { r, seed })` · `bird(parent)` · `flap(bird, phase)`
物件。

### `text(ctx, str, {...})`
白字柔影。

```js
const st = wk.three.scene('valley', (T) => { const scene = new T.Scene(); scene.fog = new T.Fog(wk.lp.palette.fog, 18, 70);
  wk.three.lights(scene, { hemi: ['#FFD9C4', '#5A4E7A', 1.3], key: { pos: [-6, 10, -30] } });
  wk.lp.terrain(scene, { size: 70, seg: 56, height: (x, z) => Math.abs(x) * 0.4 }); return { scene, cam: wk.three.perspective(42) }; });
wk.lp.sky(ctx, s, { sunY: 0.4 });
wk.three.look(st.cam, [0, 6, 30], [0, 2, -10]);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'aces' });
```

## 性能要点

- 地形 56×56 段约 6000 个面，足够有棱角又不太慢。
- 水面每帧重算法线，段数不要超过 20。
