# lineart 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

线稿图解：按进度画出的线 / 折线 / 圆弧、等距投影与立方体、尺寸线、引线标注、剖面排线、箭头、网格、等宽标签；技术图、说明书、信息图共用。

```
lineart 工具包 —— 挂在 wk.line 下。依赖 wk.c2d（canvas2d）。
技术图与图解的共同语言：干净的线按进度画出来、尺寸线、引线标注、剖面排线、箭头、网格、等距投影。
所有函数直接画在传入的 ctx 上（调用方先设好 strokeStyle / lineWidth 或通过参数传入）。
规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。尺寸为实际像素。
```

依赖工具包：canvas2d · 第三方库：无

## API

### `L.path(ctx, pts, o = {})`

折线按进度画出（从第一点到最后一点）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `pts` | `number[][]` |  |
| `[o]` | `{color?:string, width?:number, progress?:number, closed?:boolean, dash?:number[], alpha?:number, cap?:CanvasLineCap}` |  |

返回：`number[]|null` 当前笔尖位置（画到哪），进度为 0 时为 null

### `L.arcPts(cx, cy, r, a0 = 0, a1 = TAU, n = 48, ry = r)`

圆 / 圆弧的点列（a0→a1，顺时针为正）。

### `L.circle(ctx, cx, cy, r, o = {})`

圆按进度画出（从 a0 起）。o 同 L.path。

### `L.rect(ctx, x, y, w, h, o = {})`

矩形按进度画出（左上角起顺时针）。

### `L.arrow(ctx, pts, o = {})`

箭头：线 + 实心三角箭头（箭头在线画完后出现）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `pts` | `number[][]` | 路径（最后一点为箭头尖） |
| `[o]` | `{color?:string, width?:number, head?:number, progress?:number, double?:boolean}` |  |

### `L.label(ctx, text, o)`

文字标签（等宽或无衬线），可按进度逐字出现。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `text` | `string` |  |
| `o` | `{x:number, y:number, size:number, color?:string, family?:string, weight?:string, align?:CanvasTextAlign, baseline?:CanvasTextBaseline, progress?:number, rotate?:number}` |  |

返回：`number` 文字宽度

### `L.dimension(ctx, a, b, o)`

尺寸线：两端界线 + 中间带双箭头的尺寸线 + 数字，按进度画出。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `a` | `number[]` |  |
| `b` | `number[]` | 被标注的两点 |
| `o` | `{offset:number, text:string, size:number, color?:string, width?:number, progress?:number, family?:string}` | offset 尺寸线离开被标注边的距离（正值在左手侧） |

### `L.callout(ctx, from, to, o)`

引线标注：从被标注点出发的折线 + 端点小圆 + 文字（可带编号圆圈）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `from` | `number[]` | 被标注点 |
| `to` | `number[]` | 文字所在的端点 |
| `o` | `{text:string, size:number, color?:string, width?:number, progress?:number, num?:string\|number, family?:string, dot?:boolean}` |  |

### `L.hatch(ctx, poly, o)`

剖面线：多边形内的 45° 平行细线（按进度一根根画出）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `poly` | `number[][]` |  |
| `o` | `{spacing:number, angle?:number, color?:string, width?:number, progress?:number}` |  |

### `L.grid(ctx, o)`

网格背景：细格 + 每 major 格一道粗线。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `o` | `{x:number, y:number, w:number, h:number, step:number, major?:number, color:string, alpha?:number, majorAlpha?:number, width?:number}` |  |

### `L.iso(cam)`

等距投影：世界坐标 (x, y, z)（z 向上）→ 画面坐标。原点 (ox, oy)，单位长度 k 像素。

| 参数 | 类型 | 说明 |
|---|---|---|
| `cam` | `{ox:number, oy:number, k:number}` |  |

返回：`(x:number, y:number, z?:number) => number[]`

### `L.box(ctx, P, o)`

等距立方体：三个可见面（顶、左、右）按给定颜色填充并描边。h 随 grow 0→1 从地面升起。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `P` | `(x:number,y:number,z?:number)=>number[]` | 由 L.iso 得到的投影 |
| `o` | `{x:number, y:number, z?:number, w:number, d:number, h:number, top:string, left:string, right:string, line?:string, width?:number, grow?:number, alpha?:number}` |  |

### `L.shade(hex, k)`

颜色加减明度（#rrggbb, k -1..1）。用于等距体三面的明暗。

### `L.view(ctx, s, v)`

以画内点为中心放大取景（主画布）。

### `L.blendView(a, b, k)`

两个取景之间插值（倍数按对数插值）。

### `L.gearPts(cx, cy, r, z, th, rot = 0)`

齿轮外形点列：z 个齿，外径 r，齿高 th，转角 rot。
