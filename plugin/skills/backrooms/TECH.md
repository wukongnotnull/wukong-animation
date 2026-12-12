# 后室录像带 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 迷宫 | 字符串地图 → 盒子墙 | 改地图就是新的一层 |
| 灯光 | 自发光灯板 + 三盏跟随点光源 | 看起来灯很多，算起来很少 |
| 录像带 | `wk.post` 色偏、扫描线、颗粒 + 2D OSD | 一步出质感 |
| 手持 | 多频正弦叠加 | 画面仍是 t 的纯函数 |

场景只建一次，每帧改相机、三盏点光源和灯板亮度，再做录像带后期。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–250 ms。

## 积木 API（`scripts/backrooms.js` → `wk.br`）

长度参数是世界单位（一格 4），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.br.palette`
见 STYLE.md「2. 色彩」。

### `wallArt({ w, h, seed })` · `ceilingArt({ cells })`
墙纸与吊顶贴图。

### `maze(parent, map, { cell, height })`
返回 `{ group, lights, at(c, r) }`；`at` 把格子坐标换成世界坐标。

### `handheld(t, amt)`
返回 `[dx, dy, droll]`。

### `vhs(ctx, s, { stamp, rec, tracking })`
录像带后期与屏显。

### `title(ctx, s, str, sub, { x, y, k })`
打字片名。

```js
const st = wk.three.scene('level', (T) => { const scene = new T.Scene(); scene.fog = new T.Fog(wk.br.palette.fog, 6, 34); wk.three.lights(scene, { hemi: ['#FFF6D8', '#8E7A44', 1.6] });
  const mz = wk.br.maze(scene, ['#####', '#...#', '#.#.#', '#...#', '#####']); return { scene, mz, cam: wk.three.perspective(58) }; });
const [dx, dy, dr] = wk.br.handheld(s.gt);
const p = st.mz.at(1, 3); st.cam.position.set(p[0] + dx, 1.6 + dy, p[1]); st.cam.lookAt(p[0], 1.5, p[1] - 8); st.cam.rotateZ(dr);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
wk.br.vhs(ctx, s);
```

## 性能要点

- 墙共用一个几何体和材质；地图 14×10 以内很流畅。
- 雾的远端 30–35，看不到地图的边。
