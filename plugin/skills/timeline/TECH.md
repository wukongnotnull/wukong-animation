# 时间线 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 年份比例尺 | d3.scaleLinear（年份 → 世界坐标） | 间隔按真实时间 |
| 取景 | 世界坐标平移 + 缩放 | 推移、推近、拉远一套写法 |
| 卡片 | 2D 画布矩形与文字 | 字清楚、好排版 |
| 图标 | 几行线描 | 风格统一，不用图片 |

每帧按取景计算位置后绘制，画面是 t 的纯函数。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/timeline.js` → `wk.tl`）

世界坐标用 `s.u` 换算（轴长 3400 × s.u），字号随缩放；工具包 API 见 `engine/kits/d3/README.md`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.tl.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `watermark(ctx, s, year, { alpha })`
纸面与背景年份。

### `view(s, { cx, zoom })`
返回 `{ X(x), Y(y), z }`。

### `axis(ctx, s, V, scale, years, k)`
时间轴。

### `event(ctx, s, V, x, ev, k, { side, hi })`
事件卡（ev = { year, title, note, icon }）。

### `now(ctx, s, V, x, { label })`
「现在」标记。

### `icons`
线描图标集。

### `title(ctx, s, str, sub, {...})` · `sample(ctx, s, text)`
片名与说明。

```js
const sc = wk.d3.lib().scaleLinear([1993, 2027], [0, 3400 * s.u]);
const V = wk.tl.view(s, { cx: sc(2000), zoom: 0.85 });
wk.tl.paper(ctx, s);
wk.tl.axis(ctx, s, V, sc, [1995, 2000, 2005], 1);
wk.tl.event(ctx, s, V, sc(1995), { year: 1995, title: '巷口开张', icon: wk.tl.icons.shop }, wk.seg(t, 0.5, 1.1));
```

## 性能要点

- 事件卡每帧重画，十几张以内都很快。
