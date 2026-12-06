# 黑白默片 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 胶片后期 | `film-post` 工具包：调色、颗粒、划痕、闪烁、暗角、片框 | 一帧画完再统一叠加；颗粒与划痕按帧号取种子，同帧同结果 |
| 圈入圈出 | evenodd 圆孔遮罩 | 半径是进度的纯函数 |
| 布景与人物 | Canvas 平面形状 | 剪影式造型，动作靠相位驱动 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/silent.js` → `wk.silent`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.silent.palette`
见 STYLE.md「2. 色彩」。

### `street(ctx, s)` · `gent(ctx, { x, y, h, walk, hat, lean, flip, u })` · `hat(ctx, x, y, size, rot)` · `wind(ctx, s, t, alpha)`
布景、人物、帽子、风。

### `card(ctx, s, lines, { progress, size })`
字幕卡（铺满画面）。

### `iris(ctx, s, k, at)`
圈入圈出，`k` 0 为最小、1 为全开。

### `finish(ctx, s)`
默片后期，场景画完后调用。

```js
const [dx, dy] = wk.post.weave(s);
ctx.save(); ctx.translate(dx, dy);
wk.silent.street(ctx, s);
wk.silent.gent(ctx, { x, y, h: 420 * s.u, walk: t * 1.6, u: s.u });
ctx.restore();
wk.silent.finish(ctx, s);
wk.silent.iris(ctx, s, k);
```

## 性能要点

- 颗粒贴图 6 张轮换并缓存；`tone` 每帧复制一次画面。
