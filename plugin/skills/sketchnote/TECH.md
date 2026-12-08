# 视觉笔记 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 粗细稳定的手画线 | 折线细分后加 1D 噪声起伏，Catmull-Rom 平滑，按弧长截断 | 勾线笔没有压力变化，不需要 `drymedia` 的颗粒与收尖；转角自然略圆 |
| 线头出头 | 每一笔两端沿走向延长几像素；容器框四边分四笔 | 最能认出"手画"的特征 |
| 荧光笔 | 半透明色块 multiply 叠色，位置相对线稿错开，几道之间留重叠的深痕 | 黑线始终在上，先线后色只是动画顺序 |
| 点阵纸 | 每帧在取景变换里画可见范围内的点 | 推近后点不发虚；点数随放大减少 |
| 换景别 | `view` 取景变换 | 整页是矢量绘制，放大不失真 |

只用 `canvas2d` 工具包（离屏缓存与路径平滑）。不需要 WebGL 或第三方库。1080p 一帧约 5–15 ms。

## 积木 API（`scripts/sketchnote.js` → `wk.sketchnote`）

长度参数都是已乘 `s.u` 的像素；每个函数的参数对象里带 `u: s.u`（线宽、出头长度的缺省值按它算）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。除 `page` 外，所有部件都画在取景变换之内。

```js
const N = wk.sketchnote, u = s.u, v = { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
N.page(ctx, s, v);
ctx.save();
N.view(ctx, s, v);
N.box(ctx, x, y, w, h, { u, progress: k1 });
N.bullet(ctx, 1, { x: x + 26 * u, y: y + 24 * u, r: 32 * u, u, progress: k2 });
N.hl(ctx, x + 68 * u, y + 36 * u, N.measure(ctx, '固定时间', 56 * u) + 22 * u, 50 * u, { u, progress: k4 });
N.write(ctx, '固定时间', { x: x + 78 * u, y: y + 76 * u, size: 56 * u, bold: true, progress: k3 });
N.icon.clock(ctx, { x: x + w / 2, y: y + h * 0.53, r: 90 * u, u, progress: k5, fill: k6 });
ctx.restore();
```

### `palette`
`{ paper, dot, ink, yellow, cyan, gray }`，见 STYLE.md「2. 色彩」。

### 纸与取景：`page(ctx, s, v, { step, dots })` · `view(ctx, s, v)` · `blendView(a, b, k)`
`v` 是 `{ cx, cy, zoom }`。`page` 自己套取景画点阵，不要放进 `view` 之后。

### 线：`pen(ctx, pts, o)` · `circle(ctx, x, y, rx, ry, o)` · `box(ctx, x, y, w, h, o)` · `arc(...)` · `crescent(x, y, r, rot, d)`
`pen` 的 `o`：`u`、`width`（缺省 5u）、`color`、`progress`、`over`（两端出头，1080p 像素）、`wobble`、`curve`（点列本身是曲线）、`close`、`seed`；返回笔尖位置。`arc` 与 `crescent` 只返回点列。

### 荧光笔：`hl(ctx, x, y, w, h, o)` · `tint(ctx, poly, o)` · `shadow(ctx, x, y, w, h, o)` · `check(ctx, o)`
`o` 共有 `u`、`color`、`progress`；`hl` 另收 `nib`（笔头宽）；`tint` 另收 `dx`、`dy`（错位，1080p 像素）、`holes`（不铺色的形状）；`shadow` 另收 `d`（宽度）。

### 文字：`write(ctx, text, { x, y, size, color, bold, align, track, progress })` · `measure(ctx, text, size, track)`
`y` 为基线；`bold` 为 `true` 或描边宽度（相对字号）。

### 部件：`banner(ctx, o)` · `bullet(ctx, n, o)` · `arrow(ctx, pts, o)` · `bubble(ctx, o)` · `burst(ctx, o)` · `star(ctx, o)` · `wavy(ctx, o)`
- `banner`：`{ x, y, w, h, u, color, progress, fill }`，`x, y, w, h` 是中间带子，`fill` 是荧光色进度。
- `bullet`：`{ x, y, r, u, progress }`。
- `arrow`：最后一点是箭头尖；`{ u, width, head, curve, progress }`。
- `bubble`：`{ x, y, w, h, tail: [x, y], u, progress }`。

### 人：`man(ctx, { x, y, h, u, pose, mood, progress })` · `face(ctx, o)` · `poses`
`x, y` 是脚底中点；`pose` 里的坐标以身高为单位，可照 `poses.stand` 的字段自己写新姿势。

### 图标：`icon.clock` · `icon.phone` · `icon.window` · `icon.moon` · `icon.sun` · `icon.bed`
统一参数 `{ x, y, r, u, progress, fill, seed }`（`progress` 线稿、`fill` 荧光色）；`bed` 是 `{ x, y, w, … }`（左端、地面、床长），`sun` 的 `y` 是地平线。

## 性能要点

- 全部是矢量路径，没有离屏合成；一页几十个部件每帧重画即可。
- `tint` 每次调用新建裁切路径，一帧几十次没有问题；上百次时把形状合并。
- 点阵只画可见范围：整页约 1300 个点，推近后更少。
