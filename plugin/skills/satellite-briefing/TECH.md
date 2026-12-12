# 卫星简报 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 地图 | 球面噪声逐像素生成等距柱状贴图 | 不需要真实地图数据 |
| 大气边 | `ShaderMaterial` 菲涅耳 | 大屏的辉光感 |
| 轨迹 | 每帧重建的 `Line` | 一路延长 |
| 界面 | 2D 画布面板与扫描框 | 字清楚、好排版 |

场景只建一次（地图贴图首次生成约 1–2 秒），每帧改自转、卫星位置、轨迹与相机，再画界面。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。

## 积木 API（`scripts/satbrief.js` → `wk.sat`）

长度参数是世界单位（地球半径 5），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.sat.palette`
见 STYLE.md「2. 色彩」。

### `mapArt({ w, h, seed })` · `globe(parent, { r, seed })`
地图贴图；返回 `{ group, globe, r }`。

### `ll(lat, lon, r)`
经纬度 → 地球组内坐标。

### `orbit(parent, { R, inc, raan })`
返回 `{ line, pos(phase) }`。

### `satellite(parent)` · `track(parent, r)`
卫星；轨迹（`update(orbit, ph0, ph1)`）。

### `target(ctx, s, p, t, {...})` · `scan(ctx, s, p, t, {...})` · `panel(ctx, s, x, y, title, rows, {...})`
目标、扫描框、读数面板。

### `title(ctx, s, str, sub, {...})` · `sample(ctx, s)`
片名与「示意」。

```js
const st = wk.three.scene('earth', (T) => { const scene = new T.Scene(); const e = wk.sat.globe(scene); const o = wk.sat.orbit(e.group, { inc: 30 }); const sat = wk.sat.satellite(e.group);
  return { scene, e, o, sat, cam: wk.three.perspective(34) }; });
st.e.group.rotation.y = 0.2 - 0.03 * s.gt; st.sat.group.position.set(...st.o.pos(0.02 + 0.022 * s.gt));
ctx.fillStyle = wk.sat.palette.bg; ctx.fillRect(0, 0, s.W, s.H);
wk.three.look(st.cam, [0, 2.5, 20], [0, 0, 0]);
wk.three.draw(ctx, s, st.scene, st.cam);
wk.sat.sample(ctx, s);
```

## 性能要点

- 地图贴图 2048×1024 逐像素算噪声，只在建场景时算一次。
- 轨迹每帧重建，点数按长度最多 256。
