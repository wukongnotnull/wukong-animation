# d3 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

D3 画布助手：比例尺、曲线、地图投影直接用 d3；补上路径记录与按长度生长、填充、画布坐标轴、数字滚动、程序生成的示意陆地。依赖 d3（UMD）。

```
d3 工具包 —— 挂在 wk.d3 下。依赖 d3（引擎依赖，UMD 构建在工具包之前加载，脚本顶层就能用）。
在 2D 画布上用 d3：比例尺、曲线、地图投影直接用 d3 本身（wk.d3.lib()）；这里补上逐帧动画需要的东西——
把 d3 生成的路径记录成折线、按长度画出一部分（线条生长）、画布坐标轴、程序生成的示意陆地、数字滚动。
规则：所有函数是 t 的纯函数；随机性只来自 seed；尺寸为实际像素（参数里另收 s.u 的地方会注明）。
```

依赖工具包：无 · 第三方库：d3

## API

### `d3k.lib()`

d3 命名空间（等同 import * as d3 from 'd3'）。

返回：`object`

### `d3k.record(draw, steps = 12)`

记录路径：把 d3 生成器（line、area、geoPath 等，接受 context 的那种）画出的路径记录成折线段列表。 贝塞尔曲线按 steps 段拆成折线。返回 [[x, y], …] 的数组（每次 moveTo 开始一段）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `draw` | `(ctx:object)=>void` | 用传入的 context 画路径，如 (c) => d3.line().context(c)(data) |
| `[steps]` | `number` | 每段曲线拆成几段 |

返回：`number[][][]`

### `d3k.length(pts)`

折线总长。

| 参数 | 类型 | 说明 |
|---|---|---|
| `pts` | `number[][]` |  |

返回：`number`

### `d3k.at(pts, k)`

沿折线走到 k（0..1）处的点与方向角。

| 参数 | 类型 | 说明 |
|---|---|---|
| `pts` | `number[][]` |  |
| `k` | `number` |  |

返回：`{x:number, y:number, angle:number}`

### `d3k.stroke(ctx, pts, k, o = {})`

画出折线的前 k（0..1）部分（线条生长）。返回笔头所在点。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `pts` | `number[][]` |  |
| `k` | `number` |  |
| `[o]` | `{color?:string, width?:number, dash?:number[], cap?:string, alpha?:number}` |  |

返回：`{x:number, y:number, angle:number}`

### `d3k.fill(ctx, subs, o = {})`

用记录下来的折线段填充（面积图、陆地）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `subs` | `number[][][]` |  |
| `[o]` | `{fill?:string, stroke?:string, width?:number, alpha?:number, rule?:'nonzero'\|'evenodd'}` | rule 填充规则（带洞的形状用 evenodd） |

### `d3k.axis(ctx, scale, o)`

画布坐标轴：沿 bottom（横轴，画在 y 处）或 left（竖轴，画在 x 处）画轴线、刻度与标签，可带网格线。 k（0..1）控制刻度依次出现。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `scale` | `object` | d3 比例尺 |
| `o` | `{orient?:'bottom'\|'left', at:number, ticks?:number\|Array, format?:(v:any)=>string, color?:string, grid?:number, size?:number, font?:string, k?:number, tick?:number}` | grid 网格线长度（像素，0 不画）；size 字号（像素） |

### `d3k.count(to, k, o = {})`

数字滚动：从 from 滚到 to，k 0..1，按 d3.format 的格式说明输出字符串（如 ',.0f'、'.1%'）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `to` | `number` |  |
| `k` | `number` |  |
| `[o]` | `{from?:number, format?:string}` |  |

返回：`string`

### `d3k.land(o = {})`

示意陆地：在经纬度范围内按噪声生成几块不规则陆地，返回 GeoJSON FeatureCollection（可直接交给 d3.geoPath）。 地形是程序生成的示意，不对应任何真实地点。

| 参数 | 类型 | 说明 |
|---|---|---|
| `[o]` | `{seed?:number, lon?:number[], lat?:number[], n?:number, size?:number}` | lon / lat 范围；n 块数；size 平均半径（度） |

返回：`object`
