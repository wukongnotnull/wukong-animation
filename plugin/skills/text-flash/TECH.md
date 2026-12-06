# 文字闪切 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 一拍一卡 | 全片时间 → 拍序的纯函数（`beat`），字卡是普通对象 | 没有任何状态，任意跳帧结果相同；换词就是换数组里的一项 |
| 大字对位 | `measureText` 的墨迹外框（`actualBoundingBox*`） | 撑满、靠边、下划线和划线都按真实墨迹对齐，不受字体行高影响 |
| 空心字 | 先描粗边、再用底色填回字心 | 可变字体笔画有重叠，直接描边会露出内线 |
| 图形 | Canvas 2D 矩形与多边形 | 粗线框、箭头、格子都是几笔 |

只用 Canvas 2D，不需要 WebGL 或第三方库。1080p 一帧 1–3 ms。

## 积木 API（`scripts/flash.js` → `wk.flash`）

主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.flash.palette` · `wk.flash.sizes`
见 STYLE.md「2. 色彩」「3. 文字」。

### `play(ctx, s, cards, { bpm, offset, first, total, meter })`
按拍播放：`cards[0]` 对应全片第 `first` 拍（起拍前的半拍写 `first: -1`），之后每拍一张；数组里的一项写成数组时平分这一拍。`offset` 是第 0 拍的全片时刻（秒），`total` 是角标里的总拍数。返回 `{ i, k, card }`。

### `card(ctx, s, card, info)`
画一张字卡。字卡字段：

| 字段 | 含义 |
|---|---|
| `text` | 这一拍的词 |
| `size` | 字号档名或短边比例，缺省 `full` |
| `at` | 九宫格锚点名（`c l r t b tl tr bl br`，靠边对齐）或 `[x, y]` 比例（居中对齐），缺省 `c` |
| `bg` | 底色：`white`（缺省）/ `black` / `hi` |
| `ink` | 字和图形的颜色，缺省黑底用白、其余用黑；`wordInk` 只改词的颜色 |
| `outline` | 空心字 |
| `invert` | 反相字（压在黑白色块交界上） |
| `rot` | 静止的倾斜角（度） |
| `vertical` | 竖排；缺省竖版里 `big` 以上的多字词自动竖排 |
| `maxW` `maxH` | 词的最大宽、高（画面比例），缺省 0.9 / 0.88 |
| `flash` | 头两帧的底色（如 `'hi'`） |
| `tile` | `{ rows, on, onInk }`：`text` 铺满整屏 |
| `rows` | `{ lines: [['慢','也算'], …], on: [行, 列] }`：整句卡 |
| `marks` | 图形列表 `[[名字, 参数], …]`；参数里写 `under: true` 的画在词下面 |
| `hud` `hudAll` | `hud: false` 去掉角标；`hudAll: true` 小方块全部涂实（收尾） |

### `marks`：`frame` · `box` · `underline` · `strike` · `arrow` · `cells` · `block` · `dot`
参数都可省：`frame { inset, w, color }`、`box { pad, w, color }`、`underline { w, color }`、`strike { rot, w, color }`、`arrow { x, y, len, w, dir, color }`、`cells { n, on, y, h, w, color }`、`block { x, y, w, h, color }`、`dot { x, y, r, color }`。颜色缺省：高亮底用墨色，其余用高亮色（`frame`、`arrow`、`cells` 缺省用墨色）。`cellAt(n, i)` 返回第 `i` 格的中心，给落在格里的词定位。

### `beat(gt, bpm, offset)` · `word(ctx, s, text, {...})` · `tile` · `rows` · `hud`
底层件：拍序与进拍时间；单独画一个词（返回墨迹外框 `{ x, y, w, h, size }`）；铺满；整句；角标。自己拼字卡时用。

```js
// shots/common.js：全片同一张拍网格
wk.film = { bpm: 112.5, offset: 8 / 30, total: 32 };

// shots/s02.js：第 8–13 拍
wk.flash.play(ctx, s, [
  { bg: 'black', text: '想到', size: 'big' },
  { bg: 'black', text: '就', size: 'small', at: 'l', marks: [['arrow', { x: 0.17, len: 0.3, w: 0.035, color: 'hi' }]] },
  { bg: 'black', text: '做', ink: 'hi' },
], { ...wk.film, first: 8 });
```

## 性能要点

- 每帧只画一张卡，开销极小；不需要缓存。
- 拍速取「一拍整数帧」，镜头时长取整数拍，小样（15fps）和正式渲染（30fps）的切换帧才一致。
- 不要用配乐节拍同步点（`beat:N`）驱动换词：冒烟测试不带声轨。用 `shots/common.js` 里的 BPM 常量。
