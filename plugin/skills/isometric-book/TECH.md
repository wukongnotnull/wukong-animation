# 等距绘本 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 墨线 | 背面壳材质：`onBeforeCompile` 把顶点沿法线外扩 | 一次绘制、粗细一致，不需要后期描边 |
| 明暗 | `MeshToonMaterial` 三级色阶 | 绘本的平涂感 |
| 纸感 | `wk.c2d.paper` multiply 叠加 | 统一整幅画面的质感 |
| 取景 | 正交相机 | 等距绘本的平行投影 |

场景只建一次，每帧改缩放、颜色和灯光强度。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–300 ms。

## 积木 API（`scripts/isobook.js` → `wk.ibook`）

长度参数是世界单位（房间 8×8），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.ibook.palette`
见 STYLE.md「2. 色彩」。

### `inkMaterial(thick)` · `outline(mesh, thick)`
墨线材质与描边（默认 0.035）。

### `thing(parent, geometry, color, pos, rot)` · `block(parent, w, h, d, color, pos, rot, r)`
带墨线的卡通物件；圆角块。

### `room(parent, { w, d, h })`
返回 `{ group, left, right }`。

### `bear(parent)` · `book(parent, {...})`
小熊（`head`、`arms`）；书（`hinge` 绕 z 轴翻页）。

### `backdrop(ctx, s)` · `paper(ctx, s, alpha)`
纸色底；纸纹与暗角（在 3D 之后、文字之前调用）。

### `text(ctx, str, {...})`
站酷小薇略斜的字。

```js
const st = wk.three.scene('room', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#FFF4E2', '#C9A27A', 1.4], key: {} });
  wk.ibook.room(scene, { w: 8, d: 8, h: 5 }); wk.ibook.bear(scene); return { scene, cam: wk.three.ortho(11) }; });
wk.ibook.backdrop(ctx, s);
wk.three.orbit(st.cam, { target: [0, 2, 0], radius: 40, azimuth: 45, elevation: 30 });
wk.three.draw(ctx, s, st.scene, st.cam);
wk.ibook.paper(ctx, s, 0.5);
```

## 性能要点

- 墨线让每个物件多画一遍，物件控制在 60 个以内。
- 点光源不开阴影：灯罩投出的影子很乱，也更慢。
