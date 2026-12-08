# 剪影律动 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 剪影人形 | 自带的关节解算 + `rig2d` 的锥形肢体（`capsule`）与两段反向运动学（`ik2`） | 正面的人要左右两个肩、两个髋，`rig2d` 的人形骨架是单点肩髋；肢体画法和「手去够一个点」直接复用工具包 |
| 有重量的动作 | `swing`（击打时刻表 → 抬手高度）、`hop`（拍内相位 → 腾空与下蹲） | 预备、发力、缓冲写进曲线里，都是时间的纯函数，任意跳帧结果相同 |
| 白线甩动 | `trail`：把锚点过去若干时刻的位置铺成一条线再抹顺 | 不做物理积分也有「波顺着线传出去」的效果，可 seek |
| 拍点图形 | 指数衰减的脉冲、按拍序取种子的频谱条、按击打时刻扩开的圈 | 画面与配乐共用一张拍网格 |
| 换色 | 匀速扩开的圆：先用下一段的渐变填（`swap`），再当裁切区（`reveal`） | 硬边、无补间色，帧差均匀 |

不需要 WebGL 或第三方库。1080p 一帧约 3–8 ms（九人人群加拖尾约 8 ms）。

## 积木 API（`scripts/silhouette.js` → `wk.silhouette`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md`。

### `wk.silhouette.palette` · `wk.silhouette.themes`
见 STYLE.md「2. 色彩」。主题是 `{ top, bottom, tint }`，凡是收 `theme` 的地方都可以给主题名或自定义对象。

### `beat(gt, bpm, offset)` → `{ i, p, q, b, pulse }` · `pulse(t, hits, rate)`
拍序、拍内相位、进拍秒数、一拍秒数、拍点脉冲；`pulse` 是离最近一次击打的余量。

### `swing(t, hits, { rest, wind })` → 0..1
挥击曲线：0 打在面上，1 预备的最高点。镜头里拿它插值手的位置和鼓槌的角度。

### `hop(p, { air, land, pre })` → `{ y, crouch }`
起跳曲线：`p` 是拍内相位（0 为离地瞬间）。`y` 乘跳起高度，`crouch` 乘屈膝角度。

### `bg(ctx, s, theme)` · `floor(ctx, s, y)` · `disc(ctx, x, y, r, color, pulse, amt)`
底色、地台、会胀的色块。

### `swap(ctx, s, { theme, x, y, k })` · `reveal(ctx, s, { x, y, k }, draw)`
波纹换色：`swap` 画在本镜所有东西之后；`reveal` 包住新一镜除底色以外的所有东西。

### `ripples(ctx, { x, y, t, hits, speed, life, width, color, squash, r0, rings, gap })`
同心圆波纹。`squash < 1` 画成椭圆（俯视的鼓面）；线粗小于 0.8 像素的圈不画。

### `spectrum(ctx, { x, y, w, h, n, beat, color, seed, gap })`
条形频谱：`(x, y)` 是基线左端，`beat` 传 `S.beat(...)` 的返回值。

### `person(ctx, { x, y | ground, lift, h, pose, view, flip, hair, dress, sway })` · `solve(同样的参数)`
剪影人形，返回各关节位置（`handL`、`handR`、`shc`、`head`……）；`solve` 只算不画。
- 给 `y` 时髋在 `(x, y)`；给 `ground` 时双脚落在这条线上，`lift` 是离地高度。
- `pose`：`{ lean, head, armL: [上臂, 前臂], armR, legL: [大腿, 小腿], legR, reachL: [x, y], reachR, bendL, bendR }`。角度 0 指向正下、正角朝 +x；第二段相对第一段。`reach` 让手去够一个点（肘由反向运动学解出）。
- `view: 'side'` 时两肩、两髋重合；`hair`：`none` `bun` `pony` `cap` `long` `afro`。

### `stick(ctx, x, y, angle, len, width)` · `line(ctx, pts, { width, taper })` · `trail(at, t, { n, dt, dx, dy, sag, wave, freq, smooth })`
白线三件：鼓槌（返回槌尖）、光滑白线、拖尾点列。`at(t)` 返回锚点在时刻 `t` 的位置，必须是纯函数。

### `title(ctx, text, x, y, size)`
定格小标题。

```js
// 一个人随拍子跳，手里的飘带甩动
const b = S.beat(s.gt, 100), hop = S.hop(b.p);
const fan = (gt) => { const h = S.hop(S.beat(gt, 100).p); return { x: 0.5 * s.W, ground: 0.885 * s.H, lift: h.y * 60 * s.u, h: 0.45 * s.H, pose: { legL: [-0.06 - 0.5 * h.crouch, h.crouch], legR: [0.06 + 0.5 * h.crouch, -h.crouch], armR: [2.6 - 1.5 * h.crouch, 0.2], armL: [-2.6 + 1.5 * h.crouch, -0.2] } }; };
S.bg(ctx, s, 'aqua');
S.floor(ctx, s, 0.885 * s.H);
S.person(ctx, fan(s.gt));
S.line(ctx, S.trail((t) => S.solve(fan(t)).handR, s.gt, { dx: 14 * s.u, dy: -8 * s.u, sag: 110 * s.u }), { width: 10 * s.u, taper: true });
```

## 性能要点

- 所有图形每帧重画，没有需要缓存的静态层（底色是一次渐变填充）。
- `trail` 每帧调用 `at` 约 30 次；`at` 里只做 `solve`，不要画东西。
- 击打时刻表放在 `shots/common.js`，镜头和配乐按同一套拍序生成；不要用配乐节拍同步点（`beat:N`）驱动动作，冒烟测试不带声轨。
