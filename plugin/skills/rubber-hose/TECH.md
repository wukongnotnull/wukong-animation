# 橡皮管卡通 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 软管四肢 | `rig2d` 的 `hose`（二次曲线过关节点） | 没有硬折角 |
| 压扁弹起 | 以脚底为原点的非等比缩放，量由节拍相位决定 | 全片时间的纯函数 |
| 老胶片 | `film-post` | 与默片共用 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/rubberhose.js` → `wk.rubber`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md` 与 `engine/kits/film-post/README.md`。

### `wk.rubber.palette`
见 STYLE.md「2. 色彩」。

### `beat(t, bpm)` · `stage(ctx, s, t, bpm, scroll)`
节拍与舞台。

### `teapot(ctx, { x, ground, S, squash, feet, hands, lid, blink, mouth, look, u })`
茶壶先生；`feet` / `hands` 是相对两脚之间地面点的坐标（y 向上为负）。返回壶嘴口与壶身中心。

### `notes(ctx, at, t, { k, u })` · `title(ctx, text, { x, y, size, rot, color, k })` · `iris(ctx, s, k, at)` · `finish(ctx, s)`
音符、标题、圈出、后期。

```js
const q = wk.rubber.beat(s.gt, 132).squash;
wk.rubber.stage(ctx, s, s.gt, 132);
wk.rubber.teapot(ctx, { x: s.W / 2, ground: 0.8 * s.H, S: 120 * s.u, squash: q, u: s.u });
wk.rubber.finish(ctx, s);
```

## 性能要点

- 后期每帧几次整幅合成，是主要开销。
