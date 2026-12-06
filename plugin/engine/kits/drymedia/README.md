# drymedia 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

干性画材：纸面齿纹、带颗粒的笔触（铅笔 / 炭笔 / 粉笔 / 蜡笔）、排线、涂抹、擦亮；一组笔触在同一层上画完再统一上纹理叠到画面。

```
drymedia 工具包 —— 挂在 wk.dry 下。依赖 wk.c2d（canvas2d）。
干性画材（铅笔、炭笔、粉笔、蜡笔）的共同点：笔触落在有"齿"的纸面上，凸起处吃色、凹处留白。
用法：一组笔触画在同一张离屏层上，画完统一挖掉纸齿、再按混合模式叠到画面：
  wk.dry.paint(ctx, s, { grain: 0.5, blend: 'multiply' }, (g) => {
    wk.dry.line(g, pts, { width: 2 * s.u, color: '#333' });
    wk.dry.hatch(g, poly, { angle: 0.8, spacing: 7 * s.u, width: 1.4 * s.u, color: '#444' });
  });
规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。
```

依赖工具包：canvas2d · 第三方库：无

## API

### `dry.tooth(w, h, o = {})`

纸齿纹理（缓存）：白色 + alpha 表示"凹处"，alpha 越大越不吃色。

| 参数 | 类型 | 说明 |
|---|---|---|
| `w` | `number` |  |
| `h` | `number` |  |
| `[o]` | `{scale?: number, seed?: number, streak?: number}` | scale 齿的粗细（像素），streak 0..1 纹理拉长成横向纤维的程度 |

返回：`HTMLCanvasElement`

### `dry.surface(ctx, s, o)`

画纸 / 画板背景（缓存）：底色 + 齿纹明暗 + 可选四边暗角。每帧第一句。 tooth 齿纹在背景上的可见度 0..1；toothColor 齿纹颜色（深色纸用浅色）

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number}` |  |
| `o` | `{color:string, tooth?:number, toothColor?:string, scale?:number, vignette?:number, seed?:number}` |  |

### `dry.paint(ctx, s, o, draw)`

画一组干性笔触：draw(g) 在离屏层上画，画完挖掉纸齿，再按 blend 叠到 ctx。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number}` |  |
| `o` | `object` |  |
| `[o.grain=0.5]` | `number` | 纸齿挖掉的强度 0..1（越大越"干"、颗粒越粗） |
| `[o.scale=2]` | `number` | 纸齿粗细（1080p 像素） |
| `[o.blend='multiply']` | `string` | 深色画材用 multiply；浅色画材在深底上用 'source-over' 或 'screen' |
| `[o.alpha=1]` | `number` |  |
| `[o.view]` | `(g:CanvasRenderingContext2D)=>void` | 取景变换（作用在 g 上） |
| `[o.seed=1]` | `number` |  |
| `draw` | `(g:CanvasRenderingContext2D)=>void` |  |

### `dry.line(g, pts, o)`

一根手绘线：沿路径画 passes 道略错开的细线（像笔尖来回走），线宽随压力起伏、两端收尖，按 progress 画出。 画在 dry.paint 的回调里。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `pts` | `number[][]` | 控制点（会被平滑） |
| `o` | `object` |  |
| `o.width` | `number` | 线宽（像素） |
| `o.color` | `string` |  |
| `[o.alpha=0.85]` | `number` |  |
| `[o.progress=1]` | `number` |  |
| `[o.passes=2]` | `number` | 叠几道 |
| `[o.wobble=0.6]` | `number` | 手抖幅度（像素，相对线宽） |
| `[o.taper=[0.15,0.25]` | `number[]` | ] 起笔 / 收笔收尖的长度比例 |
| `[o.seed=1]` | `number` |  |

### `dry.hatch(g, shape, o)`

排线：在多边形内画一组平行短线（可交叉），按 progress 一根根画出。画在 dry.paint 的回调里。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `shape` | `number[][]\|Path2D` | 多边形点或路径 |
| `o` | `object` |  |
| `o.angle` | `number` | 排线方向（弧度） |
| `o.spacing` | `number` | 线距（像素） |
| `o.width` | `number` | 线宽（像素） |
| `o.color` | `string` |  |
| `[o.alpha=0.7]` | `number` |  |
| `[o.progress=1]` | `number` |  |
| `[o.cross=0]` | `number` | 交叉排线的比例 0..1（第二层，与第一层成约 70°） |
| `[o.bounds]` | `number[]` | [x, y, w, h] 排线覆盖范围，默认按多边形算 |
| `[o.seed=1]` | `number` |  |

### `dry.smudge(g, shape, o)`

涂抹：多边形内一片柔边的色块（手指揉开的石墨、炭粉、粉笔灰）。画在 dry.paint 的回调里。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `shape` | `number[][]\|Path2D` |  |
| `o` | `{color:string, alpha?:number, blur?:number, progress?:number}` | blur 柔边半径（像素） |

### `dry.scribble(g, poly, o)`

涂色：在多边形内来回之字形地涂（蜡笔、彩铅填色），按 progress 从一端涂到另一端。画在 dry.paint 的回调里。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `poly` | `number[][]` |  |
| `o` | `object` |  |
| `o.color` | `string` |  |
| `o.width` | `number` | 笔宽（像素） |
| `[o.angle=0.5]` | `number` | 涂的方向（弧度） |
| `[o.spacing]` | `number` | 来回间距，默认 width × 0.8 |
| `[o.alpha=0.85]` | `number` |  |
| `[o.progress=1]` | `number` |  |
| `[o.seed=1]` | `number` |  |

### `dry.ellipsePts(cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 40)`

多边形 → Path2D（经过平滑）。 */ function polyPath(pts) { const p = new Path2D(); const sm = C.smoothPath([...pts, pts[0], pts[1]], 3).pts; sm.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; } dry.polyPath = polyPath; function bbox(pts) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1 - x0, y1 - y0]; } dry.bbox = bbox; /** 椭圆的点列（画杯口、瓶身等），可只取一段弧。

| 参数 | 类型 | 说明 |
|---|---|---|
| `cx` | `number` |  |
| `cy` | `number` |  |
| `rx` | `number` |  |
| `ry` | `number` |  |
| `[a0=0]` | `number` |  |
| `[a1=2π]` | `number` |  |
| `[n=40]` | `number` |  |

返回：`number[][]`

### `dry.view(s, v)`

以画内点为中心放大取景的变换函数（传给 dry.paint 的 view，也可直接作用于主画布）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `s` | `{W:number,H:number}` |  |
| `v` | `{cx:number, cy:number, zoom:number}` |  |

返回：`(g:CanvasRenderingContext2D)=>void`

### `dry.blendView(a, b, k)`

两个取景之间插值（倍数按对数插值，推拉速度均匀）。
