# 赛博朋克 HUD · 技术说明

## 为什么分两层画

城市先落到主画布；所有面板画在一张透明画布上，便于只让玻璃发光。推近扫描盘时两层取景幅度不同，推近窗时又能保持旁边数字原大。楼群由二维窗格和视差构成，不需要 3D 场景。`canvas2d` 提供缓存、离屏画布及颜色，`film-post` 提供 CRT 细线与颗粒；不需要外部字体接口、数据源或图像素材。

## 积木 API

[scripts/hud.js](scripts/hud.js) 注册 `wk.hud`。以下 `ctx` 为 Canvas 2D 上下文，`s` 为镜头状态，`t` 单位秒；位置和宽高是当前画布像素，`u` 传 `s.u`。示范片用 `s.start + t` 取得全片时间。同一秒数可直接跳到，不要在渲染中累加相位。

| 积木 | 参数与用法 |
|---|---|
| `camera(s, keys, t)`、`blend(a, b, k)` | `keys` 至少两个，按时间排列，格式 `[秒, [中心横比, 中心纵比, zoom]]`；返回 `{cx, cy, zoom}`。倍率按对数插值。 |
| `apply(ctx, s, view)`、`toScreen(s, view, x, y)` | 前者替换当前变换，后者不画图，只返回同一取景下的屏幕点。 |
| `city(ctx, s, view, {t, seed, tower})`、`towerWindow(tower, i, j)` | `tower` 的 `x,y,w` 是像素，`cols,rows` 为格数，`target` 是从 0 数起的 `[列, 行]`；`towerWindow` 返回窗心与宽高。它读的是同一套布景尺寸，不做图像识别。 |
| `layer(s)`、`chamfer(ctx, x, y, w, h, cut)` | 创建本帧的透明界面层；`chamfer` 只建切角路径，需要调用方填色或描边。 |
| `panel(ctx, {x,y,w,h,open,title,draw,u})` | `open` 在 0–1 间变化；`draw(g, inner, k)` 在裁好的内容区内绘制，`inner` 给出内框的绝对位置和宽高。 |
| `ring(ctx, {x,y,r,t,open,u})`、`frame(ctx,s,{k})` | 中央刻度环、四角边标；环半径已是像素。 |
| `radar(ctx, {x,y,r,t,blips,target,lockAt,u})` | `blips` 是手写的 `[角度（弧度）, 相对半径]` 列表；在 `lockAt` 时给索引 `target` 的点染色。 |
| `hex` / `bars` / `wave` | 都取 `(ctx,{x,y,w,h,t,seed,u})`。`hex.speed` 为每秒滚动行数；`bars.n` 为条数、`rate` 为每秒跳变次数。 |
| `jumpNum(a,b,k,t,opts)`、`readout(ctx,{x,y,label,value,size,u})` | 前者返回定宽字符串，`k=1` 不再扰动；后者在同一锚点排小标签与大数字。 |
| `lock(ctx,{x,y,size,k,t,lockedAt,label,u})` | 锚点用屏幕坐标，`size` 是收紧后的半边长；`lockedAt` 与 `t` 用同一时间轴。 |
| `statusbar(ctx,{x,y,w,h,k,items,u})` | 从中间展开单行切角条；`items` 传短字符串数组，长度需在本版画幅中排得下。 |
| `compose(ctx,s,L,{t,alpha,glitch,sweep,glow})` | 合成光晕与清晰的界面原图，再画故障横带、扫描线和颗粒。`glitch` 是强度，`sweep` 是扫线周期（秒，0 表示关）。已含 `glitch(ctx,s,{k,t,seed})`，无需再叠一次。 |

例如先铺城、开一个扫描面板，再合成；这里的光点来自字面量：

```js
const H = wk.hud, u = s.u;
H.city(ctx, s, { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, { t, seed: 7 });
const L = H.layer(s);
H.panel(L.ctx, {
  x: .08 * s.W, y: .12 * s.H, w: .42 * s.W, h: .6 * s.H,
  open: wk.seg(t, 0, 1), title: '扫描 · 示意', u,
  draw(g, r) {
    H.radar(g, { x: r.x + r.w / 2, y: r.y + r.h / 2, r: Math.min(r.w, r.h) * .45,
      blips: [[1.1, .65]], t, u });
  },
});
H.compose(ctx, s, L, { t, glow: .7 });
```

## 性能与排版

- 天空一次缓存，远楼两层按尺寸和种子缓存；近楼与百叶保留矢量轮廓，推大不糊。变化的 HUD 不塞进静态缓存。
- 光晕在半宽半高的离屏层模糊，原字和边线在其上单独合成。只有 `glitch > 0` 才复制整帧作横带；不要再给每个字单独做模糊。
- 先在 `s.W`、`s.H` 上排版，再做取景变换。画窗旁的标记前重置界面变换，使用**城市**取景的 `toScreen`。新片如有竖版，按 [画幅重排规则](STYLE.md#画幅重排规则) 另排面板，示范片仅含横版。
