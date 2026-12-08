# 皮影戏 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 透光的半透明皮件 | 每块皮件画进离屏贴图（半透明着色 + 皮纹斑驳 + `destination-out` 镂空 + 深色轮廓），再以 `multiply` 叠到幕布 | 镂空处自然透出灯光；重叠处像两层皮子一样更深；顺序无关 |
| 片子离幕远近 | `press`：以灯心为中心放大、`ctx.filter` 模糊、降低不透明度 | 一个参数 `d` 同时控制虚、大、淡，和真实影窗一致 |
| 影人关节 | `rig2d` 的 `solve`（腿与身子）、`walk`（颠步）、`ik2`（手由杆带到目标点） | 手是杆牵着走的，用反向运动学最自然 |
| 鸡的一拍二 | `rig2d` 的 `stepped` | 扑腾有木偶的顿挫 |
| 幕布与戏台 | `wk.c2d.cached` 缓存的渐变、布纹、木框 | 只画一次 |
| 颗粒、暗角 | `film-post` | 与其他风格共用 |

不需要 WebGL 或第三方库。1080p 一帧约 20–40 ms（主要是皮件贴图的 multiply 合成与离幕片子的模糊）。

## 积木 API（`scripts/piying.js` → `wk.piying`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md` 与 `engine/kits/film-post/README.md`。

### `wk.piying.palette` · `layout(s)`
色板见 STYLE.md「2. 色彩」。`layout` 返回幕布矩形 `{ x, y, w, h }`、地面线 `ground`、灯心 `lamp`、影人身高 `S`（横版 0.4H、竖版 0.24H）。

### `stage(ctx, s, { title })` → layout
暗处、木框（回纹边、匾额题字）、幕布（灯心亮四周暗、布纹、光斑）。缓存。画在取景变换里。

### `press(ctx, s, L, { d, fade, zoom }, draw)`
贴幕：`d` 0 贴幕清楚 … 1 离幕虚、大、淡；`fade` 额外淡出（撤片子）；`zoom` 当前取景倍数（换算模糊半径）。`draw` 里画的东西以 multiply 叠到幕布上，并裁在幕布内。

### `light(ctx, s, L, k, t)` · `finish(ctx, s)`
灯光（k 0 熄 … 1 亮，油灯轻微起伏，画在所有片子之后）；收尾颗粒与暗角（取景变换之外）。

### 景片：`floor(ctx, s, L)` · `rock(ctx, { x, ground, S, seed, color, flip })` · `tree(ctx, { x, ground, S, rot })` · `cloud(ctx, { x, y, S })` · `pavilion(ctx, { x, ground, S, sign })`
地台、山石、树、祥云、亭子（`sign` 为招牌上的镂空字）。`S` 是景片高度。

### `figure(ctx, { kind, x, ground, S, flip, walk, walkK, bow, turn, hands, rodY, hop })` → `{ neck, shoulder, top, hands }`
影人。`kind`：`porter`（短褂挑担人）/ `elder`（长袍卖货老人）。`walk` 为步态相位（null 站立），`walkK` 走路权重；`bow` 作揖弯腰 0..1；`turn` 头茬翻面（1 朝前、-1 回头）；`hands` 为双手相对肩的位置（单位身高，见 `hands.hang / pole / bow / swing(ph)`，可用 `mixHands` 混合）；`rodY` 杆尾所在的画面 y（给了才画操纵杆）。

### `carry(ctx, { at, S, flip, tilt, swing })` → `{ rear, front }` · `chicken(ctx, { x, y, S, flip, flap, t })` · `feathers(ctx, { x, y, S, k })`
扁担与两只筐（前筐青菜）；筐里的鸡（`flap` 扑腾）；飘落的羽毛。

### 自己做皮件：`hide(g, path, color, o)` · `sprite(key, S, box, draw)` · `put(ctx, sp, x, y, rot, sx)` · `shape(pts)` · `cut.*`
在贴图里用归一坐标（身高 1）画一块皮件：`o.panels` 面板镂空纹样（`lattice` 菱格、`dots` 圆点、`scales` 鳞纹、`coins` 铜钱、`stripes` 横纹），`o.holes` 孔洞，`o.slits` 刻线（`cut.curl` 云纹卷、`cut.meander` 回纹），`o.hollow` 空心（空脸、空手）。

```js
const L = wk.piying.stage(ctx, s, { title: '赶集' });
wk.piying.press(ctx, s, L, { d: 1 - k }, () => wk.piying.rock(ctx, { x: wk.lerp(-0.3 * s.W, 0.15 * s.W, k), ground: L.ground, S: 0.36 * s.H }));
wk.piying.press(ctx, s, L, {}, () => wk.piying.figure(ctx, { kind: 'porter', x, ground: L.ground, S: L.S, walk: phase, rodY: L.y + L.h + 20 * s.u }));
wk.piying.light(ctx, s, L, 1, s.gt);
```

## 性能要点

- 皮件贴图按 `S`（取整到 0.1px）缓存；同一片里影人身高保持不变，避免重复生成。
- `press` 的模糊只在 `d > 0` 时开启；离幕的片子尽量只在入场、撤场的 1–1.5 秒里出现。
