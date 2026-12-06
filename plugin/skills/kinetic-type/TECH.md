# 动态字体 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 逐字动画 | `svg-gsap` 的 `chars`（逐字变换） | 每个字的位置、旋转、缩放、透明度都是进度的函数 |
| 回弹 | `svg-gsap` 的 `backOut` | 落字的弹性 |
| 节拍 | 指数衰减的拍点脉冲 | 画面与配乐同一 BPM |

不需要 WebGL 或第三方库。1080p 一帧约 3–6 ms。

## 积木 API（`scripts/kinetic.js` → `wk.kinetic`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.kinetic.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s)` · `line(ctx, text, { x, y, size, fx, tracking, weight, family, scale, rot })`
底与一行动态字。

### `fx(kind, k, { size, color, accentAt })`
逐字效果，返回 `wk.vg.chars` 的 `each` 函数。

### `pulse(t, bpm, offset)` · `beat(ctx, s, pulse)`
节拍脉冲与节拍条。

```js
const size = 220 * s.u;
wk.kinetic.line(ctx, '慢一点', { x: s.W / 2, y: s.H / 2, size, fx: wk.kinetic.fx('drop', wk.seg(t, 0.3, 1.8), { size, accentAt: [0] }) });
```

## 性能要点

- 每帧几个字，开销极小。
