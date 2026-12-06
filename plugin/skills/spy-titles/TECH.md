# 谍战片头 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 色条、条带幕 | 缓存的手剪边 Path2D + 矩形裁切 | 边固定在色条自身坐标里，滑动时不抖；只改裁切范围就能伸入、划过、退出 |
| 剪影 | 单位坐标的多边形经 `cut` 细分错位后缓存 | 只填色、无内部细节；缩放任意大小边缘依旧是硬边 |
| 奔跑 | 髋、膝、肘的角度写成步态相位的函数，粗线段画四肢 | 纯函数，可任意跳帧 |
| 光圈 | 奇偶填充（大矩形减去手剪圆） | 一次填充，没有离屏开销 |
| 字 | `svg-gsap` 的 `chars` + 横向缩放 | 现有字体压窄成窄体，不引入新字体 |

不需要 WebGL 或第三方库。1080p 一帧约 3–8 ms。

## 积木 API（`scripts/spy.js` → `wk.spy`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.spy.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s, color)` · `finish(ctx, s)`
底色（每帧第一句）与印刷感斑点（每帧最后一句）。

### `strip(ctx, { x, y, angle, len, w, color, a, b, seed, rough })`
色条：中心 `(x, y)`、方向 `angle`、全长 `len`、粗 `w`，只露出沿长度 `[a, b]`（0..1）一段。`w` 不要逐帧变化（形状按 `len`、`w`、`seed` 缓存）。

### `rule(ctx, x0, y0, x1, y1, w, color, a = 0, b = 1)`
分割线：`b` 0→1 划出，`a` 0→1 收走。

### `blinds(ctx, s, { k, mode, angle, n, color, seed, overlap })`
条带幕。`mode: 'cover'` 时 `k` 0→1 盖满；`'open'` 时 `k` 0→1 退开。`color` 可给数组（各条轮流取色）。

### `iris(ctx, s, { x, y, r, color })` · `scope(ctx, x, y, r, color, k, u)` · `disc(ctx, x, y, r, color, seed)`
光圈（`r ≤ 0` 整幅涂满）、瞄准环、手剪圆片。`iris` 的圆与 `disc(…, 9)` 同形，转场红点两侧能对上。

### `figure(ctx, { x, y, h, color, lean, flip, seed })` · `runner(ctx, { x, y, h, phase, color, flip, rot })`
礼帽人影（脚底中心在 `(x, y)`）与奔跑的人影（`phase` 每 2π 一个步态周期，每秒约 13 弧度）。

### `phone(ctx, x, y, w, color, hole)` · `keyhole(ctx, x, y, h, color)` · `pane(ctx, x, y, w, h, color, seed, inside)`
电话、钥匙孔、车窗。`pane` 的 `inside(ctx)` 里画的东西只露在窗洞内。

### `rails(ctx, s, { vx, vy, t, speed, color, gauge, yb })`
铁轨：灭点 `(vx, vy)`，`t × speed` 推进枕木与电线杆。

### `stairwell(ctx, { x, y, r, rot, steps, turns, from, q, gap, color, well })` · `onStairs(o, p)`
俯视旋梯；`onStairs(同一组参数, 圈数)` 返回 `{ x, y, h, rot }`，直接展开给 `runner`。

### `type(ctx, text, { x, y, size, color, squeeze, tracking, align, family, weight })` · `credit(ctx, s, { x, y, w, h, k, out, color, ink, accent, label, text, from })`
窄体字（返回宽度）与字幕条（`(x, y)` 是条的左端中点）。

### `cut(pts, seed, amt, step)`
手剪边：返回细分并错位后的点列。

```js
S.bg(ctx, s, P.black);
const st = { x: 0.57 * s.W, y: 0.5 * s.H, r: 0.64 * s.H, rot: -0.2 * t, from: -0.6, well: P.red };
S.stairwell(ctx, st);
S.runner(ctx, { ...S.onStairs(st, 0.05 + 0.33 * t), phase: t * 13, color: P.black });
S.blinds(ctx, s, { mode: 'cover', k: wk.seg(t, 2.9, 3.9), angle: Math.PI / 2, n: 7, overlap: 0.35 });
S.finish(ctx, s);
```

## 性能要点

- 色条、剪影、窗洞的 Path2D 按参数缓存；逐帧变化的只有裁切矩形和变换。
- `rails` 每帧画约 30 根枕木和 16 根电线杆，开销可忽略。
- 条带幕 `n` 取 5–8；再多每条太窄，手剪边会显得碎。
