# 电视新闻包装 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 条带、字幕条、滚动条、图表卡 | Canvas 2D 路径 + 矩形裁切 | 展开、滑出、扫过都是进度的纯函数，可任意跳帧 |
| 标题逐字升起、整行升起、遮罩揭开 | `svg-gsap` 的 `chars` / `line` / `reveal` | 排版进场现成可用，不引入 gsap |
| 演播室底、示意画面的天空 | `wk.c2d.cached` 缓存 | 渐变与点阵只画一次；光带、同心弧每帧画 |
| 示意插画 | 矢量形每帧重画 | 扁平色块，推拉时仍然锐利 |

不需要 WebGL 或第三方库。1080p 一帧约 4–10 ms。

## 积木 API（`scripts/newspack.js` → `wk.newspack`）

长度参数都是已乘 `s.u` 的像素；进度参数 `k`、`out` 都是 0..1。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/svg-gsap/README.md`。

### `wk.newspack.palette` · `SLANT` · `safe(s)`
色板见 STYLE.md「2. 色彩」。`SLANT`（0.3）是全片斜带与斜边共用的倾斜量。`safe(s)` → `{ x, y, tick }`：左右边距、上边距、滚动条高度。

### `bg(ctx, s, { t, arcs })`
演播室底，每帧第一句：深蓝渐变与点阵（缓存）、两条缓慢漂移的斜向光带、右侧一组慢转的同心弧（`arcs: false` 关掉，图表卡下面用）。

### `bands(ctx, s, k)`
片头的斜向条带：五条宽窄不一的蓝、浅蓝、白、警示色条带依次从左扫到右。

### `title(ctx, s, { k, name, en, sub, size, cx, cy })`
定版：玻璃底板从左揭开，台标画出，栏目名逐字升起，警示色短杠与细线划出，再出英文名（左）与副题（右）。英文名排不下时自动收紧字距、缩小字号。

### `logo(ctx, cx, cy, r, { k, color })` · `glass(ctx, rect, { alpha, radius, u })`
几何台标（圆环、地平线、升起的半圆）；玻璃板（淡渐变、细边、顶边高光）。

### `lowerThird(ctx, s, { k, out, tag, title, sub, y })` → `{ x, y, w, h }`
下三分之一字幕条：警示色竖条升起，白色标题条向右展开（右端斜边）、标题升起，深蓝副题条从下面滑出，小角标最后升出；`out` 时整组向左收回。

### `ticker(ctx, s, { k, items, t, label, time, speed })`
底部滚动条：整条从底边升起；左端警示色标签，中间条目匀速向左滚动，右端蓝底时间（冒号每秒闪一次）。`t` 用 `s.gt`。

### `bug(ctx, s, { name, k })` · `sample(ctx, s, { k, text })`
左上台标角标、右上「示意」角标。

### `card(ctx, s, { k, tag, title, sub }, draw)` → 内容区 `{ x, y, w, h }`
全屏图表卡：玻璃底板自上而下揭开，卡头是警示色小标签、标题、右侧副题与一道划出的细线；`draw(ctx, body)` 里画图表。

### `bars(ctx, s, rect, data, { k, min, max, unit, hi, barW })` → `[{ x, top }]`
柱状图：柱子依次从基线长起，柱顶数值跟着数上去；`hi` 指定的那根用警示色。`data` 为 `[{ value }]`。

### `icon(ctx, kind, cx, cy, size, { t, k })`
天气图标：`sun` 晴、`partly` 晴间多云、`cloud` 多云、`rain` 小雨；光芒慢转、云轻移、雨滴下落由 `t` 驱动。

### `wipe(ctx, s, k)` · `shade(ctx, s, { top, bottom })`
扫屏转场：带台标的深蓝斜板从左扫过整屏，`k` 0→0.5 盖满、0.5→1 揭开，前沿与后沿各带三道细带。`shade` 给满幅示意画面上下各压一层淡深蓝，让角标与字幕条压得住。

```js
// 主画面：示意插画之上依次叠字幕条、角标、滚动条、扫屏
drawCity(ctx, s);
wk.newspack.shade(ctx, s);
wk.newspack.lowerThird(ctx, s, { k: wk.seg(t, 1.0, 2.2), out: wk.seg(t, 4.0, 4.5), tag: '晨间头条', title: '云川市今晨放晴', sub: '画面为示意' });
wk.newspack.bug(ctx, s, { name: '晨间播报' });
wk.newspack.sample(ctx, s);
wk.newspack.ticker(ctx, s, { items: ['条目一', '条目二'], t: s.gt, label: '快讯', time: '07:30' });
wk.newspack.wipe(ctx, s, wk.seg(s.gt, 8.0, 9.0)); // 切点在 8.5 秒
```

## 性能要点

- 全片共用的包装层（角标、「示意」、滚动条、扫屏）写进片内 `shots/common.js`，按全片时间 `s.gt` 走，跨镜头才不会断。
- 帧差主要来自同时移动的亮色细带条数：片头条带五条、扫屏每侧三条已接近 `diff_max: 36` 的上限，不要再加。
- 示意插画里楼房的宽高与亮窗只算一次（按种子记在内存里），每帧只画矩形。
