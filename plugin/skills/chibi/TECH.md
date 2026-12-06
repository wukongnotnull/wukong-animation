# Q 版萌系 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 角色 | `rig2d` 人形骨架（调成 Q 版比例）+ 自绘大头 | 姿态可插值 |
| 表情 | 眼、嘴的几种状态切换 | 符号化，一眼能懂 |
| 符号 | Canvas 路径 | 星星、爱心、气泡 |

不需要 WebGL 或第三方库。1080p 一帧约 5–10 ms。

## 积木 API（`scripts/chibi.js` → `wk.chibi`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md`。

### `wk.chibi.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s, t)` · `girl(ctx, { x, ground, H, pose, eyes, mouth, blush, tilt, squash, lift, u })`
背景与团子；`eyes`：`open` / `happy` / `sparkle` / `closed`；`mouth`：`smile` / `open` / `munch`。返回 `{ head, handR, handL }`。

### `sparkle(ctx, x, y, r, k, color)` · `heart(ctx, x, y, r, q)` · `toast(ctx, x, y, size, bite, u)` · `bubble(ctx, text, { x, y, size, k, u })`
星星、爱心、吐司、气泡字。

```js
const g = wk.chibi.girl(ctx, { x: s.W / 2, ground: 0.88 * s.H, H: 560 * s.u, pose: { armR: 2.0, foreR: 0.5 }, eyes: 'happy', mouth: 'open', u: s.u });
wk.chibi.bubble(ctx, '早安！', { x: g.head[0] + 330 * s.u, y: g.head[1] - 150 * s.u, size: 54 * s.u, k, u: s.u });
```

## 性能要点

- 一个角色几十个形，开销很小。
