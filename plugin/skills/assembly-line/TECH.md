# 流水线图解 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 流动与形态 | 位置 = 速度 × 开机后的时间 − 序号 × 间距；形态 = 越过的工位数 | 纯函数，任何一帧都能单独算出 |
| 工位动作 | 东西在工位下方时工作头下压、灯亮 | 动作与流动同步 |
| 线稿元素 | Canvas 路径 + `lineart` 标签 | 与其他图解风格共用 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms。

## 积木 API（`scripts/factory.js` → `wk.factory`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.factory.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s)` · `belt(ctx, { x0, x1, y, offset, draw, u })`
背景与传送带；`offset` 为带面走过的长度。

### `station(ctx, { x, y, w, h, num, name, color, kind, active, draw, u })`
工位；`kind` 为 `'press'` / `'oven'`，`active` 0..1 控制工作头与指示灯。

### `flow({ x0, x1, speed, spacing, gt, stations, count })` → `{ x, stage }[]`
流动的东西；`stations` 为各工位中心 x。

### `item(ctx, { x, y, stage, size, u })` · `counter(ctx, text, n, { x, y, progress, u })` · `title(ctx, text, { x, y, size, progress })`
东西的形态、计数牌、标题。

```js
const run = Math.max(0, s.gt - START);
wk.factory.belt(ctx, { x0, x1, y, offset: run * speed, u: s.u });
wk.factory.flow({ x0, x1, speed, spacing, gt: run, stations: xs, count: 40 })
  .forEach((it) => wk.factory.item(ctx, { x: it.x, y, stage: it.stage, size: 52 * s.u, u: s.u }));
```

## 性能要点

- 东西数量 = 带长 ÷ 间距，一般 10 个以内。
