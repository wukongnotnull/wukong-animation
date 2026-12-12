# 黑色电影 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 硬光 | SpotLight + PCF 阴影 | 影子边缘清楚 |
| 条纹 | 叶片几何体投影 | 真实的条纹，叶片转动时影子跟着变 |
| 光锥 | 叠加混合的半透明圆锥 | 比体积光便宜 |
| 胶片 | `wk.post` 黑白、颗粒、暗角 | 统一的老片质感 |

场景只建一次，每帧改灯光、叶片角度、人物与相机，最后画雨和后期。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 200–350 ms（两盏投影灯）。

## 积木 API（`scripts/noir.js` → `wk.noir`）

长度参数是世界单位（巷宽 6.4），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.noir.palette`
见 STYLE.md「2. 色彩」。

### `brickArt({ w, h, seed })`
砖墙贴图。

### `lamp(parent, pos, { height, intensity })`
返回 `{ group, light, cone }`。

### `blinds(parent, pos, { w, h, n, dir, intensity })`
返回 `{ group, slats, light, setOpen(k) }`。

### `figure(parent)`
剪影人物，返回 `{ group, hat }`。

### `rain(ctx, s, {...})` · `haze(ctx, s, p, {...})`
2D 雨；逆光雾（在 3D 之前画）。

### `grade(ctx, s, {...})` · `title(ctx, s, str, sub, {...})`
黑白后期；片名。

```js
const st = wk.three.scene('alley', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { ambient: ['#8890A0', 0.3] });
  const lamp = wk.noir.lamp(scene, [-2.6, 0, -2]); const fig = wk.noir.figure(scene); return { scene, cam: wk.three.perspective(36) }; });
ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, s.W, s.H);
wk.three.look(st.cam, [0.6, 1.2, 9], [-1, 2, -3]);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'aces', exposure: 1.3 });
wk.noir.rain(ctx, s);
wk.noir.grade(ctx, s);
```

## 性能要点

- 每盏投影灯每帧多渲染一次阴影；不超过两盏。
- 雨线 260 条左右，太多会糊成一片灰。
