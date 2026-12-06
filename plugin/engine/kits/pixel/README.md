# pixel 工具包 · v0.1.0

> 本文件由 `tools/build-docs.mjs` 从 `index.js` 的 JSDoc 生成，请勿手改。

像素类：低分辨率缓冲、最近邻整数倍放大（可推拉）、限色调色板与有序抖动、1-bit 抖动、Bresenham 线与圆、字符画精灵、5×7 点阵字、中文硬边像素字、像素对话框、帧动画选帧。

```
pixel 工具包 —— 挂在 wk.px 下。依赖 wk.c2d（canvas2d）。
像素画的做法：先在一张低分辨率画布（如 320×180）上画，所有坐标取整；可把整张缓冲限色到调色板
（可选有序抖动）；最后用最近邻整数倍放大到成片尺寸。另带 5×7 点阵字、精灵图（字符画）与 Bresenham 线。
规则：随机性只来自 seed；所有函数是 t 的纯函数。坐标单位是"像素格"（低分辨率坐标）。
```

依赖工具包：canvas2d · 第三方库：无

## API

### `px.buffer(w, h, bg, key = '')`

取一张低分辨率缓冲（按尺寸与 key 复用），清成 bg（不给 bg 则透明）。 需要同尺寸的第二张（如屏幕层的对话框、界面）时传不同的 key。

| 参数 | 类型 | 说明 |
|---|---|---|
| `w` | `number` |  |
| `h` | `number` |  |
| `[bg]` | `string` |  |
| `[key]` | `string` |  |

返回：`{canvas:HTMLCanvasElement, ctx:CanvasRenderingContext2D, w:number, h:number}`

### `px.present(ctx, s, buf, o = {})`

把缓冲最近邻放大到成片画布：整数倍优先，居中，空余处填 bg。

| 参数 | 类型 | 说明 |
|---|---|---|
| `ctx` | `CanvasRenderingContext2D` |  |
| `s` | `{W:number,H:number}` |  |
| `buf` | `{canvas:HTMLCanvasElement, w:number, h:number}` |  |
| `[o]` | `{bg?:string, integer?:boolean, view?:{cx:number, cy:number, zoom:number}, overlay?:boolean}` | view 以缓冲坐标为中心放大（推拉），放大后仍是硬像素；overlay 为 true 时不填底色（叠加屏幕层） |

### `px.quantize(buf, palette, o = {})`

#rrggbb → [r, g, b]。 */ px.rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5); /** 限色：把缓冲里每个像素换成调色板里最近的颜色；dither > 0 时先加 4×4 有序抖动（Bayer）。 透明像素保持透明。缓冲很小，逐像素处理代价低。

| 参数 | 类型 | 说明 |
|---|---|---|
| `buf` | `{ctx:CanvasRenderingContext2D, w:number, h:number}` |  |
| `palette` | `string[]` |  |
| `[o]` | `{dither?:number}` | dither 抖动强度（0..1，约等于调色板相邻色差的比例） |

### `px.onebit(buf, o = {})`

1-bit 抖动：按亮度与 Bayer 阈值把每个像素变成 dark / light 两色之一。

| 参数 | 类型 | 说明 |
|---|---|---|
| `buf` | `{ctx:CanvasRenderingContext2D, w:number, h:number}` |  |
| `[o]` | `{dark?:string, light?:string, bias?:number}` | bias 整体亮度偏移（-0.5..0.5） |

### `px.rect(g, x, y, w, h, color)`

实心矩形（坐标取整）。

### `px.line(g, x0, y0, x1, y1, color)`

Bresenham 直线（一格宽，无抗锯齿）。

### `px.disc(g, cx, cy, r, color)`

实心圆（按格判断，无抗锯齿）。

### `px.sprite(g, rows, colors, x, y, o = {})`

精灵图：用字符画写的小图，每个字符对应 colors 里的一种颜色（'.' 或空格为透明）。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `rows` | `string[]` | 例如 ['..aa..', '.abba.'] |
| `colors` | `Record<string,string>` | 例如 { a: '#000', b: '#f00' } |
| `x` | `number` |  |
| `y` | `number` | 左上角 |
| `[o]` | `{flip?:boolean, scale?:number}` |  |

### `px.text(g, text, x, y, o)`

点阵字：5×7 像素字（每字占 6 格宽），只支持大写字母、数字与常用符号；其他字符跳过。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `text` | `string` |  |
| `x` | `number` |  |
| `y` | `number` | 左上角 |
| `o` | `{color:string, scale?:number, shadow?:string, align?:'left'\|'center'\|'right', count?:number}` | count 只画前几个字（逐字出现） |

返回：`number` 文字宽度（格）

### `px.cjk(g, text, x, y, o)`

中文像素字：在缓冲上用小字号画中文，再按阈值把半透明边缘变成硬边（像素字体的近似）。 画在一张临时小画布上，避免影响缓冲里已有内容。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `text` | `string` |  |
| `x` | `number` |  |
| `y` | `number` | 左上角 |
| `o` | `{size:number, color:string, family?:string, align?:'left'\|'center'\|'right', shadow?:string, count?:number}` |  |

### `px.box(g, x, y, w, h, o)`

对话框：像素边框的矩形框（双线边、圆角一格），内底色。

| 参数 | 类型 | 说明 |
|---|---|---|
| `g` | `CanvasRenderingContext2D` |  |
| `x` | `number` |  |
| `y` | `number` |  |
| `w` | `number` |  |
| `h` | `number` |  |
| `o` | `{bg:string, border:string, inner?:string}` |  |
