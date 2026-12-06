# svg-gsap 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

矢量排版与可 seek 时间轴（不引入 gsap）：关键帧轨道、进出场、回弹与弹性缓动、SVG 路径（Path2D）、几何形与形变插值、逐字拆分动画、整行升起与段落换行、网格、遮罩揭示、进度弧、推拉。

```
svg-gsap 工具包 —— 挂在 wk.vg 下。依赖 wk.c2d（canvas2d）。
名字沿用规划，但不引入 gsap：这里自带可 seek 的关键帧轨道（任意时刻直接求值）、文字逐字拆分动画、
SVG 路径（Path2D）、形状变形插值、网格排版与遮罩揭示，供平面排版类风格使用。
规则：所有函数是 t 的纯函数；随机性只来自 seed。尺寸为实际像素。
```

依赖工具包：canvas2d · 第三方库：无

## API

### `vg.track(keys, t)`

回弹缓动（略过头再回来），s 为过冲量。 */ vg.backOut = (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); /** 弹性缓动。 */ vg.elasticOut = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1); function easeOf(e) { if (typeof e === 'function') return e; if (e === 'backOut') return vg.backOut; if (e === 'elasticOut') return vg.elasticOut; return (e && wk.ease[e]) || wk.ease.sineInOut; } /** 关键帧轨道：keys 为 [[时间, 值, 缓动?], …]（时间递增，值为数字或等长数组），返回 t 时刻的值。 缓动写在后一个关键帧上，表示"从上一帧到这一帧"的过渡方式；t 在首尾之外取首尾值。

| 参数 | 类型 | 说明 |
|---|---|---|
| `keys` | `Array<[number, number\|number[], (string\|Function)?]>` |  |
| `t` | `number` |  |

返回：`number|number[]`

### `vg.inOut(t, inAt, outAt = Infinity, dur = 0.5, ease)`

进出场：在 [inAt, inAt + dur] 进场（0→1），在 [outAt, outAt + dur] 退场（1→0）。返回 0..1。

| 参数 | 类型 | 说明 |
|---|---|---|
| `t` | `number` |  |
| `inAt` | `number` |  |
| `[outAt=Infinity]` | `number` |  |
| `[dur=0.5]` | `number` |  |
| `[ease]` | `string\|Function` |  |

### `vg.path(d)`

SVG 路径字符串 → Path2D（缓存）。

### `vg.draw(ctx, shape, o = {})`

画一个形：Path2D 或点列，可填色、描边，可平移旋转缩放（围绕 origin）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `shape` | `Path2D\|number[][]` |  |
| `o` | `{fill?:string, stroke?:string, width?:number, x?:number, y?:number, rot?:number, scale?:number\|number[], origin?:number[], alpha?:number, blend?:GlobalCompositeOperation, dash?:number[]}` |  |

### `vg.polyPath(pts, closed = true)`

点列 → Path2D。

### `vg.resample(pts, n, closed = true)`

常用几何形的点列：正多边形（n 边）、星形（n 角，内径比 inner）。 */ vg.ngon = (cx, cy, r, n, rot = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [cx + Math.cos(rot + (i / n) * TAU) * r, cy + Math.sin(rot + (i / n) * TAU) * r]); vg.star = (cx, cy, r, n, inner = 0.45, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const rr = i % 2 ? r * inner : r; const a = rot + (i / (n * 2)) * TAU; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }); /** 把点列按弧长重采样成 n 个点（闭合）。用于不同形之间的变形。

### `vg.morph(a, b, k, n = 96)`

圆的点列。 */ vg.circlePts = (cx, cy, r, n = 64) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU - Math.PI / 2) * r, cy + Math.sin((i / n) * TAU - Math.PI / 2) * r]); /** 形变：两个点列（会各自重采样到 n 点，并对齐起点）按 k 插值。

| 参数 | 类型 | 说明 |
|---|---|---|
| `a` | `number[][]` |  |
| `b` | `number[][]` |  |
| `k` | `number` |  |
| `[n=96]` | `number` |  |

### `vg.measure(ctx, text, family, size, weight)`

字体字符串。 */ vg.font = (family, size, weight = '') => wk.font(family, Math.round(size), weight); /** 量文字宽度。

### `vg.chars(ctx, text, o)`

逐字排版动画：把一行文字拆成字，each(i, ch, n) 返回每个字的变换 { dx, dy, rot, scale, alpha, color, skip }。 字按自然字距排好（align 决定整行对齐），变换围绕每个字的中心。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `text` | `string` |  |
| `o` | `{x:number, y:number, size:number, family?:string, weight?:string, color?:string, align?:'left'\|'center'\|'right', tracking?:number, each?:(i:number, ch:string, n:number)=>object, baseline?:CanvasTextBaseline}` |  |

返回：`{x:number, w:number, boxes:{x:number,w:number,ch:string}[]}`

### `vg.line(ctx, text, o)`

文字整行：一次画出，可遮罩揭示（从下往上升起，常见的排版进场）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `text` | `string` |  |
| `o` | `{x:number, y:number, size:number, family?:string, weight?:string, color?:string, align?:CanvasTextAlign, rise?:number, alpha?:number, tracking?:number}` | rise 0..1：行内文字从行框下方升到位（被行框裁切） |

### `vg.paragraph(ctx, text, o)`

多行段落：按宽度自动换行（中文逐字、英文按词），逐行升起。返回最后一行的基线 y。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `text` | `string` |  |
| `o` | `{x:number, y:number, w:number, size:number, lead?:number, family?:string, weight?:string, color?:string, progress?:number}` |  |

### `vg.grid(W, H, o)`

网格：把版面分成 cols 栏 × rows 行（带外边距与栏间距），返回取格函数 cell(c, r, cw?, rh?) → {x, y, w, h}。

| 参数 | 类型 | 说明 |
|---|---|---|
| `W` | `number` |  |
| `H` | `number` |  |
| `o` | `{cols:number, rows:number, margin:number, gutter:number}` |  |

### `vg.reveal(ctx, r, k, dir, draw)`

遮罩揭示：只在矩形里、按方向 dir（'right' | 'left' | 'up' | 'down'）随 k 展开的部分执行 draw。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `r` | `{x:number,y:number,w:number,h:number}` |  |
| `k` | `number` |  |
| `dir` | `string` |  |
| `draw` | `(ctx:CanvasRenderingContext2D)=>void` |  |

### `vg.arc(ctx, cx, cy, r, k, o = {})`

圆弧环（进度弧）：从 a0 开始画 k 圈。

### `vg.view(ctx, s, v)`

以画内点为中心推拉（主画布）。
