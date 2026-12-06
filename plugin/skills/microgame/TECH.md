# 微游戏快闪 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 大颗像素 | `pixel` 240×135 缓冲 | 粗像素更有快闪感 |
| 转场 | 裁切圆内画下一场的底；下一镜外圈画上一场的底 | 两镜在同一半径衔接，无空帧、无硬切 |
| 指令字 | `wk.px.cjk` 多次偏移描边 | 像素粗描边 |

不需要 WebGL 或第三方库。1080p 一帧约 5–10 ms。

## 积木 API（`scripts/micro.js` → `wk.micro`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/pixel/README.md`。

### `wk.micro.palette` / `W` / `H`
调色板与缓冲尺寸（240×135）。

### `stripes(g, c1, c2, t, w)` · `command(g, text, k, { y, size, color })` · `fuse(g, k, t)` · `hearts(g, n, lost)` · `score(g, n)`
底、指令、导火索、生命、分数。

### `apple(g, x, y)` · `basket(g, x, y)` · `button(g, x, y, pressed)` · `finger(g, x, y)`
道具。

### `wipe(g, k, paint)` · `ring(g, k, paint)`
圆形转场的前半与后半。

```js
wk.micro.stripes(g, P.yellow, '#FFC61A', s.gt);
wk.micro.command(g, '接住！', wk.seg(t, 0.4, 0.8));
wk.micro.fuse(g, wk.seg(t, 0.6, 4.2), s.gt);
wk.micro.wipe(g, 0.85 * wk.seg(t, 3.5, 4.5), (c) => wk.micro.stripes(c, P.cyan, '#2FB998', s.gt));
```

## 性能要点

- 缓冲很小，逐帧重画。
