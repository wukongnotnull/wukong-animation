# 8-bit 像素 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 像素画面 | `pixel` 工具包：低分辨率缓冲 + 最近邻整数倍放大 | 真正的像素，不是放大后的模糊图 |
| 精灵 | 字符画精灵（每个字符一种颜色） | 代码里直接看得出图形，易改 |
| 点阵字 | 内置 5×7 字模 | 不依赖字体文件 |

不需要 WebGL 或第三方库。1080p 一帧约 5–10 ms。

## 积木 API（`scripts/eightbit.js` → `wk.eightbit`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/pixel/README.md`。

### `wk.eightbit.palette` / `colors` / `W` / `H` / `GROUND` / `BELL_H`
调色板、颜色列表、缓冲尺寸（240×135）、地面顶边的 y、铃底边离地的高度。

### `hero(g, x, y, pose, flip)`
主角，`pose` 为 `'run1'` / `'run2'` / `'jump'`；`(x, y)` 是左上角，脚底在 `y + 16`。

### `backdrop(g, scroll, t)` · `ground(g, scroll, y)` · `platform(g, x, y, w)` · `rock(g, x, y)` · `bell(g, x, swing, y)` · `gem(g, x, y, t)` · `beacon(g, x, lit, t, y)` · `hud(g, score, gems, lives)`
关卡与界面元素，`g` 是像素缓冲的 ctx。`backdrop` 的 `t` 让云自己慢慢飘；`bell` 的 `x` 是铃的中心，`swing` 取 -1..1；`beacon` 的 `lit` 取 0..1。

```js
const B = wk.eightbit, buf = wk.px.buffer(B.W, B.H, B.palette.sky);
B.backdrop(buf.ctx, scroll, s.gt);
B.ground(buf.ctx, scroll);
B.hero(buf.ctx, x, B.GROUND - 16, wk.px.frame(['run1', 'run2'], s.gt, 10));
wk.px.present(ctx, s, buf);
```

## 性能要点

- 缓冲很小，画什么都快；放大一次 drawImage。
