# 装饰艺术 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 金线沿路径画出 | `lineart` 工具包的 `wk.line.path`（按进度画折线），外面包一层对称展开 | 工具包已有按弧长截断；风格只管从中线向两侧同时画 |
| 金属面 | 线性渐变（暗金—金—亮金—金—暗金），高光斜扫是在渐变里插入一道移动的亮带 | 一个 `CanvasGradient` 就是一块金属，扫光不需要额外的层 |
| 扇形、阶梯、拱门、扇贝、人字纹 | 纯几何：圆弧楔形、折线、半圆 | 对称、可计算，任意跳帧结果一致 |
| 逐层升起 | 每层先画高的再画低的，低的层盖住还没升出来的部分，外加裁剪 | 不需要遮罩层 |
| 转场「扇形揭开」 | 以底边中点为圆心、向两侧张开的扇形裁剪，边上两道亮金线 | 本身就是装饰艺术的母题 |
| 底 | 深蓝绿到墨黑的径向渐变，`wk.c2d.cached` 缓存 | 只画一次 |

不需要 WebGL 或第三方库。960×540 小样一帧约 15–30 ms。

## 积木 API（`scripts/deco.js` → `wk.deco`）

长度参数是调用方坐标里的像素（示范片在 1920×1080 的设计坐标里画，由取景统一缩放；直接画在画面上时乘 `s.u`）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `palette`
`{ ink, teal, deep, gold, light, dark, ivory }`，见 STYLE.md「2. 色彩」。

### `bg(ctx, s)`
深色底（缓存，画在画面坐标里）。每帧第一句。

### `gold(ctx, x0, y0, x1, y1, sweep, soft)` · `metal(ctx, x, y, w, h, sweep, soft)`
金属渐变；`sweep` 0..1 为斜扫高光的位置；`soft` 两头不压暗。

### `line(ctx, pts, { w, progress, color, closed, cap })` · `mirrorLine(ctx, pts, o)`
金线按进度画出；`mirrorLine` 从中点向两头同时画（`pts` 从左到右，中点在中线上）。

### `pinstripes(ctx, { x, y, w, h, gap, w0, progress, color })` · `rays(ctx, { x, y, r0, r1, n, a0, a1, progress, w, color })`
细密平行竖线（从中间一根向两侧、由下往上画出）；放射金线（从中间一条向两侧伸出）。

### `fan(ctx, { x, y, r0, r1, n, a0, a1, open, rings, sweep })`
扇形日出纹：`n` 片楔形从中间逐片展开，单数片金属、双数片深色；外套 `rings` 道同心弧，里面一个金色半圆。

### `frame(ctx, { x, y, w, h, step, gap, progress, w0, color })` · `framePts(x, y, w, h, step)`
带两级阶梯切角的双线边框，从顶边中点向两侧画出、在底边中点会合。

### `chevron(ctx, { x, y, w, h, n, rows, progress, w0, color })` · `chevronColumn(ctx, { x, y, w, h, n, progress, w0 })` · `scallop(ctx, { x, y, w, rows, r, progress, w0, color })`
横向人字纹带、竖向人字纹柱、扇贝纹。

### `tower(ctx, { x, base, tiers, rise, sweep, lit, seed, crown, spire })`
阶梯退台高楼：`tiers` 为自下而上的 `[宽, 高]`，`rise` 0..1 逐层升起；立面竖金线分格，亮窗左右镜像；楼冠小扇与尖塔。

### `arch(ctx, { x, base, w, h, steps, progress, sweep })` · `archPts(x, base, w, h, steps, inset)`
阶梯拱门（三道线，从两侧底部向顶部画出）；`archPts` 给内廓点列作裁剪。

### `fountain(ctx, { x, y, size, t, k, sweep })`
三层金属水碗的喷泉，水柱与水帘是顺着流动的金色虚线；`k` 为水柱伸出多少。

### `title(ctx, text, { x, y, size, narrow, track, progress, sweep, family, weight, color, order })` · `plate(ctx, { x, y, w, h, progress, sweep })`
窄高宽字距的字（横向压到 `narrow` 倍，自下而上升起显现，缺省从中间向两侧）；铭牌（墨黑牌面、双金框、上沿小扇）。

### `fanWipe(ctx, s, k, draw)`
转场「扇形揭开」：先画旧画面，再调用它；`draw()` 画新画面。

```js
const D = wk.deco;
D.bg(ctx, s);
D.fan(ctx, { x: 960, y: 900, r0: 120, r1: 600, n: 15, open: wk.seg(t, 0.9, 2.8), sweep: wk.seg(t, 2.9, 3.8) });
D.mirrorLine(ctx, [[110, 900], [960, 900], [1810, 900]], { w: 3, progress: wk.seg(t, 0.3, 1.3) });
D.frame(ctx, { x: 50, y: 46, w: 1820, h: 988, progress: wk.seg(t, 0.2, 1.8) });
```

## 性能要点

- 每个金属面都新建一个渐变；同一组形体（一把扇、一栋楼）共用一个渐变。
- `tower` 的亮窗用带种子的随机数，每帧重算但结果固定；楼很多时可以把立面缓存起来。
- `fanWipe` 期间新旧两幅都要画，一帧耗时约翻倍。
