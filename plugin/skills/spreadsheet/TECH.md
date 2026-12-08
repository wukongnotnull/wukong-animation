# 表格动画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 表格界面 | Canvas 2D 直接画：窗口、标题栏、工具栏线描图标、编辑栏、列标行号、网格 | 界面全是矩形、细线和字，Canvas 画得又快又准；图标原创，不用任何真实软件的素材 |
| 单元格内容 | 镜头里写一份「时间表」：敲字、粘贴、填充、染色各自的开始时刻，`content(c, r, gt)` 由时间直接算出每格此刻显示什么 | 纯函数，任意跳帧；公式、合计和图表都从同一组数据推出 |
| 逐字敲入 | `S.typed(text, t, t0, cps)` 截取前几个字；编辑栏和单元格同步显示，引用按顺序上色 | 不需要状态机 |
| 推拉 | 全片是同一张表，四个镜头只换取景；取景按时间插值（缩放按对数） | 镜头之间不用切，表格里的操作连续不断 |
| 桌面底 | `wk.c2d.paper` 缓存 | 只画一次 |

不需要 WebGL 或第三方库。960×540 小样一帧约 8–12 ms。

## 积木 API（`scripts/sheet.js` → `wk.sheet`）

坐标是画布像素；示范片在 1920×1080 的设计坐标里画，由取景统一缩放（竖版按画高放大、以 `fx` 为中心裁切，规则见 STYLE.md「4. 构图 · 画幅重排规则」）。

### `palette` · `mix(a, b, k)` · `heat(k)` · `rgba(hex, a)`
色板见 STYLE.md「2. 色彩」；两色混合；条件格式色阶（0 浅 → 1 深）。

### `layout({ x, y, head, colHead, rowH, cols, rows })`
表格版面，返回 `L`：`L.cell(c, r)`、`L.range(c0, r0, c1, r1)` 给矩形，`L.name(c, r)` 给 `"C2"`；`r` 从 0 起。

### `desk(ctx, s)` · `window(ctx, { x, y, w, h })` · `titleBar` · `toolbar` · `formulaBar` · `tabs`
桌面底、带投影的窗口、标题栏（文档名 + 保存状态）、工具栏（`hot` 高亮某个图标）、编辑栏（`name` 名称框，`text` 内容，`editing` 时公式引用上色、带取消 / 确认）、底栏（工作表标签 + 右侧状态，如「求和 1,332 · 计数 30」）。

### `grid(ctx, L, { sel, cols })`
白格、浅灰网格、列标与行号；选区所在的列标、行号染浅蓝并加一道强调线；`cols` 为整列选中。

### `fill(ctx, rect, color)` · `text(ctx, L, c, r, str, { bold, pop, align, color })` · `editCell(ctx, L, c, r, text, { caret })`
单元格底色；单元格文字（数字右对齐、文字左对齐，`pop` 让刚敲进去的字轻轻一跳）；正在编辑的格。

### `tint(ctx, L, rg, active)` · `select(ctx, L, rg, { rect, handle })` · `ants(ctx, rect, t)` · `refBox(ctx, rect, color)`
选区淡底（活动格保持白）；选中框 + 右下角填充柄；流动的虚线框（拖动填充的预览）；公式里被引用的格（彩框 + 四角小方块）。

### `cursor(ctx, x, y, { kind, press })`
光标：`arrow` 箭头、`cross` 填充柄十字、`plus` 选格十字；`press` 0..1 为点击时外扩的一圈。

### `card(ctx, o, draw)` · `menu(ctx, { x, y, w, ih, items, sub, pop })` · `tip(ctx, { x, y, text, size, pop })`
白卡片（从锚点回弹弹出）；右键菜单（`hot` 悬停项、`more` 子菜单箭头、`swatch` 色阶小样、`key` 快捷键）；深色提示条。

### `chart(ctx, { x, y, w, h, title, note, values, max, ticks, grow, color, labels, hi, avg, avgLabel, pop })` · `spark(ctx, rect, values, k)`
柱状图卡片（柱子先后长高，`note` 写「示意」，`avg` 画均值虚线）；迷你折线（按 `k` 画出，末端一个圆点）。

### `callout(ctx, { from, x, y, w, h, label, value, unit, pop })`
放大镜：把一个单元格放大成旁边的卡片，两条虚线连回原格。

### `sortPos(from, to, k)` · `typed(text, t, t0, cps)` · `caret(t)` · `fmt(v)` · `letter(c)` · `pop(k)` · `view(ctx, s, v, draw)`
排序换位（每个原始行此刻所在的行位置，行与行错开滑动）；逐字敲入；插入点闪烁；千分位；列标字母；回弹进度；取景。

```js
const S = wk.sheet, K = S.palette;
const L = S.layout({ x: 80, y: 174, head: 46, colHead: 26, rowH: 24, cols: [130, 110, 130], rows: 33 });
S.grid(ctx, L, { sel: { c0: 2, r0: 1, c1: 2, r1: 1 } });
S.text(ctx, L, 0, 0, '日期', { bold: true });
S.editCell(ctx, L, 2, 1, S.typed('=B2*$G$2', t, 1.0, 8), { caret: S.caret(t) });
S.refBox(ctx, L.cell(1, 1), K.ref);
S.select(ctx, L, { c0: 2, r0: 1, c1: 2, r1: 1 });
S.cursor(ctx, x, y, { kind: 'arrow', press: wk.seg(t, 0.6, 0.95) });
```

## 性能要点

- 整张表每帧重画：15 列 × 34 行的网格线用 `fillRect` 画 1 像素细条，比逐条 `stroke` 快。
- 窗口与卡片的投影用 `shadowBlur`，一帧只有几处；不要给每个单元格加投影。
- 字体在 `fillText` 前才设，同一种字连续画时不会重复解析。
