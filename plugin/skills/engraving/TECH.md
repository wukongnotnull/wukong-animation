# 铜版雕线 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 线随明暗变粗细 | 每根线按固定步长分段，每段按明暗函数分到 6 档线宽之一，同一档合成一条路径一次描边 | 几万个小段一帧只描 7 次；看上去是连续的粗细变化 |
| 线随形走 | 线族生成器（平行、同心、放射、鼓起、两边之间）+ 形的裁剪路径 | 线的走向与形的外廓分开描述，换一个形只换线族 |
| 明暗 | `tone(x, y) → 0..1` 的函数（圆环、圆柱、平圆片各有现成的） | 不需要三维，光的方向固定在 `wk.engrave.light` |
| 交叉排线 | 第二、第三层线族只在明暗超过阈值处刻 | 和真的铜版一样：暗部是多刻几遍 |
| 由疏到密 | 一族线按位反转序依次出现 | 先隔很远刻几根，再不断在中间加线 |
| 换景别、齿轮外形 | `lineart` 的 `view` / `blendView` / `gearPts` / `arcPts` | 已有，直接用 |

不需要 WebGL 或第三方库。1080p 一帧约 40–80 ms（示范片全景时约 6 万个线段）。

## 积木 API（`scripts/engrave.js` → `wk.engrave`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/lineart/README.md`。

### `wk.engrave.palette` · `wk.engrave.light`
`{ paper, ink, faint }`，见 STYLE.md「2. 色彩」；`light` 是指向光源的方向 `[x, y, z]`（左上偏前）。

### `paper(ctx, s)` · `plateMark(g, x, y, w, h, u)`
纸（缓存，不随取景动，每帧第一句）；版痕（画在取景变换里）。

### 线族：`parallel(x, y, w, h, angle, spacing)` · `rings(cx, cy, r0, r1, spacing, a0, a1, ry)` · `radial(cx, cy, r0, r1, n, a0, a1)` · `bowed(x, y, w, h, spacing, bend)` · `between(a, b, n)`
各返回一组折线 `number[][][]`。`between` 在两条边线之间插 `n` 根。线族与时间无关，按画面尺寸算一次缓存起来。

### 形：`path(...polys)` · `circle(cx, cy, r, n, ry)`
点列 → `Path2D`（多个点列配合 `rule: 'evenodd'` 挖洞）；圆的点列（顺时针）。

### 明暗函数：`torusTone(cx, cy, r0, r1)` · `cylTone(x0, x1)` · `discTone(cx, cy, r, base, grad, rim)`
鼓起的圆环、竖直圆柱、平的圆片。也可以自己写 `(x, y) => 0..1`。

### `shade(g, { clip, rule, layers, tone, width, step, dots, floor, cuts, progress, order })`
给一个形上明暗。`layers` 是一到三层线族；`width: [最细, 最粗]`；`step` 分段长度（建议 `4 * s.u`）；`dots` 以下断成点、`floor` 以下留白；`cuts` 为叠第二、第三层的明暗阈值（缺省 `[0.45, 0.72]`）；`order: 'seq'` 时挨着刻而不是由疏到密。

### `lines(g, lines, { tone, width, step, dots, floor, progress, order, color })`
只刻一族线（`shade` 内部用它）。

### `outline(g, pts, { width, progress, closed, swell, color })`
轮廓线。`swell > 0` 时背光一侧加粗，点列须为顺时针。

```js
const E = wk.engrave, u = s.u;
const out = E.circle(cx, cy, R, 140), inn = E.circle(cx, cy, 0.86 * R, 120);
E.shade(ctx, {
  clip: E.path(out, inn), rule: 'evenodd',                              // 只刻在环上
  layers: [E.rings(cx, cy, 0.87 * R, R, 3.3 * u), E.radial(cx, cy, 0.86 * R, R, 280)], // 同心线 + 放射的交叉线
  tone: E.torusTone(cx, cy, 0.86 * R, R), width: [0.7 * u, 2.5 * u], step: 4 * u, progress: k,
});
E.outline(ctx, out, { width: 1.8 * u, closed: true, swell: 1, progress: k0 });
```

### `numeral(g, str, { x, y, size, rot, progress })`
由 I、V、X 组成的罗马数字，`(x, y)` 为中心。

### `text(g, text, { x, y, size, align, progress, italic, spacing })` · `frame(g, x, y, w, h, { u, progress })` · `leader(g, from, to, letter, { size, u, progress })`
图注与图号、双线边框、引线与字母。

## 性能要点

- 线族、形的点列、明暗函数都只依赖画面尺寸，缓存起来（示范片的 `build`）；每帧只做分段和描边。
- `step` 不要小于 `3 * s.u`；线距不要小于 `3 * s.u`（再密小样里会糊成灰）。
- 会转的部件：线族与明暗不动，只转裁剪路径和外廓点列。
- 被别的形盖住的部分用 `evenodd` 裁剪挖掉，不要靠后画的形去"盖"（雕线是透明的，盖不住）。
