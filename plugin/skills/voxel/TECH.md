# 体素 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 大量方块 | `InstancedMesh`（`wk.three.voxels`） | 几千格一次绘制 |
| 逐格动画 | `wk.three.voxelPose` 每帧改实例矩阵 | 每格有自己的落下时间 |
| 体素文字 | 2D 画布写字取像素 | 任何字体都能变成方块 |
| 远处过渡 | `THREE.Fog` | 海面自然融进天空 |

场景只建一次，每帧按时间重算每格的位置。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–250 ms。

## 积木 API（`scripts/voxel.js` → `wk.vx`）

格子坐标是整数（1 格 = 1 世界单位），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.vx.palette`
见 STYLE.md「2. 色彩」。

### `colors`
颜色序号表，格子数据 `[x, y, z, 序号]` 里的序号指向这里。

### `sky(ctx, s)` · `sea(parent, size)`
天空渐变；海面。

### `island({ r, seed, height })` · `tree(x, y, z, { h, seed })` · `lighthouse(x, y, z, h)`
生成格子数组。

### `textCells(str, { px, family, weight, color })`
文字栅格化成格子，竖立在 xy 平面上。

### `fall(k, drop)`
k 0..1 → y 偏移；k ≤ 0 返回 null（不显示）。

### `text(ctx, str, {...})`
2D 文字。

```js
const st = wk.three.scene('isle', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#fff', '#7FA8C9', 1.5], key: {} });
  const mesh = wk.three.voxels(wk.vx.island({ r: 9, seed: 1 }), { palette: wk.vx.colors, gap: 0.04 }); scene.add(mesh); return { scene, mesh, cam: wk.three.perspective(36) }; });
wk.three.voxelPose(st.mesh, (c) => { const y = wk.vx.fall((s.gt - 0.3 - (c[1] + 6) * 0.3) / 0.7, 9); return y === null ? null : { y }; });
wk.vx.sky(ctx, s);
wk.three.orbit(st.cam, { target: [0, 2, 0], radius: 40, azimuth: 30 + 3 * s.gt, elevation: 22 });
wk.three.draw(ctx, s, st.scene, st.cam);
```

## 性能要点

- 一座 r = 9 的岛约 2000 格，加树、灯塔、片名约 3500 格，一帧仍在 200 ms 内。
- 阴影范围 `area` 罩住岛就够，片名可以不投影。
