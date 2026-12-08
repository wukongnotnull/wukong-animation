# 50 年代扁平卡通 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 色块偏离线稿 | 填色在 `translate(offset)` 里画、线稿不偏 | 一个全片统一的偏移量，比逐形手调稳定 |
| 干刷线 | 缓存的飞白纹理做 `strokeStyle` 图案 | 一次生成、每帧零成本；推近时颗粒跟着放大，像真的笔触 |
| 拐角出头的线 | 多边形逐边描线、两端各延长 5px | 手绘设计稿的利落感 |
| 有限动画 | `key`（关键姿势直接跳变）、`hold`（一拍二 / 一拍三取帧） | 都是时间的纯函数，可任意跳帧 |
| 纸纹、颗粒 | `film-post` 的 `paper`、`grain` | 与其他风格共用 |

不需要 WebGL、rig2d 或第三方库（角色只换几组手的位置，用不上骨骼）。1080p 一帧约 10–25 ms。

## 积木 API（`scripts/midcentury.js` → `wk.midcentury`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.midcentury.palette` · `offset(u)`
色板见 STYLE.md「2. 色彩」；`offset` 返回全片统一的套色错位 `[7u, -5u]`。

### `hold(t, fps)` · `key(t, keys)`
有限动画的时间：`hold` 把时间量化到每秒 fps 张；`key` 返回最后一个到点的关键值（不插值）。

### `block(ctx, shape, { fill, line, lw, u, off, brush, closed, over })` · `line(ctx, pts, { u, lw, color, smooth })` · `oval(x, y, rx, ry, rot)`
色块 + 干刷线稿（`shape` 为多边形点或 Path2D；`brush` 加刷痕；`line: false` 只填色；`off: [0, 0]` 不错位）；干刷线；椭圆路径。

### `star(ctx, x, y, r, { spikes, inner, alt, fill, lw, rot, u })` · `atom(ctx, x, y, r, { spokes, rot, u })` · `radiant(ctx, x, y, r, { rays, rot, color, base, u })`
星芒点、原子星（辐条加圆点）、放射星芒背景（裁在圆里）。

### `kitchen(ctx, { W, H, u, t })` → `{ counter, floor }`
平面化厨房：倾斜色块、斜窗框、原子钟（秒针逐秒跳）、搁板与几何罐、锥形吊灯、回旋镖台面与细腿、几笔植物、地面斜线。

### `man(ctx, { x, ground, S, pose, mouth, eyes, tilt, cup, u })`
方块头先生。`pose` 取 `poses` 里的名字（`idle` `yawn` `reach` `press` `startle` `wait` `hold` `sip`）；`mouth`：`flat` `o` `yawn` `smile` `talk`；`eyes`：`dot` `wide` `shut` `sleepy`；`cup` 有值时手里端杯。

### `machine(ctx, { x, y, S, u, t, shake, pressed, gauge, steam })` → `{ button, spout, tray }` · `cup(ctx, { x, y, S, level, steam, t, saucer, u })` · `drips(ctx, { from, to, r, k, t, u })` · `flash(ctx, x, y, r, k, { rot, u })`
咖啡机（抖动按一拍二换位置，蒸汽一拍三换形）、杯子、滴落、闪光 pop。

### `title(ctx, text, { x, y, size, k, u })` · `view(ctx, s, v)` · `finish(ctx, s)`
片名字块（逐字跳出）、取景、收尾（纸纹与颗粒）。

```js
const M = wk.midcentury;
ctx.save(); M.view(ctx, s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 });
M.kitchen(ctx, { W: s.W, H: s.H, u: s.u, t: s.gt });
M.man(ctx, { x: 0.4 * s.W, ground: 0.84 * s.H, S: 0.6 * s.H, pose: M.key(t, [[0, 'idle'], [1, 'yawn']]), u: s.u });
ctx.restore(); M.finish(ctx, s);
```

## 性能要点

- 干刷与刷痕图案按颜色缓存，`createPattern` 每帧调用的开销可忽略。
- 场景全是矢量路径，推近不糊；不要把背景缓存成位图再放大。
