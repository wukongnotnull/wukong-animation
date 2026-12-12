# 实体数据 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 实物感 | 木纹画布贴图 + 亚克力清漆材质 | 桌面道具的质感 |
| 数值 | 柱子几何高 1，`scale.y` = 数值 × 比例 | 一行代码改数据 |
| 标注 | `wk.three.project` → 2D 纸签 | 字始终清晰 |
| 光 | 窗光式主光 + 冷补光 | 投影清楚 |

场景只建一次，每帧改柱子高度、颜色和相机。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。

## 积木 API（`scripts/dataphys.js` → `wk.dp`）

长度参数是世界单位（底板 16×6），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.dp.palette`
见 STYLE.md「2. 色彩」。

### `board(parent, w, d, labels, { title })`
印着标签的木底板。

### `slots(n, w)`
n 根柱子的中心 x。

### `column(parent, w, d, { color, kind })`
亚克力（acrylic）或木块（wood）柱，用 `scale.y` 设高度。

### `woodArt({ w, h, seed, color })`
木纹画布。

### `tag(ctx, s, p, value, unit, {...})`
纸签。

### `backdrop(ctx, s)` · `title(ctx, s, str, sub, {...})` · `sample(ctx, s)`
背景、标题、「示意」角标。

```js
const st = wk.three.scene('bars', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#FFF8EE', '#9C8A72', 1.1], key: {} });
  wk.dp.board(scene, 16, 6, ['一', '二', '三']); const cols = wk.dp.slots(3, 16).map((x) => { const c = wk.dp.column(scene, 0.9, 0.9); c.position.set(x, 0.4, -0.6); return c; });
  return { scene, cols, cam: wk.three.perspective(30) }; });
st.cols.forEach((c, i) => { c.scale.y = [2, 5, 3][i] * wk.seg(s.gt, i * 0.3, i * 0.3 + 1.2); });
wk.dp.backdrop(ctx, s);
wk.three.look(st.cam, [-4, 9, 21], [0, 3, 0]);
wk.three.draw(ctx, s, st.scene, st.cam);
wk.dp.sample(ctx, s);
```

## 性能要点

- 半透明柱子排序按距离，柱子不要互相穿插。
- 底板贴图 2048 宽就够清楚。
