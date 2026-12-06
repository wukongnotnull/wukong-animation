# 极简线条 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 一笔线 | 累计弧长 + 按长度截取 | 线画到哪是全片时间的纯函数 |
| 圆润与尖角 | Catmull-Rom 分段平滑后拼接 | 段内圆润，接点保留尖角 |
| 时间对齐 | 各段终点的长度比例作为关键帧（`svg-gsap` 的 `track`） | 每个物件在指定时刻画完 |

不需要 WebGL 或第三方库。1080p 一帧约 2–5 ms。

## 积木 API（`scripts/minimal.js` → `wk.minimal`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.minimal.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `smooth(pts, seg)`
纸面；控制点平滑成密集点列。

### `stroke(ctx, pts, { from, to, width, color, dot })`
一笔线（`from` / `to` 为 0..1 的长度比例），返回笔尖位置。

### `dot(ctx, x, y, r, k, color)` · `caption(ctx, text, o)`
色块与小字（小字参数同 `wk.vg.line`）。

```js
const pts = wk.minimal.smooth([[0, y], [300, y], [320, y - 200], [600, y - 200]]);
wk.minimal.stroke(ctx, pts, { to: wk.vg.track([[0, 0.03], [3.4, 1, 'sineInOut']], s.gt), width: 4 * s.u });
```

## 性能要点

- 一条几百点的折线，开销极小。
