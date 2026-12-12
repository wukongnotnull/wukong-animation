# 纸片立体书 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 纸片 | 平面 + 画布贴图 + `alphaTest` | 任意形状，投影也跟着镂空 |
| 开合 | 书脊处的旋转组 | 左书板带着自己的纸片一起翻 |
| 立起 | 底边铰链（平面几何体平移到底边为原点） | 一行代码控制角度 |
| 图案 | 2D 画布平涂 + `drop-shadow` 白边 | 剪纸感 |

场景只建一次，每帧改书板角度与各纸片的铰链角。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 100–200 ms。

## 积木 API（`scripts/popup.js` → `wk.pop`）

长度参数是世界单位（一页宽 6、深 8），字号按画布像素写。工具包 API 见 `engine/kits/three/README.md`。

### `wk.pop.palette`
见 STYLE.md「2. 色彩」。

### `book(parent, { w, d, page })`
返回 `{ group, left, right, pivot, setOpen(k) }`；page 是右页的画布。

### `card(parent, canvas, w, h)` · `raise(hinge, k)`
纸片铰链组；立起程度。

### `cut(w, h, draw, { border })`
画一张带白边的纸片图案（透明底）。

### `pageArt()` · `treeArt(seed)` · `houseArt()` · `sunArt()` · `deerArt()` · `bannerArt(title, sub)`
示范片用到的图案。

### `backdrop(ctx, s)`
深色桌面。

```js
const st = wk.three.scene('book', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#FFF6E8', '#3B4A5A', 1], key: { pos: [-7, 12, 9] } });
  const book = wk.pop.book(scene, { page: wk.pop.pageArt() }); const tree = wk.pop.card(book.right, wk.pop.treeArt(1), 1.2, 1.8); tree.position.set(2, 0.23, -2);
  return { scene, book, tree, cam: wk.three.perspective(34) }; });
const open = wk.seg(s.gt, 0.6, 3.8, 'sineInOut');
st.book.setOpen(open); wk.pop.raise(st.tree, open > 0.98 ? wk.seg(s.gt, 4, 4.8) : 0);
wk.pop.backdrop(ctx, s);
wk.three.look(st.cam, [0, 7.5, 11.5], [0, 0.8, -1]);
wk.three.draw(ctx, s, st.scene, st.cam);
```

## 性能要点

- 每张纸片一张画布贴图，控制在 20 张以内；图案画布 256–512 像素就够。
