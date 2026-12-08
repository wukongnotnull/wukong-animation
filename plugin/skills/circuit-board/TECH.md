# 电路板 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 走线只走水平、垂直、45° | `route(a, b)`：主方向直走 → 一段 45° → 直走；或 L 形加 45° 倒角；`chain` 把几段接起来 | 几何上保证八方向，转角天然是倒角 |
| 逐条布出、逐段点亮、电流脉冲 | 每条网络存折线与累计弧长，按弧长截取子路径来画 | 所有动画都是「弧长 = f(t)」，任意跳帧 |
| 阻焊下的铜 | 比底色亮一档的绿线 + 中间一道更亮的脊，外面一圈更暗的边 | 看得出铜在阻焊下面微微凸起 |
| 阻焊与玻纤 | 一张缓存的板面图：低频斑驳（小图放大）、极淡的经纬织纹、细颗粒 | 只算一次 |
| 金属件 | 焊盘、过孔、引脚、按键壳都是线性 / 径向渐变；元件带投影 | 有材质，不是平涂 |
| 发光 | 一张与画面同变换的离屏发光层：点亮的线、脉冲、亮脚、指示灯都画在上面；合成时两遍模糊 + 一遍清楚，全部 `lighter` | 一帧只做两次模糊，亮的东西越多也不更慢 |
| 转场「扫描线」 | 新画面自上而下带软边显出，交界一道电光色横线 | 像检测设备扫过板子 |

960×540 小样一帧约 30–60 ms。

## 积木 API（`scripts/pcb.js` → `wk.pcb`）

长度参数是板子坐标里的像素（示范片在 1920×1080 的设计坐标里画，由取景统一缩放）。

### `palette` · `rgba(hex, a)`
色板见 STYLE.md「2. 色彩」。

### `route(a, b, { split, first, chamfer })` · `chain(pts, o)`
两点之间的八方向走线；`first` 指定先横（`'h'`）还是先竖（`'v'`），主方向不一致时走 L 形加 45° 倒角（`chamfer`，缺省 26）。

### `net(pts, { w, layer, id })` · `at(net, d)`
网络（折线 + 累计弧长 `L`）；`at` 取弧长 `d` 处的点。`layer: 'bottom'` 为透过板子看到的底层线。

### `trace(ctx, net, { progress, head })`
阻焊下的铜箔走线，`progress` < 1 时只画到一半，`head` 画布线的笔尖。

### `glowBegin(ctx, s)` → `g` · `glowEnd(ctx, s, g, { blur, halo, core })`
发光层的开与合；中间用下面几个函数往 `g` 上画。

### `lit(g, net, a, b, { alpha, color })` · `pulse(g, net, d, { len, alpha })` · `spot(g, x, y, r, color, a)`
点亮的一段线、带尾巴的电流亮点、一团光。

### `bench(ctx, s)` · `board(ctx, s, { x, y, w, h, r })` · `sheen(ctx, { x, y, w, h, pos, amount })`
工作台、阻焊板（带基材边与投影）、阻焊的斜向反光。

### `pad(ctx, x, y, w, h, tin)` · `via(ctx, x, y, r)` · `hole(ctx, x, y, r)`
焊盘、过孔、安装孔。

### `silk(ctx, text, x, y, { size, family, align, rot, alpha })` · `silkBox(ctx, x, y, w, h, { dot })`
丝印字与元件外框（`dot` 为一号脚标记）。

### `chipPins(o)` · `chip(ctx, { x, y, w, h, n, pitch, mark, glow, lit, markGlow })`
双排引脚的芯片；`chipPins` 只算焊盘坐标（布线用），`chip` 画出来并返回同样的坐标；`lit(side, i)` 给每只脚的亮度。

### `passive(ctx, { x, y, rot, len, wid, kind, code })` · `led(ctx, { x, y, rot, on, color, glow })` · `button(ctx, { x, y, size, press })` · `header(ctx, { x, y, n, pitch })` · `crystal(ctx, { x, y })`
贴片电阻（`kind: 'R'`，带阻值码）/ 电容（`'C'`）、指示灯、轻触按键、排针、晶振；都返回焊盘坐标。

### `scan(ctx, s, k, draw)`
转场「扫描线」：先画旧画面，再调用它；`draw(g)` 在离屏画布上画新画面。

```js
const P = wk.pcb, n = P.net(P.route([300, 700], [880, 640]), { w: 8 });
P.bench(ctx, s); P.board(ctx, s, { x: 110, y: 80, w: 1700, h: 920 });
P.trace(ctx, n);
const g = P.glowBegin(ctx, s);
P.pulse(g, n, wk.seg(t, 1, 3) * n.L, { len: 90 });
P.glowEnd(ctx, s, g);
```

## 性能要点

- 板面、台面是缓存图；网络的 `Path2D` 在布局时建好，整条画时直接 `stroke(path)`，只有截取子路径时才逐点画。
- 发光层每帧两次全幅模糊，是最贵的一步；不要另开第二张发光层。
- 转场期间新旧两幅都要画，一帧耗时约翻倍。
