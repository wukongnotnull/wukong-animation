# 爆炸拆解 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 零件外形 | 回转体截面半径表 → 上下对称多边形 | 大部分产品零件是回转体，几行数据就能描述 |
| 爆炸动画 | 按零件距中心的远近错开时间的平移 | 位移是进度的纯函数 |
| 引线与表格 | `lineart` 的引线与标签 | 与其他图解风格共用 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms。

## 积木 API（`scripts/teardown.js` → `wk.teardown`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.teardown.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s)`
白底（缓存）。

### `part(ctx, { profile, ox, cy, fill, ribs, knurl, progress, u })`
`profile` 是 `[[x, r], …]`：从零件左端起的位置与半径；`ribs` 竖向分隔线的位置；`knurl` 滚花的起止。

### `spring(ctx, { ox, cy, len, r, n, progress, u })` · `axis(ctx, x0, x1, y, { progress, u })`
弹簧与轴线。

### `offset(gaps, i, k)`
`gaps` 是每个零件的拉开距离（中心零件为 0）。

### `callout(ctx, from, to, { num, text, progress, u })` · `table(ctx, { x, y, rows, progress, u })` · `title(ctx, text, sub, { x, y, size, progress })`
编号引线、零件表、标题。

```js
const gaps = [-250, -195, 0, 360].map((g) => g * s.u);
parts.forEach((p, i) => wk.teardown.part(ctx, { profile: p.profile, ox: x0 + p.at + wk.teardown.offset(gaps, i, k), cy, fill: p.fill, u: s.u }));
```

## 性能要点

- 零件是少量多边形，开销很小。
