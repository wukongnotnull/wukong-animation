# 工程蓝图 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 线按进度画出 | `lineart` 工具包：按长度截取折线 | 任意形状都能「画出来」，与 t 的关系是纯函数 |
| 尺寸线、引线、剖面线 | `wk.line.dimension` / `callout` / `hatch` | 技术图的标准元素，几种图解风格共用 |
| 蓝图纸 | 缓存的蓝底、网格、斑驳 | 与 t 无关，只画一次 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/blueprint.js` → `wk.blueprint`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.blueprint.palette`
`{ paper, deep, line, faint, accent }`，见 STYLE.md「2. 色彩」。

### `wk.blueprint.paper(ctx, s)`
蓝图纸（缓存）。

### 线：`outline(ctx, pts, o)` · `thin(ctx, pts, o)` · `center(ctx, pts, o)` · `circle(ctx, cx, cy, r, { bold, a0, progress, u })`
粗实线、细实线、点划线、圆；`o` 至少含 `u`，可加 `progress`。

### `dimension(ctx, a, b, { offset, text, progress, u })` · `callout(ctx, from, to, { num, text, progress, u })`
尺寸线与编号引线。

### `frame(ctx, s, { title, fields: [[名, 值], …], progress })`
图框与标题栏。

### `note(ctx, text, { x, y, size, progress })` · `stamp(ctx, { x, y, text, size, progress, u })`
注释与盖章。

```js
wk.line.view(ctx, s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
wk.blueprint.paper(ctx, s);
wk.blueprint.center(ctx, [[x - R, y], [x + R, y]], { u: s.u, progress: k });
wk.blueprint.circle(ctx, x, y, R, { u: s.u, bold: true, progress: k2 });
wk.blueprint.dimension(ctx, [x - R, y + R * 1.3], [x + R, y + R * 1.3], { u: s.u, offset: 0, text: 'Ø 3200', progress: k3 });
```

## 性能要点

- 线都是矢量路径，开销很小；网格缓存在图纸里。
