# 赛璐璐动画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 角色 | Canvas 多边形平涂 + 阴影多边形 + 描线 | 赛璐璐的两档色 |
| 飘动 | 带相位的正弦摆动，幅度随长度增大 | 时间的纯函数 |
| 特写 | 单独绘制的眼睛画面，叠化合成 | 省去高精度角色 |

不需要 WebGL 或第三方库。1080p 一帧约 5–10 ms。

## 积木 API（`scripts/cel.js` → `wk.cel`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.cel.palette`
见 STYLE.md「2. 色彩」。

### `sky(ctx, s, t)` · `hill(ctx, s, t, top)` · `hillY(s, top, x)`
天空、草坡、坡面高度。

### `ribbon(ctx, x, y, { angle, len, w0, w1, phase, amp, droop, fill, shade, line })`
飘带。

### `girl(ctx, { x, ground, H, t, arm, blink, u })` · `eyes(ctx, s, { blink, look, t })`
围巾少女（返回手与头的位置）、眼睛特写。

### `plane(ctx, x, y, size, rot, u)` · `speed(ctx, s, t, k, angle)` · `title(ctx, text, { x, y, size, align, k })`
纸飞机、速度线、片名。

```js
const top = 0.62 * s.H;
wk.cel.sky(ctx, s, s.gt);
wk.cel.hill(ctx, s, s.gt, top);
wk.cel.girl(ctx, { x: 0.36 * s.W, ground: wk.cel.hillY(s, top, 0.36 * s.W), H: 400 * s.u, t: s.gt, u: s.u });
```

## 性能要点

- 几十个多边形，开销很小。
