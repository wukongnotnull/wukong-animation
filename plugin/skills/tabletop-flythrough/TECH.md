# 桌面卡片穿梭 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 卡面 | 2D 画布排版后作贴图 | 排版自由，透视自然 |
| 卡片 | 薄圆角盒 + 材质数组（只有正面贴图） | 有厚度和投影 |
| 抬起 | 中心旋转 + 自动抬高 | 一行代码 |
| 光 | 主光 + 冷补光、软阴影 | 实物质感 |

场景只建一次，每帧改卡片抬起程度与相机。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。

## 积木 API（`scripts/tabletop.js` → `wk.tt`）

长度参数是世界单位（卡片 3×4），卡面字号按画布像素写，片名字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.tt.palette`
见 STYLE.md「2. 色彩」。

### `deskArt({ w, h, seed })` · `cardArt({ title, sub, items, bars, progress, tag, color })`
木桌与卡面画布。

### `card(parent, canvas, { w, h, pos, yaw })`
返回 `{ pivot, lift, mesh, w, h }`。

### `raise(card, k, { tilt, gap })`
抬起程度。

### `note(parent, text, { pos, yaw })`
便利贴（也是一张卡）。

### `backdrop(ctx, s)` · `title(ctx, s, str, sub, {...})`
背景与片名。

```js
const st = wk.three.scene('desk', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#FFF4E4', '#5A4232', 1], key: {} });
  const card = wk.tt.card(scene, wk.tt.cardArt({ title: '周一', items: ['定目标'] }), { pos: [0, 0, 0] }); return { scene, card, cam: wk.three.perspective(40) }; });
wk.tt.raise(st.card, wk.seg(s.gt, 1, 1.8));
wk.tt.backdrop(ctx, s);
wk.three.look(st.cam, [0, 2.4, 8], [0, 1.3, 0]);
wk.three.draw(ctx, s, st.scene, st.cam);
```

## 性能要点

- 每张卡一张 768×1024 画布贴图，控制在 12 张以内。
