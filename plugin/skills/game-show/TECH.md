# 节奏综艺 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 舞台底、光束 | Canvas 径向 / 线性渐变 + `lighter` 加色叠加的锥形光 | 舞台光本来就是渐变和叠加，Canvas 原生支持 |
| 霓虹大字 | 同一个字画四遍：深色投影、彩色粗描边加 `shadowBlur` 辉光、深色字身、白色细芯 | 不需要滤镜，辉光颜色可控 |
| 跑马灯 | 沿圆角矩形周长等距算出灯泡点位（按尺寸缓存），亮哪个由半拍数决定 | 纯函数；只有灯泡在变，帧差小 |
| 节拍 | `G.beat(t, bpm)` 给拍号与拍内进度，`G.pulse(f)` 给拍点衰减 | 所有动作写成拍号，镜头和配乐共用一张节拍表 |
| 彩带 | 每片纸的初速、角度、翻转都由种子决定，位置用「指数阻力 + 重力」的解析式算 | 任意跳帧都对，不用逐帧积分 |
| 翻牌记分板 | 上下两半各自裁切，翻动的一片按 `cos` 压扁 | 两段式翻牌，纯函数 |
| LED 墙点阵 | `wk.c2d.cached` | 只画一次 |

不需要 WebGL 或第三方库。960×540 小样一帧约 15–25 ms（彩带最多时约 280 片）。

## 积木 API（`scripts/gameshow.js` → `wk.gameshow`）

坐标是画布像素；示范片在 1920×1080 的设计坐标里画，由取景统一缩放（竖版按画高放大、以 `fx` 为中心裁切，规则见 STYLE.md「4. 构图 · 画幅重排规则」）。

### `palette` · `rgba(hex, a)` · `beat(t, bpm, offset)` · `pulse(f, k)` · `pop(k)`
色板见 STYLE.md「2. 色彩」；节拍 `{ i, f, half, x }`；拍点衰减；回弹进度。

### `backdrop(ctx, s, { cx, cy, rot, pulse, floor })` · `ledWall(w, h)`
舞台底：深紫径向底、慢转的放射光芒、LED 墙点阵、中心柔光、地台弧光。`pulse` 让中心随拍略亮（幅度很小）。

### `beams(ctx, { x, y, n, len, spread, sway, colors, alpha, width, dir })`
从一点射出的几道锥形光，加色叠加，`sway` 让相邻两道反向摇摆。

### `marquee(ctx, { x, y, w, h, r, gap, step, size, every, all })`
灯泡跑马灯边框：每 `step`（半拍数）跑一格，`every` 个一组亮一个；`all` 0..1 让全部灯泡一起亮。

### `neon(ctx, text, { x, y, size, color, core, fill, family, weight, pop, tracking, tilt, glow })`
霓虹描边大字；`pop` 可以是 `(i) => 0..1`，逐字回弹弹出。

### `card(ctx, { x, y, w, h, text, size, tag, pop, chars, flip, text2 })`
题目卡：深紫圆角卡、洋红 → 亮青描边、顶上黄色标签；`chars` 为已弹出的字数（可带小数）；`flip` 0..1 上下翻面换成 `text2`（绿色霓虹）。

### `option(ctx, { x, y, w, h, letter, label, state, from, k, pop, glow, check })`
选项胶囊：`state` 为 `idle` / `hot` / `picked` / `right` / `dim`；`from` + `k` 做状态过渡；`check` 为答对的勾。

### `ring(ctx, { x, y, r, left, num, pop, tick, warn })`
倒计时圆环：剩余弧（亮青，`warn` 时洋红）、外圈刻度、中心数字；`tick` 为每秒跳字后的秒内进度（数字回弹）。

### `score(ctx, { x, y, w, h, from, to, k, label, pop })`
翻牌记分板：`k(i)` 为第 `i` 张牌的翻动进度。

### `confetti(ctx, { x, y, t, n, seed, dir, spread, speed, gravity, size, colors, stars })` · `twinkle(ctx, { pts, k, size, color })` · `starPath(ctx, x, y, R, r, n)`
彩带（长条翻转 + 星星）；在给定点位上依次闪一下的四角星；星形路径。

### `eq(ctx, { x, y, w, h, n, t, f, seed, amp })` · `badge(ctx, { text, x, y, size })` · `view(ctx, s, v, draw)`
节拍灯条（拍上跳高、随后回落）；左上角节目角标；取景。

```js
const G = wk.gameshow, K = G.palette, b = G.beat(t, 120);
G.backdrop(ctx, s, { rot: t * 0.05, pulse: G.pulse(b.f) * 0.6 });
G.beams(ctx, { x: 420, y: 1160, n: 3, len: 1500, spread: 0.7, sway: Math.sin(t * Math.PI * 0.5) * 0.2 });
G.marquee(ctx, { x: 110, y: 50, w: 1700, h: 840, r: 44, step: b.half });
G.neon(ctx, '三秒抢答', { x: 960, y: 390, size: 210, pop: (i) => wk.seg(t, 1 + i * 0.25, 1.4 + i * 0.25) });
G.option(ctx, { x: 830, y: 472, w: 540, h: 108, letter: 'B', label: '1.1', state: 'picked', from: 'idle', k: wk.seg(t, 8.5, 8.8) });
G.ring(ctx, { x: 1590, y: 312, r: 122, left: 1 - wk.seg(t, 6.5, 9.5), num: Math.ceil(9.5 - t) });
G.confetti(ctx, { x: 260, y: 1060, t: t - 12, n: 100, seed: 11, dir: -Math.PI / 2 + 0.42, spread: 0.6 });
```

## 性能要点

- `shadowBlur` 是主要开销：霓虹字每字一次、胶囊每个一次；不要给彩带和灯泡加 `shadowBlur`（灯泡辉光用径向渐变画）。
- 彩带每片都从种子重新推一遍（几次 `rng()` 和指数），300 片以内一帧不到 2 ms。
- 跑马灯点位按尺寸缓存；LED 墙点阵缓存成一张图。
