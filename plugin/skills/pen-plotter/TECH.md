# 笔式绘图仪 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 等值线 | marching squares + 端点连接 | 生成连续的长折线，绘图仪才能一笔走完 |
| 逐线绘制 | 按总长度截取多条折线 | 笔尖位置是进度的纯函数 |
| 排线 | 多边形与平行线求交 | 表示面的唯一方式 |

不需要 WebGL 或第三方库。等值线首次计算约 0.1–0.3 秒（之后缓存），每帧约 10–30 ms。

## 积木 API（`scripts/plotter.js` → `wk.plotter`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.plotter.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)`
纸与台面（缓存）。

### `contours(key, f, levels, [x0, y0, x1, y1], step)` → `{ level, pts }[]`
`f(x, y)` 是画面坐标上的高度函数；结果按 `key` 缓存。

### `plot(ctx, lines, { progress, color, width, u })` → 笔尖
按总长度依次画出一组折线。

### `hatchLines(poly, spacing, angle)` → 线列表
多边形内的来回平行线，可交给 `plot`。

### `arm(ctx, s, { tip, down, color, u })` · `write(ctx, text, { x, y, size, family, color, progress, u })`
机械臂与描边字。

```js
const lines = wk.plotter.contours(`island:${s.W}`, f, levels, box, 7 * s.u);
const tip = wk.plotter.plot(ctx, lines.map((l) => l.pts), { progress: k, u: s.u });
wk.plotter.arm(ctx, s, { tip, u: s.u });
```

## 性能要点

- 等值线结果按尺寸缓存；网格步长不要小于 5px。
- 排线条数 = 区域高度 ÷ 线距，一屏 100 条以内。
