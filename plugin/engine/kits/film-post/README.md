# film-post 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

通用后期：调色（黑白、褐色、褪色、冷调）、胶片颗粒、划痕尘点、亮度闪烁、片门抖动、暗角、遮幅、CRT 扫描线与荧光、网点、套色错位、纸纹。

```
film-post 工具包 —— 挂在 wk.post 下。依赖 wk.c2d（canvas2d）。
通用后期：在一帧画完之后叠加的效果——调色（黑白、褐色、褪色）、胶片颗粒、划痕与尘点、
亮度闪烁、片门抖动、暗角、遮幅、扫描线与荧光、网点、套色错位。
用法：镜头 render 的最后调用（颗粒、划痕按帧号 s.frame 选种子，同一帧结果固定）：
  wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.8 });
  wk.post.grain(ctx, s, { amount: 0.25 });
  wk.post.vignette(ctx, s, { amount: 0.5 });
规则：随机性只来自 seed 与帧号；同一帧号同一结果。尺寸为实际像素（参数里另收 s.u 的地方会注明）。
```

依赖工具包：canvas2d · 第三方库：无

## API

### `post.tone(ctx, s, o = {})`

调色：把当前画面整体转成黑白 / 褐色 / 褪色 / 冷调，可调对比度与亮度。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number}` |  |
| `[o]` | `{mode?:'mono'\|'sepia'\|'faded'\|'cool'\|'none', amount?:number, contrast?:number, brightness?:number, saturate?:number}` |  |

### `post.grain(ctx, s, o = {})`

胶片颗粒：每帧不同的细噪点，以 overlay 叠加。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number,frame:number}` |  |
| `[o]` | `{amount?:number, size?:number, seed?:number}` | amount 0..1；size 颗粒大小（1080p 像素） |

### `post.damage(ctx, s, o = {})`

划痕与尘点：每帧随机的几道竖向细划痕和几个尘点 / 毛发（按帧号取种子）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number,frame:number}` |  |
| `[o]` | `{scratches?:number, dust?:number, color?:string, alpha?:number, seed?:number}` | color 默认白（负片划痕）；'#000' 为黑尘 |

### `post.flicker(ctx, s, o = {})`

亮度闪烁：老放映机的明暗起伏（平滑噪声，幅度小）。返回本帧的亮度倍数（也会直接叠加）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,gt:number}` |  |
| `[o]` | `{amount?:number, speed?:number, seed?:number}` | amount 亮度起伏幅度（0.05 约 ±5%） |

返回：`number`

### `post.weave(s, o = {})`

片门抖动：返回本帧的整体偏移 [dx, dy]（像素），在 render 开头 ctx.translate 用。

| 参数 | 类型 | 说明 |
|---|---|---|
| `s` | `{u:number, gt:number}` |  |
| `[o]` | `{amount?:number, seed?:number}` | amount 抖动幅度（1080p 像素） |

返回：`number[]`

### `post.vignette(ctx, s, o = {})`

暗角：四周压暗（圆形渐变）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number}` |  |
| `[o]` | `{amount?:number, color?:string, inner?:number}` | inner 不受影响的中心半径比例 |

### `post.matte(ctx, s, o = {})`

遮幅：上下黑边（宽银幕）或四角圆角片框（老片）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number}` |  |
| `o` | `{ratio?:number, round?:number, color?:string}` | ratio 画面宽高比（如 2.39，给出则加上下黑边）；round 片框圆角半径（1080p 像素） |

### `post.crt(ctx, s, o = {})`

扫描线与荧光：CRT 的水平细线、轻微的整体发光（bloom 近似）与四角压暗。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number}` |  |
| `[o]` | `{lines?:number, glow?:number, spacing?:number}` | lines 扫描线深浅 0..1；glow 发光强度 0..1 |

### `post.halftone(ctx, o)`

网点：把一个形（或整个区域）用规则的圆点网格表现，点的大小随 density(x, y) 0..1 变化。 画在调用方给定的 ctx 上（颜色为 fillStyle）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `o` | `{x:number, y:number, w:number, h:number, step:number, angle?:number, density:(x:number,y:number)=>number, color?:string}` |  |

### `post.misregister(ctx, s, o = {})`

套色错位：把当前画面的红、蓝通道各自偏移一点（印刷或老镜头的色差）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number,u:number}` |  |
| `[o]` | `{dx?:number, dy?:number, alpha?:number}` | 偏移（1080p 像素） |

### `post.paper(ctx, s, o = {})`

纸 / 布底纹叠加：把一张缓存的纸纹以 multiply 叠到整个画面（印刷品质感）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number}` |  |
| `[o]` | `{color?:string, alpha?:number, seed?:number}` |  |
