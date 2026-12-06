# 等距信息图 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 等距投影与立方体 | `lineart` 的 `iso` 与 `box` | 投影是纯函数；立方体三面由基色自动算出明暗 |
| 说明卡与徽章 | Canvas 圆角矩形 + 文字 | 信息图的核心元素，逐步出现 |
| 路径与车 | 地面折线 + 沿折线取点 | 车的位置是进度的纯函数 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/iso.js` → `wk.isoinfo`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.isoinfo.palette`
见 STYLE.md「2. 色彩」。

### 投影
用 `wk.line.iso({ ox, oy, k })` 得到投影函数 `Pj(x, y, z)`（世界格子 → 画面），下面的函数都收它。

### `bg(ctx, s)` · `tile(ctx, Pj, { x, y, w, d, color, grow, u })` · `block(ctx, Pj, { x, y, z, w, d, h, color, grow, u })`
背景、地块、立方体。

### `building(ctx, Pj, { x, y, z, w, d, h, color, roof, chimney, grow, u })` · `tree(ctx, Pj, { x, y, z, h, color, grow, u })` · `smoke(ctx, at, { t, size })`
建筑、树、烟。

### `route(ctx, Pj, pts, { progress, u })` · `along(pts, q)` · `truck(ctx, Pj, { x, y, dx, dy, color, u })`
路径、沿路径取点、货车。

### `badge(ctx, anchor, { num, title, text, color, side, lift, progress, u })` · `title(ctx, text, sub, { x, y, size, progress })`
编号徽章与说明卡、大标题。

```js
const Pj = wk.line.iso({ ox: 0.5 * s.W, oy: 0.07 * s.H, k: 76 * s.u });
wk.isoinfo.tile(ctx, Pj, { x: 0, y: 1, w: 4, d: 4, u: s.u, grow: k });
wk.isoinfo.building(ctx, Pj, { x: 5.6, y: 1.6, z: 0.15, w: 2.3, d: 2.2, h: 1.8, color: '#A9744F', roof: '#E0705A', chimney: true, grow: k2, u: s.u });
```

## 性能要点

- 物体都是少量多边形；背景点阵缓存。
