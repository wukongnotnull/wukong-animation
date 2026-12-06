# wetmedia 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

湿画材（水彩、淡彩）：冷压水彩纸、带水迹边与颗粒沉淀的透明晕染、渐变平涂、水花回流、洒点；颜色以 multiply 层层罩染。

```
wetmedia 工具包 —— 挂在 wk.wet 下。依赖 wk.c2d（canvas2d）。
水彩的三个特征：透明（一层层 multiply 罩上去）、水迹边（颜料被水推到边缘积成一圈深色）、
颗粒沉淀（颜料沉进纸纹凹处）。wash 一次画一块颜色，带这三样；progress 让颜色从一点洇开。
规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。尺寸为实际像素。
```

依赖工具包：canvas2d · 第三方库：无

## API

### `wet.paper(ctx, s, o = {})`

冷压水彩纸（缓存）：暖白底、柔和的凹凸纹（左上受光）、极淡的暗角。每帧第一句。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number}` |  |
| `[o]` | `{color?:string, seed?:number, relief?:number}` | relief 凹凸明显程度 0..1 |

### `wet.wobble(pts, amount, seed = 1)`

把多边形边缘按噪声推出不规则的水边（纯函数）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `pts` | `number[][]` |  |
| `amount` | `number` | 推出幅度（像素） |
| `[seed=1]` | `number` |  |

返回：`number[][]`

### `wet.wash(ctx, s, poly, o)`

一块水彩晕染。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number}` |  |
| `poly` | `number[][]` | 形（多边形点，会被推出不规则水边） |
| `o` | `object` |  |
| `o.color` | `string` |  |
| `[o.alpha=0.55]` | `number` | 透明度（层层罩染时用 0.3–0.6） |
| `[o.color2]` | `string` | 第二种颜色：从 o.from 向外由 color 过渡到 color2（湿中湿的混色） |
| `[o.edge=0.5]` | `number` | 水迹边深浅 0..1 |
| `[o.wobble=6]` | `number` | 水边不规则幅度（像素） |
| `[o.soft=1.5]` | `number` | 边缘柔化（像素；湿画法取 8–20） |
| `[o.granulate=0.35]` | `number` | 颗粒沉淀 0..1 |
| `[o.progress=1]` | `number` | 从 o.from 洇开的进度 |
| `[o.from]` | `number[]` | 洇开的起点 [x, y]，默认形的中心 |
| `[o.view]` | `(g:CanvasRenderingContext2D)=>void` | 取景变换 |
| `[o.seed=1]` | `number` |  |

### `wet.gradient(ctx, s, o)`

渐变平涂：一个矩形区域从上到下由 colors[0] 过渡到 colors[1]（天空、水面），边缘湿润柔和。 progress 从上往下刷下来；exclude 是要留白的多边形（不刷到的地方，如灯塔、礁石）

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `object` |  |
| `o` | `{x:number, y:number, w:number, h:number, colors:string[], alpha?:number, progress?:number, view?:Function, seed?:number, exclude?:number[][][]}` |  |

### `wet.bloom(ctx, s, o)`

回流水花：未干的颜色里又滴进水，推出一圈带深边的浅色花边（"菜花边"）。画在主画布上。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `object` |  |
| `o` | `{x:number, y:number, r:number, color:string, progress?:number, view?:Function, seed?:number}` |  |

### `wet.splatter(ctx, s, o)`

洒点：一把飞溅的小色点（固定位置，progress 控制出现多少）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `object` |  |
| `o` | `{x:number, y:number, r:number, color:string, n?:number, size?:number, progress?:number, view?:Function, seed?:number}` |  |

### `wet.view(s, v)`

以画内点为中心放大取景的变换函数（传给 wash / gradient 的 view，也可直接作用于主画布）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `s` | `{W:number,H:number}` |  |
| `v` | `{cx:number, cy:number, zoom:number}` |  |

### `wet.blendView(a, b, k)`

两个取景之间插值（倍数按对数插值）。
