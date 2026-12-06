# 漫画分镜 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 分格 | 四边形裁切 + 粗描边 | 格内内容互不越界 |
| 网点 | 小图块重复填充（缓存） | 任何区域一行铺满 |
| 换格 | 离屏渲染另一取景后按透明度叠加 | 避免高反差画面横移 |
| 剪影 | 按姿态表画粗线 | 不需要骨骼工具包 |

不需要 WebGL 或第三方库。1080p 一帧约 8–15 ms，叠化期间翻倍。

## 积木 API（`scripts/comic.js` → `wk.comic`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.comic.palette`
见 STYLE.md「2. 色彩」。

### `page(ctx, s)` · `sketch(ctx, pts, u, alpha)` · `panel(ctx, pts, k, draw, { u, line, soft })`
稿纸、铅笔框、分格（`draw(ctx, bbox)` 在格内绘制）。

### `bbox(pts)` · `view(s, pts, fit)` · `dissolve(ctx, s, k, a, b)`
外接框、格子取景、叠化。

### `tone(ctx, draw, { pitch, size, color })` · `focus(ctx, cx, cy, r0, r1, n, seed, { pulse, color })` · `speed(ctx, b, { angle, n, seed, flow, u, color })`
网点、集中线、速度线。

### `bubble(ctx, text, { x, y, size, kind, tail, k, seed, u })` · `sfx(ctx, text, { x, y, size, rot, color, k })` · `burst(ctx, x, y, r0, r1, n, { k, line, seed, fill })`
气泡（`round` / `shout` / `box`）、拟声字、爆点。

### `figure(ctx, x, y, H, pose, { flip, outline, color })` · `poses` · `ball(ctx, x, y, r, rot, u)` · `eyes(ctx, b, { narrow, look, drop, u })`
剪影小人（返回关节坐标）、球、眼神特写。

```js
const pts = [[60, 50], [1190, 50], [1150, 497], [60, 515]].map((p) => [p[0] * s.u, p[1] * s.u]);
wk.comic.page(ctx, s);
wk.comic.sketch(ctx, pts, s.u, 1 - k);
wk.comic.panel(ctx, pts, k, (c, b) => { wk.comic.focus(c, b.cx, b.cy, b.w * 0.3, b.w, 80, 4); }, { u: s.u });
```

## 性能要点

- 网点用缓存的小图块填充；叠化时一帧渲染两遍。
