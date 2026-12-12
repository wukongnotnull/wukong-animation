# 积木 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 积木 | 圆角盒 + 圆柱凸点 | 一眼认出是拼插积木 |
| 塑料光泽 | `MeshPhysicalMaterial` 清漆 | 亮而不像金属 |
| 扣上 | 分段运动：加速下落 + 衰减回弹 | 画面仍是 t 的纯函数 |
| 大底板 | `InstancedMesh` 凸点 | 256 个凸点一次绘制 |

规划里的 physics 工具包没有引入：积木的落下与回弹用分段函数写，结果是 t 的纯函数，也更可控。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–300 ms。

## 积木 API（`scripts/bricks.js` → `wk.brick`）

长度单位是凸点格（1 格 = 1），一块砖高 `wk.brick.H`（1.2），薄板高 `wk.brick.PLATE`（0.4）；字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.brick.palette`
见 STYLE.md「2. 色彩」。

### `mat(color, { glow })`
塑料材质（按颜色缓存）；glow 为半透明自发光。

### `brick(parent, w, d, color, { h, studs, glow })`
w×d 格的砖，原点在底面中心。

### `round(parent, w, color)` · `cone(parent, w, h, color)` · `baseplate(parent, n, color)`
圆砖、锥顶、底板。

### `snap(obj, rest, k, { drop, tilt, seed })`
扣上的动作，k 0..1。

### `backdrop(ctx, s)` · `label(ctx, str, {...})`
背景与砖形标签。

```js
const st = wk.three.scene('bricks', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#fff', '#C9A36A', 1.1], key: {} });
  wk.brick.baseplate(scene, 16); const b = wk.brick.brick(scene, 2, 4, wk.brick.palette.red); return { scene, b, cam: wk.three.perspective(34) }; });
wk.brick.snap(st.b, [0, 0, 0], (s.gt - 0.5) / 0.6);
wk.brick.backdrop(ctx, s);
wk.three.look(st.cam, [14, 13, 20], [0, 2, 0]);
wk.three.draw(ctx, s, st.scene, st.cam);
```

## 性能要点

- 每块砖的凸点是独立网格，单块不超过 4×4；整片不超过 80 块砖。
- 清漆材质比普通材质慢约 20%，背景物件可以用 `wk.three.matte`。
