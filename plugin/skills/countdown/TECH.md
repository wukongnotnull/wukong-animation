# 倒计时分屏 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 分屏与重排 | 归一化矩形表 + 逐格插值 | 版式是数据，换画幅只换一张表；重排是进度的纯函数 |
| 传送带 | 同一格画两个实例（滑出的旧格、滑入的新格） | 避免格子互相穿越，改动面积小一半 |
| 文字进场 | `svg-gsap` 的 `line` / `paragraph` | 整行升起、自动换行 |
| 插画 | Canvas 2D 路径 + 统一描边，画在设计稿坐标里 | 格子比例变了也只是等比缩放；线缆用 `canvas2d` 的 `smoothPath` |

不需要 WebGL 或第三方库（`svg-gsap` 不引入 gsap）。1080p 一帧约 4–10 ms。

## 积木 API（`scripts/countdown.js` → `wk.countdown`）

长度参数都是已乘 `s.u` 的像素；插画基本形用设计稿坐标（由 `fit` 缩放）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.countdown.palette` · `colors` · `blend(a, b, k)`
色板、条目色数组、两色混合。

### `layouts(s)` → `{ A, B, C, D, E }` · `closed(L)` · `gap(s)`
每种版式是 `{ num, art, text }` 三个像素矩形；`closed` 给出开场用的合上状态；`gap` 是分隔线粗细。

### `mix(a, b, k)` → `{ num, art, text }`
滑动重排：三格错开起步（数字格 0–0.75、插画格 0.12–0.87、文字格 0.25–1），`sineInOut`。

### `shuffle(s, a, b, k, wrap)` → `{ num: [...], art: [...], text: [...] }`
每格返回一到两个 `{ r, which }`：`which` 为 `mix`（同一格变形）、`old`（滑出的旧格）、`new`（滑入的新格）。`wrap` 如 `{ num: 'left' }`：数字格向左滑出、从右边回来；不给 `wrap` 时等同于 `mix`。

### `frame(ctx, s)` · `cell(ctx, s, r, color, draw)`
墨色底；一格（`draw(ctx, 内框)` 在裁切内执行）。

### `digit(ctx, s, r, { to, from, k, color, label, foot })` · `text(ctx, s, r, { title, body, k, alpha, accent, color })`
超大数字（给 `from` 即翻牌）；文字格内容（垂直居中，字号随格子自适应）。

### `dots(ctx, s, { n, at, colors, k })` · `tag(ctx, s, r, { text, alpha })`
总进度（`at` 可带小数表示正在换）；「示意」角标。

### `fit(ctx, r, dw, dh, draw, mode)` · `box` · `disc` · `poly` · `wire` · `sparkle`
`fit` 把 `dw × dh` 的设计稿等比放进格子并居中（`mode` 为 `cover` 时铺满）。`box(ctx, x, y, w, h, r, fill, lw)`、`disc(ctx, x, y, r, fill, lw, ry)`、`poly(ctx, pts, fill, lw)` 填色并描墨边（`lw` 缺省 7，传 0 不描）；`wire(ctx, pts, color, w, smooth)` 画带墨边的粗线；`sparkle(ctx, x, y, r, k, color)` 画闪光。

```js
const D = wk.countdown, L = D.layouts(s);
const T = D.shuffle(s, L.A, L.B, k, { num: 'left' });       // 数字格从左滑出、右边滑入
D.frame(ctx, s);
for (const t of T.num) D.cell(ctx, s, t.r, t.which === 'old' ? D.colors[0] : D.colors[1], (c, r) => D.digit(c, s, r, { to: t.which === 'old' ? 4 : 3 }));
D.cell(ctx, s, T.art[0].r, D.palette.paper, (c, r) => D.fit(c, r, 1200, 680, () => D.box(c, 60, 200, 1080, 44, 8, D.palette.wood)));
```

## 性能要点

- 重排期间插画格里先盖一层纸色（示范片的 `veil`），既省掉带画移动的帧差，也少画一遍。
- 插画每帧重画，形状数量控制在一两百个以内；线缆的平滑采样间距 8。
- 同一时刻最多画两幅插画（旧的褪去、新的显出），不要同时保留更多。
