# 象形图标动画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 统一模数的小人 | 自带的关节解算（正面 / 侧面连续过渡、两肩两髋随转身合拢）+ `rig2d` 的两段反向运动学 `ik2` | 象形小人的躯干是一块圆角矩形、四肢是等宽圆头笔画，比 `rig2d` 的人形骨架简单；手脚够点（踩踏板、握车把、踏楼梯）直接复用 `ik2` |
| 道具图形 | 以模数为单位的笔画表（点列 + 是否闭合 / 填充），统一线宽、圆头圆角 | 同一套画法既能直接画，又能拿来形变 |
| 图形形变 | 按弧长重采样，先拉直成一根横杠再展开 | 两组拓扑不同的图形（楼梯与车轮）直接插值会缠成一团；横杠中间态干净、有机械感 |
| 走路与上楼 | 迈步器：一串落脚点，每步一段相同时长的摆动 | 平地、楼梯、平台同一套；脚一定落在踏面上；纯函数，任意跳帧 |
| 换牌换色 | 墙上先画一遍墨色，再在每块牌的轮廓里裁切、按牌的图形色重画 | 跨牌边时一半一色，颜色分界就是牌边 |
| 让空 | 先用底色加粗一圈画，再画本色 | 不需要布尔运算，叠在任何底上都对 |

不需要 WebGL 或第三方库。1080p 一帧约 3–6 ms（八块牌，会动的图形每块牌重画一次）。

## 积木 API（`scripts/picto.js` → `wk.picto`）

长度参数除注明「模数」的以外都是已乘 `s.u` 的像素；示范片在取景变换里按 1080p 坐标画，统一乘 `s.u`。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md`。

### `wk.picto.palette` · `grounds` · `LINE` · `GAP` · `HIP`
色板与五种牌面配色（`{ bg, fg }`），见 STYLE.md「2. 色彩」。`LINE` 统一线宽 1.3 模数，`GAP` 让空 0.42 模数，`HIP` 站直时髋离地 7.7 模数。凡是收 `ground` 的地方都可以给配色名或 `{ bg, fg }`。

### `strokes(ctx, list, { x, y, m, color, grow, width })` · `shift(list, dx, dy)`
画一组笔画：笔画是 `{ p: [[x, y], …], close, fill }`，单位模数，原点在落地点（底边中点），y 向上为负。`grow` 每边加粗（画让空用）。`shift` 把笔画整体平移（模数），形变前把两组放到同一坐标系。

### `glyphs.arrow(q)` · `stairs({ n, run, rise, landing })` · `door(open)` · `bike(spin)` · `lift()` · `cup()` · `bang()`
道具图形，返回笔画表。`arrow` 的 `q` 转几个 90°；`door` 的 `open` 0→1 门板收窄；`bike` 的 `spin` 是轮子转角。`P.bike` 给出车上骑手的落点：`seat` 髋、`bar` 手、`bb` 中轴、`crank` 曲柄长（模数）。

### `morph(A, B, k, n)`
图形形变：k 0→0.5 时 A 的每条笔画拉直落到横杠上，0.5→1 时从横杠展开成 B。笔画数不同时自动分配。

### `plate(ctx, { x, y, w, h, m, ground, flip, keyline, part })` · `flip(ctx, o)` · `platePath(ctx, o)`
标识牌（左上角 `(x, y)`）。`flip` 0→1 翻开；`part: 'shadow' | 'face'` 只画投影或牌面。`flip(ctx, o)` 把之后画的东西跟着牌一起翻；`platePath` 给裁切用。

### `board(ctx, { plates, movers, box })`
一面标识墙：`plates` 是 `plate` 的参数数组，可带 `content(ctx, ground)` 画牌上的固定图形；`movers(ctx, ground)` 画会动的图形，会先按墙的配色画一遍，再在每块牌里按牌的配色重画。`box` 是会动图形的包围盒，不相交的牌跳过重画。

### `knock(ground, draw)`
让空再画：`draw(color, grow)` 先以底色加粗 `GAP` 调一次、再以图形色调一次。

### `joints({ x, y, m, pose, turn, flip })` · `figure(ctx, { ..., color, ground, grow })`
象形小人。`(x, y)` 是髋，`m` 模数（身高 ÷ 16），`turn` 0 正面、1 侧面，`flip` 面向左。`pose`：`{ lean, head, look, armL/armR: [上臂, 前臂], legL/legR: [大腿, 小腿], reachL/reachR: [x, y], footL/footR: [x, y] }`，角度 0 指向正下、正角朝面向的一侧；`reach` / `foot` 让手 / 脚端去够一个点。`figure` 返回各关节位置。

### `stepper(tau, treads, { m })` → `{ hip, pose, k }`
迈步器：`tau` 是已走的步数（可带小数），`treads` 是落脚点（头两个点相同为起点，末两个点相同为终点）。返回髋的位置、交给 `figure` 的 `pose` 和当前坡度 `k`。

### `wall(ctx, s)` · `seams(ctx, { x0, x1, y0, y1, floor, pitch, m })` · `label(ctx, text, { x, y, size, color, family, align })`
墙面、墙缝与踢脚带、牌名。

```js
// 一个小人从蓝牌走进绿牌：墙上是墨色，进了牌是白色
const P = wk.picto, M = 22.5, treads = [[300, 760], [300, 760], [420, 760], [540, 760], [660, 760], [660, 760]];
const st = P.stepper((s.gt - 0.5) / 0.3, treads, { m: M });
P.wall(ctx, s);
ctx.save(); ctx.scale(s.u, s.u);
P.board(ctx, {
  plates: [{ x: 120, y: 240, w: 400, h: 640, m: M, ground: 'blue' }, { x: 560, y: 240, w: 400, h: 640, m: M, ground: 'green' }],
  movers: (c, g) => P.knock(g, (color, grow) => P.figure(c, { x: st.hip[0], y: st.hip[1], m: M, turn: 1, pose: st.pose, color, grow, ground: g.bg })),
});
ctx.restore();
```

## 性能要点

- 牌面和墙每帧重画（都是几次平涂），不需要缓存层；开销主要在 `board` 对每块相交的牌各重画一次会动的图形，记得传 `box` 或把牌数控制在十块以内。
- `morph` 每条笔画重采样 30 个点，一组十条以内的笔画每帧不到 0.1 ms。
- 镜头里的取景、翻牌、步伐全部由 `s.gt` 算出，不保存状态；镜头之间共用的路线写在 `shots/common.js`，镜头文件只调用 `wk.film.scene`。
