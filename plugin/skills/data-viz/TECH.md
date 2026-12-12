# 数据可视化 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 比例尺与生成器 | d3（scaleLinear / scaleBand / line / area / pie） | 标准、可靠 |
| 线条生长 | `wk.d3.record` 记录成折线后按长度画 | 任意曲线都能生长 |
| 画布 | 2D 画布绘制 | 与其他风格同一套管线，字清楚 |
| 数字 | `d3.format` | 千分位、百分比统一 |

每帧重新计算比例尺与路径（很便宜），画面是 t 的纯函数。1080p 一帧约 20–40 ms。

## 积木 API（`scripts/dataviz.js` → `wk.dv`）

字号与线宽按 1080p 写、乘 `s.u`；工具包 API 见 `engine/kits/d3/README.md` 与 `engine/kits/svg-gsap/README.md`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.dv.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)`
纸面背景。

### `heading(ctx, s, title, note, { x, y, k })`
结论式标题与说明。

### `note(ctx, s, p, title, sub, { k, dx, dy, color })`
细线注释。

### `bigNumber(ctx, s, value, k, { x, y, unit, label, format, size })`
滚动的大数字。

### `donut(ctx, s, values, k, { cx, cy, r, w, hi, colors })`
环形图。

### `source(ctx, s, text)`
右下角来源。

```js
const d3 = wk.d3.lib(), x = d3.scaleLinear([0, 10], [200, 1700]), y = d3.scaleLinear([0, 100], [900, 300]);
wk.dv.paper(ctx, s);
wk.d3.axis(ctx, x, { at: 900, size: 22 * s.u });
const pts = wk.d3.record((c) => d3.line().x((d, i) => x(i)).y(y).curve(d3.curveMonotoneX).context(c)(data))[0];
wk.d3.stroke(ctx, pts, wk.seg(t, 0.5, 2.5), { color: wk.dv.palette.accent, width: 5 * s.u });
wk.dv.source(ctx, s);
```

## 性能要点

- 路径每帧重新记录，几百个点以内都很快。
- 网格线用 1px，不要每帧画上千条。
