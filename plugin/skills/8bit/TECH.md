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

### `wk.eightbit.palette` / `colors` / `W` / `H`
调色板、颜色列表、缓冲尺寸（256×144）。

### `hero(g, x, y, pose, flip)`
主角，`pose` 为 `'run1'` / `'run2'` / `'jump'`。

### `backdrop(g, scroll)` · `ground(g, scroll, y)` · `brick(g, x, y)` · `block(g, x, y, bumped, used)` · `coin(g, x, y, t)` · `flagpole(g, x, y, h, flag)` · `hud(g, score, coins, time)`
关卡与界面元素，`g` 是像素缓冲的 ctx。

```js
const buf = wk.px.buffer(256, 144, '#5C94FC');
wk.eightbit.backdrop(buf.ctx, scroll);
wk.eightbit.hero(buf.ctx, x, 96, wk.px.frame(['run1', 'run2'], s.gt, 10));
wk.px.present(ctx, s, buf);
```

## 性能要点

- 缓冲很小，画什么都快；放大一次 drawImage。
