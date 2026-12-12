# 黏土定格 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 黏土形体 | 顶点沿法线按噪声推拉（`lumpy`） | 每个形都略歪 |
| 指纹 | `wk.three.noise` 灰度纹理做 bumpMap | 不需要贴图文件 |
| 定格节奏 | 时间量化 + 按格号取种子的颤动 | 画面仍是 t 的纯函数 |
| 柔光 | 方向光 PCF 软阴影 + 天光 | 摄影棚感 |

场景只建一次，每帧按量化后的时间摆角色。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–300 ms。

## 积木 API（`scripts/clay.js` → `wk.clay`）

长度参数是世界单位，字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.clay.palette`
见 STYLE.md「2. 色彩」。

### `step(t, fps)` · `frame(t, fps)`
量化时间与格号（默认 12 格/秒）。

### `lumpy(geometry, { seed, amount, freq })`
让几何体变得不规整（改写原几何体）。

### `mat(color, { seed, bump })` · `blob(parent, geometry, color, pos, o)`
黏土材质；捏出一块。

### `boil(obj, frame, { amount, seed })`
颤动（在设定好位置之后调用）。

### `sweep(parent, { w, color })`
背景纸。

### `snail(parent)` · `flower(parent)` · `bloom(flower, k)`
示范角色。

### `text(ctx, str, {...})`
黏土字。

```js
const st = wk.three.scene('clay', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#FFF1DC', '#B48C64', 0.9], key: {} });
  wk.clay.sweep(scene); const sn = wk.clay.snail(scene); return { scene, sn, cam: wk.three.perspective(30) }; });
const t = wk.clay.step(s.gt);
st.sn.group.position.set(-6 + t * 0.6, 0.05, 1);
wk.clay.boil(st.sn.group, wk.clay.frame(s.gt));
wk.three.look(st.cam, [0, 3, 12], [0, 1, 0.5]);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
```

## 性能要点

- 每个 `blob` 都会生成自己的几何体，物件控制在 80 个以内。
- 凹凸纹理按参数缓存，同样参数只生成一次。
