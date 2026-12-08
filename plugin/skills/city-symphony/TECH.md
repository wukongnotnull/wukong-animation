# 城市交响曲 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 胶片质感 | `film-post`：mono + 轻 sepia、对比、颗粒、划痕尘点、平滑闪烁、片门抖动、暗角、圆角片门 | 与其他老片风格共用，参数压低以守住光敏安全 |
| 节拍 | `step`（拍点上用一小段时间走完一步，其余时间停住）与 `pulse` | 机械节律感来自「动—停」；都是全片时间的纯函数 |
| 城市物件 | Canvas 矢量：齿轮、车轮连杆、脚步、传送带冲压、卷帘、钟、烟囱、桁架桥 | 几何化的物件正适合代码；不需要素材 |
| 多格分屏 | `grid` 裁切每格后各画各的 | 格缝宽度可动画（分格转场） |
| 叠印 | 另一层画进新建离屏层，再以 `screen` / `multiply` 合成 | 两次曝光的观感；每次新建离屏层（canvas2d 说明：复用画布在 Chromium 会偶发残影） |

不需要 WebGL 或第三方库。1080p 一帧约 25–45 ms（四格分屏或叠印时多一次整幅合成）。

## 积木 API（`scripts/citysym.js` → `wk.citysym`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.citysym.palette`
灰阶，见 STYLE.md「2. 色彩」。

### `step(gt, { bpm, offset, dur, every })` · `pulse(gt, { bpm, offset, decay, every })`
节拍步进（返回已走步数，含缓动小数）与拍点脉冲。

### `gear(ctx, { x, y, r, teeth, angle, tone, holes })`
齿轮。两个齿轮咬合：中心距 = 两节圆半径之和，`angle2 = π + π/n2 − angle1·n1/n2`。

### `wheel(ctx, { x, y, r, angle, travel, w })` · `belt(ctx, { x, y, w, h, step, press })` · `feet(ctx, { x, y, w, h, t, n, seed })`
机车车轮与连杆、传送带与冲压机、行人的脚步（画在给定矩形里）。

### `street(ctx, s, { open, light, lamps, zoom })`
清晨一点透视长街；`open(i)` 第 i 扇窗卷帘升起程度。

### `clock(ctx, { x, y, r, hours })` · `chimneys(ctx, s, { t, base, light })` · `bridge(ctx, s, { t, lamp, windows, traffic, dusk })`
钟面、烟囱与烟、傍晚的桁架桥（`lamp(i)` 第 i 盏桥灯亮度）。

### `grid(ctx, s, { cols, rows, gutter }, draw)` · `superimpose(ctx, s, k, draw, mode)`
多格分屏与叠印（`mode` 默认 `screen`；转场叠化用 `source-over`）。

### `title(ctx, s, text, { x, y, size, progress })` · `weave(ctx, s)` · `finish(ctx, s)`
片名、片门抖动（开头调用，画完场景后 `ctx.restore()`）、后期。

```js
const st = wk.citysym.step(s.gt, { bpm: 120, offset: 0.5, dur: 0.4 });
wk.citysym.gear(ctx, { x, y, r, teeth: 18, angle: (st * 2 * Math.PI) / 18 });
```

## 性能要点

- 远处楼群、桥后天际线、石墙缓存；窗灯位置算一次后按固定顺序点亮。
- 四格里的物件各自裁切，格外不画。
