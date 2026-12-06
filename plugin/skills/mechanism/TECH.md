# 分色机械图解 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 齿轮与链条 | 齿形点列（`lineart.gearPts`）+ 外公切线闭环 | 几何精确，转角与链条位移由同一个变量推出 |
| 分色 | 浅灰到系统色的线性插值 | 着色是进度的纯函数 |
| 图例 | 色块 + 文字 | 信息图元素 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms。

## 积木 API（`scripts/mechanism.js` → `wk.mech`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.mech.palette` / `wk.mech.tint(color, k)`
见 STYLE.md「2. 色彩」；`tint` 返回浅灰到系统色之间的颜色。

### `bg(ctx, s)`
白底（缓存）。

### `gear(ctx, { x, y, r, teeth, rot, color, tint, draw, holes, u })` · `chain(ctx, { a, b, offset, color, tint, draw, u })`
齿轮与链条；`a`、`b` 是 `{ x, y, r }`，`offset` 为链条走过的长度。

### `crank(ctx, { x, y, len, rot, color, tint, draw, u })` · `wheel(ctx, { x, y, r, rot, color, tint, draw, u })`
曲柄与车轮。

### `spin(ctx, { x, y, r, color, a0, span, dir, progress, u })` · `legend(ctx, { x, y, rows: [[颜色, 名称, 说明], …], progress, u })` · `text(ctx, text, { x, y, size, color, weight, progress })`
转向箭头、图例、文字。

```js
const a1 = turn, a2 = a1 * 44 / 16;
wk.mech.gear(ctx, { x: x1, y, r: R1, teeth: 44, rot: a1, color: wk.mech.palette.drive, tint: 1, u: s.u });
wk.mech.gear(ctx, { x: x2, y, r: R1 * 16 / 44, teeth: 16, rot: a2, color: wk.mech.palette.drive, tint: 1, u: s.u });
wk.mech.chain(ctx, { a: { x: x1, y, r: R1 }, b: { x: x2, y, r: R1 * 16 / 44 }, offset: a1 * R1, color: wk.mech.palette.drive, tint: 1, u: s.u });
```

## 性能要点

- 齿轮点数 = 齿数 × 4，几十个齿轮也很快。
