# 工笔重彩 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 绢底、勾线、分染、提白 | Canvas 2D（`canvas2d` 工具包） | 细线与径向渐变、裁切、柔边都是 2D 画布的原生能力；CPU 光栅，无 GPU 也快 |
| 换景别、缓推 | 画布变换（`wk.gongbi.view`） | 同一幅画放大取景，线宽随之放大，正是"凑近看"的效果 |
| 逐帧渲染 | `browser` 管线 | 逐帧 seek 截图 |

不需要 WebGL 或第三方库。1080p 一帧约 30–60 ms（整幅花鸟）。

## 积木 API（`scripts/gongbi.js` → `wk.gongbi`）

所有长度按 1080p 设计，传 `u: s.u` 自动换算。主版与副版共用镜头时按 `s.orientation` 分支，构图规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.gongbi.palette`
`{ silk, silkDeep, ink, rouge, cinnabar, pink, azurite, malachite, malachiteDeep, ochre, gamboge, white, gold }`，见 STYLE.md「2. 色彩」。

### `wk.gongbi.silk(ctx, s, seed = 7)`
铺熟绢（缓存）。每帧第一句。

### `wk.gongbi.line(ctx, pts, { width = 2.2, color, alpha = 0.92, progress = 1, closed = false })`
铁线描。`pts` 会被平滑；`closed: true` 时首尾相接。`width` 是已乘 `u` 的像素。

### `wk.gongbi.tint(ctx, pts, { base, deep, from, reach, progress = 1, white = 0, u })`
在闭合形内罩染（`base`）+ 从 `from` 点向外分染（`deep`，距离 `reach`）+ 沿边提白（`white`）。`progress` 0→1 是"一遍遍染上去"。

### `wk.gongbi.peony(ctx, { x, y, r, line = 1, color = 1, kind = 'rouge', tilt = 0.78, u, seed })`
一朵牡丹：`line` 勾线进度、`color` 设色进度；花瓣按外→内依次。几何由 `wk.gongbi.peonyPetals` 生成（纯函数，同参同结果）。

### `wk.gongbi.leaf(ctx, { x, y, len, angle, width = 0.36, bend = 0.15, line = 1, color = 1, u })`
叶基在 `(x, y)`，朝 `angle`（弧度）长 `len`。几何由 `wk.gongbi.leafShape` 生成。

### `wk.gongbi.branch(ctx, pts, { width, line = 1, color = 1, u })`
双勾枝干，`pts` 是中线，`width` 沿枝从根到梢收细到 40%。

### `wk.gongbi.bird(ctx, { x, y, size = 1, flip = false, head = 0, line = 1, color = 1, u })`
`(x, y)` 是脚爪落点；`size: 1` 约体长 220px@1080p；默认朝左，`flip` 朝右。

### `wk.gongbi.inscribe(ctx, text, o)` / `wk.gongbi.seal(ctx, o)`
题款与印章，参数同 `wk.c2d.verticalText` / `wk.c2d.seal`，默认马善政楷书、勾线墨 / 朱砂。

### `wk.gongbi.view(ctx, s, { cx, cy, zoom })`
以画内点 `(cx, cy)` 为中心放大取景。先 `ctx.save()`，画完 `ctx.restore()`。绢底画在 `view` 之外，放大时纹理不跟着变粗。

```js
// 片内 common.js：同一幅画，各镜只传进度与取景
ctx.save();
wk.gongbi.view(ctx, s, { cx: 0.43 * s.W, cy: 0.44 * s.H, zoom: 2.3 });
wk.gongbi.peony(ctx, { x: 0.43 * s.W, y: 0.44 * s.H, r: 185 * s.u, color: k, u: s.u });
ctx.restore();
```

## 性能要点

- 绢底缓存；花瓣、叶片的几何在函数内按参数重新生成，开销很小，不必缓存。
- 一幅画控制在两朵花、十片以内的叶：每片都要裁切和径向渐变，过多会拖慢到 100 ms/帧以上。
