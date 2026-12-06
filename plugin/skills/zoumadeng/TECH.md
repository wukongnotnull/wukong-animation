# 走马灯 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 灯纸、光晕、灯帽 | Canvas 2D 渐变、裁切、`lighter` 叠加 | 暖光与光晕都是径向渐变；CPU 光栅即可 |
| 剪影绕灯 | 圆柱映射：按列 `drawImage` | 剪影条带一整圈宽，按 `asin` 取列，两侧自然压窄；同青花瓷的转瓶 |
| 剪影步态 | 条带按步态分 6 帧缓存 | 只在步态换帧时重画一次，其余帧只取列 |
| 景深 | `ctx.filter = blur()` | 远灯整体模糊 |

不需要 WebGL 或第三方库。1080p 一帧约 30–50 ms（三盏灯）。

## 积木 API（`scripts/zoumadeng.js` → `wk.zoumadeng`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.zoumadeng.palette`
`{ night, nightGlow, paper, paperEdge, shadow, red, gold }`，见 STYLE.md「2. 色彩」。

### `wk.zoumadeng.night(ctx, s, seed = 4)`
夜色背景（缓存）。每帧第一句。

### `wk.zoumadeng.lantern(ctx, s, { x, y, r, h, rot = 0, light = 1, flicker = 0, sway = 0, blur = 0, seed = 2 })`
一盏走马灯。`(x, y)` 是灯纸中心，`r` 半径，`h` 灯纸高度（灯帽、流苏另加）。`rot` 用全片时间线性给出（如 `0.45 * s.gt`），步态随之变化。

```js
wk.zoumadeng.lantern(ctx, s, {
  x: 0.5 * s.W, y: 0.52 * s.H, r: 235 * s.u, h: 430 * s.u,
  rot: 0.45 * s.gt, light: 1, flicker: wk.zoumadeng.flicker(s.gt), sway: Math.sin(s.gt * 1.3),
});
```

### `wk.zoumadeng.strip(tw, th, phase, seed = 2)`
剪影条带（缓存）：四匹奔马（持枪、持旗骑手）、飞鸟、地面云纹。要换剪影内容，改这里。

### `wk.zoumadeng.horse(g, x, y, S, phase, { rider })` / `wk.zoumadeng.bird(g, x, y, S, phase)`
单个剪影，画在条带上（`g.fillStyle` 是剪影色）。`rider`：`'spear'` / `'flag'` / `null`。

### `wk.zoumadeng.flicker(gt, seed = 7)`
烛光起伏，-1..1 的平滑噪声。

### `wk.zoumadeng.title(ctx, text, { x, y, size, progress = 1, gap = 0.12 })`
金色竖排题字，`x` 为列中心、`y` 为首字顶部。

### `wk.zoumadeng.view(ctx, s, { cx, cy, zoom })`
以画内点为中心放大取景，用法同 `wk.gongbi.view`。

## 性能要点

- 条带按 `尺寸 × 步态` 缓存，每盏灯最多 6 张；三盏灯尺寸不同各自缓存。
- 灯纸上的模糊只作用于取列那一段，远灯的 `blur` 会让整盏灯变慢，远灯不要超过两盏。
