# 公路片 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 无限公路 | 车不动、贴图偏移与电线杆取模循环 | 路永远开不完 |
| 天空 | 2D 渐变 + 低太阳 | 可控的黄昏 |
| 电线 | 2D 二次曲线连接投影点 | 下垂的线不用建模 |
| 老片感 | `wk.post` 褪色、颗粒、暗角、遮幅 | 统一的复古 |

场景只建一次，每帧改贴图偏移、电线杆位置、车与相机，再画电线、尘土和后期。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–250 ms。

## 积木 API（`scripts/road.js` → `wk.road`）

长度参数是世界单位（路宽 7），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.road.palette`
见 STYLE.md「2. 色彩」。

### `sky(ctx, s, sun)`
天空与太阳（sun 是太阳的画面坐标，用 `wk.three.project` 算）。

### `ground(parent, { width, length })`
沙地与公路，返回 `{ lineTex, length }`；`lineTex.offset.y` 滚动中线。

### `mesas(parent, { seed, z, n })`
台地。

### `poles(parent, { n, gap, x })` · `scroll(poles, offset)` · `wires(ctx, s, cam, poles)`
电线杆、循环、电线。

### `car(parent)`
老车，返回 `{ group, wheels }`。

### `dust(ctx, s, p, t, {...})`
尘土。

### `grade(ctx, s)` · `title(ctx, s, str, sub, {...})`
调色；片名。

```js
const st = wk.three.scene('road', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#FFD8B0', '#6E4A3A', 1.1], key: { pos: [-6, 6, -40] } });
  const gr = wk.road.ground(scene); const poles = wk.road.poles(scene); const car = wk.road.car(scene); return { scene, gr, poles, car, cam: wk.three.perspective(34, { far: 1500 }) }; });
wk.three.look(st.cam, [7.8, 1.6, -1.8], [1.4, 1, -0.6]);
wk.road.sky(ctx, s, wk.three.project(st.cam, [-70, 40, -700], s));
st.gr.lineTex.offset.y = 24 * s.gt / 8; wk.road.scroll(st.poles, 24 * s.gt);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'aces' });
wk.road.wires(ctx, s, st.cam, st.poles);
wk.road.grade(ctx, s);
```

## 性能要点

- 沙地是 2000×2000 的平面，雾的远端要在它边缘之前。
- 电线在 2D 层画，比几百段 3D 线便宜。
