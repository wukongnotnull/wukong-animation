# 折纸 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 折叠 | 嵌套铰链组，绕折痕轴 `setFromAxisAngle` | 纸真的沿折痕折 |
| 平面 | 非索引三角面 + `flatShading` | 折痕分明 |
| 纸质 | 纤维噪声做凹凸 | 近看有纸感 |
| 远近 | `THREE.Fog` | 远山淡入背景 |

场景只建一次，每帧只改铰链角度、位置和相机。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。

## 积木 API（`scripts/origami.js` → `wk.ori`）

长度参数是世界单位，字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.ori.palette`
见 STYLE.md「2. 色彩」。

### `paper(color, { seed })`
纸材质。

### `tris(parent, tris, material, offset)`
三角面网格；offset 抬高一点防重叠闪烁。

### `hinge(parent, axis)` · `turn(hinge, angle)`
过原点的铰链。

### `sheet(parent, { h, front })`
可折的正方形纸，返回 `{ group, fold(k1, k2) }`。

### `crane(parent, { color })` · `flap(crane, phase, amp)`
纸鹤与扇翅。

### `ridge(parent, { x0, x1, n, h, seed, color, z })`
风琴折山。

### `backdrop(ctx, s)` · `text(ctx, str, {...})`
纸底与文字。

```js
const st = wk.three.scene('fold', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#fff', '#B8A68E', 0.9], key: { pos: [-8, 12, 6] } });
  const sheet = wk.ori.sheet(scene, { h: 1.6 }); return { scene, sheet, cam: wk.three.perspective(38) }; });
st.sheet.fold(wk.seg(s.gt, 0.6, 1.8, 'sineInOut'), wk.seg(s.gt, 2.2, 3.4, 'sineInOut'));
wk.ori.backdrop(ctx, s);
wk.three.look(st.cam, [3, 4.6, 5.6], [0, 0.2, 0]);
wk.three.draw(ctx, s, st.scene, st.cam);
```

## 性能要点

- 三角面很少，主要开销在阴影；阴影范围 `area` 罩住主角即可。
