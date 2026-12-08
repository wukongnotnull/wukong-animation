# 刮版长镜头 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 黑底白线 | 每帧先铺缓存的黑版，再把一册册刮痕合成路径填白 | 和刮版的顺序一样：底是黑，白是一道道刮出来的 |
| 一道刮痕 | 二次曲线骨架 + 沿长度变宽的轮廓（起刀尖、随即最宽、慢慢收尖），直线退化成四点菱形 | 上万道一帧只填几次；每道可以按进度伸长 |
| 大量刮痕 | 「刮痕册」：类型化数组，按横向位置排序，取景时二分只画看得见的一段 | 长卷有几万道线，横移时只处理画面里的一千多道 |
| 长镜头 | 多层视差（`depth`），镜头轨迹是全片时间 `s.gt` 的函数，各镜只是轨迹上的一段 | 镜头间天然连续，没有硬切；任意跳帧结果一致 |
| 边走边刮 | 每道线有「显现位置」，与跟随镜头的前沿比较，前沿扫过才伸出来 | 元素随镜头到达被刮出，纯函数 |
| 遮挡 | 近处的形先填一块黑（`mask`），再刮自己的线 | 不需要深度缓冲，后画的盖住先画的 |
| 换景别 | 取景变换里矢量重画 | 推近时线仍然锐利 |

不需要 WebGL 或第三方库，只用 `canvas2d` 工具包（`cached`、`ridge`、`smoothPath`、`offscreen`）。960×540 小样一帧约 20–40 ms，1080p 约为它的 3 倍。

## 积木 API（`scripts/scratchboard.js` → `wk.scratchboard`）

坐标是「画里的坐标」：1080 高的设计像素，`layer` 内部乘 `s.u` 与 `zoom`。题字画在画面坐标里，长度传已乘 `s.u` 的像素。

### `palette`
`{ board, white, lamp }`，见 STYLE.md「2. 色彩」。

### `board(ctx, s)`
黑版（缓存，带极淡的刷痕）。每帧第一句。

### `sheet(list, { order, scatter, seed })`
把刮痕 `[x0, y0, cx, cy, x1, y1, 宽, 显现位置?]` 收成一册。`order: 'given'` 保持先后（按进度刮出时用）；缺省按横向排序以便裁剪。结果与时间无关，只建一次。

### `layer(ctx, s, cam, { depth, lead, span }, fn)`
画一层。`cam = { x, y, zoom, home }`；`depth` 为随镜头走的比例（1 主层，< 1 远，> 1 前景）；`lead` 为前沿在镜头中心右边多远。`fn(L)` 里：

- `L.scratch(sheet, { progress, front, tail, color, halo, wind, shimmer })`：刮出一册。`progress` 按册内先后刮出（配 `front: false` 不看前沿）；`halo` 先垫一圈黑；`wind = { t, amp, y0, h }` 让高处随风摆；`shimmer = { t, amount, speed }` 让线忽长忽短（水光、星光）。
- `L.mask(polys, grow)`：留黑。
- `L.part({ x, y, rot, sx, sy }, draw)`：活动部件（狐狸的腿、头、尾）。

```js
const S = wk.scratchboard;
S.board(ctx, s);
S.layer(ctx, s, cam, { depth: 1, lead: 560 }, (L) => {
  L.mask(trunkPolys);           // 树干先留黑
  L.scratch(barkSheet);         // 再刮树皮
  L.scratch(grassSheet, { halo: 2.4, wind: { t: s.gt, amp: 9, y0: 812, h: 300 } });
});
```

### 生成刮痕（返回刮痕数组，再交给 `sheet`）

| 函数 | 画什么 |
|---|---|
| `line(x0, y0, x1, y1, w)` / `curve(x0, y0, cx, cy, x1, y1, w)` | 一道直 / 弯的刮痕 |
| `trace(pts, { w, piece, gap, jitter, smooth })` | 沿线刮：断续首尾相接的轮廓（地平线、桥、屋脊） |
| `hatch({ bounds, inside, angle, dir, spacing, len, width, density, bend, spread })` | 排线：一块范围里成排的短线，走向与疏密随位置变（毛、屋瓦、月面） |
| `fringe(line, { spacing, len, lean, absolute, inset, density })` | 沿线出刀：从一条线向一侧刮（背脊的毛、坡顶的草、山坡） |
| `tuft({ x, y, n, h, spread, droop })` | 一丛草 |
| `reed({ x, y, h, lean, leaves, plume })` | 一株芦苇 |
| `bark({ left, right, y0, y1, cols, lit })` | 树皮：顺着树干的木纹，受光侧密 |
| `ripples({ x, y, w, h, rows, len, focus, fill })` | 水纹：横向短弧，近疏远密，月光倒影处更密 |
| `stars({ x, y, w, h, n, sparkle })` | 星点与少数十字星芒 |
| `ring(cx, cy, rx, ry, w, { a0, a1, n })` | 几段弧拼成的圆 / 椭圆 |
| `glow(cx, cy, r0, r1, n, w, seed)` | 一圈向外的短线（月晕、灯光） |
| `inside(poly)` | 点在多边形内的判断函数（给 `hatch.inside`） |

### `title(ctx, s, text, { x, y, size, progress, color, seed })`
竖排题字：字形里填满斜向细刮痕，自上而下一个字一个字刮出。

## 性能要点

- 所有刮痕册放在只算一次的 `build()` 里（示范片挂在闭包变量上），每帧只做取景与显现。
- 按横向排序的册才会裁剪；`order: 'given'` 的册会整册遍历，只用于狐狸、灯这类小册。
- `L.part` 里的线不裁剪（坐标已变换），部件要小。
- 每次 `scratch` 一条路径一次填充；`halo` 会多填一次，只给前景细线用。
