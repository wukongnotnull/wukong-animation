# 科幻情景卡通 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 硬边阴影 | 同一 Path2D 先涂阴影色，再向左上错开涂亮色（`T.toon`） | 任何形状都能一行得到清楚的明暗交界线，纯函数 |
| 描边粗细一致 | 描边宽 = 屏幕 4.5px ÷ zoom | 全景和特写的线一样粗，像手绘赛璐璐 |
| 固定机位的布景 | 太空层、房间层按机位用 `wk.c2d.cached` 缓存 | 布景复杂（墙板、螺栓、舷窗、控制台），只画一次 |
| 角色手臂 | `rig2d` 的 `ik2` 求肘，粗描边折线画袖子 | 手放到哪（拍管子、竖拇指）只写目标点 |
| 有限动画 | `rig2d` 的 `stepped`，表演按 15 帧/秒取帧；姿态间 0.07–0.2 秒快切 | 一拍二的顿挫，情景喜剧动画的节奏 |

不需要 WebGL、后期工具包或第三方库。1080p 一帧约 15–30 ms（泡泡最多约 120 个）。

## 积木 API（`scripts/scifitoon.js` → `wk.scifitoon`）

布景与角色画在世界坐标里（16:9 主版即画面像素）；长度都已乘 `s.u`。竖版由 `layout(s)` 按 `s.orientation` 换一套位置，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md`、`engine/kits/canvas2d/README.md`。

### `palette` · `toon(ctx, path, base, shade, { ox, oy, line })` · `tube(ctx, pts, w, color, line)`
色板；硬边阴影平涂；粗描边管线（手臂、软管、植物茎）。`circ` / `ell` / `rrect` 返回 Path2D。

### `layout(s)` · `view(ctx, s, v)` · `line(s, v)` · `toScreen(s, v, x, y)` · `twos(t)`
布景位置；套上机位 `v = { cx, cy, zoom }` 并返回世界坐标里的描边宽；世界 → 屏幕坐标；一拍二取时。

### `space(ctx, s, v, L)` · `room(ctx, s, v, L)`
舷窗外的太空（分级光圈、星、星环行星、小卫星）与控制室（墙板、腰线、顶管、地板、警示条、舷窗框、舱号牌、控制台机身）。都按机位缓存。两层之间可以画窗外的东西（先 `clip` 到舷窗圆）。

### `console(ctx, L, t, { line, alarm })` · `tank(ctx, L, t, { line })` · `plant(ctx, L, t, { line })`
会动的小件：屏幕波形与指示灯、仪表指针；发光液体罐与气泡；外星植物的发光球。

### `pipe(ctx, L, { t, line, wobble, bulge, burst, drip, puddle })`
漏液的竖管：接头法兰、阀门轮、压力表、滴液与积液；`wobble` 被拍后的位移，`bulge` 鼓起，`burst` 崩口。返回 `{ joint, top }`。

### `engineer(ctx, { x, y, h, dir, line, look, blink, wide, mouth, talk, brow, handF, handB, fistF, wrench, sweat, lean })`
原创工程师。`handF` / `handB` 为近侧 / 远侧手的位置（单位身高，原点两脚之间，y 向上为负）；`mouth`：`smile` `grin` `talk` `o` `flat` `wobble`；`fistF`：`fist` `open` `thumb`。

### `buddy(ctx, { x, y, r, line, t, dir, wide, look, blink, mouth, point, arms, sweat, flicker })`
原创外星小助手「球球」。`wide` 0→1.2 眼睛变大、瞳孔变小（反应镜头用，按档快切）。

### `bubbles(ctx, list, line)` · `burst(L, tau)`
彩色泡泡；喷发后 τ 秒的屋内一股与窗外一片（窗外从下往上填满）。

### `balloon(ctx, { x, y, text, size, side, k, u, lift })` · `mark(ctx, { x, y, text, size, rot, color, k })` · `card(ctx, s, { x, y, text, size, k })` · `finish(ctx, s)`
屏幕空间的对白气泡、惊叹号、片尾卡；收尾的冷紫四角压暗。

```js
const L = wk.scifitoon.layout(s), v = { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
ctx.save();
const line = wk.scifitoon.view(ctx, s, v);
wk.scifitoon.space(ctx, s, v, L); wk.scifitoon.room(ctx, s, v, L);
wk.scifitoon.engineer(ctx, { x: L.eng.x, y: L.floor, h: L.eng.h, dir: -1, line, mouth: 'grin', fistF: 'thumb', handF: [0.33, -0.5] });
ctx.restore();
wk.scifitoon.finish(ctx, s);
```

## 性能要点

- 布景两层按机位缓存；一镜一个机位，缓存数 = 机位数 × 2。
- 泡泡每个 3 次填充 + 1 次描边，200 个以内无压力。
