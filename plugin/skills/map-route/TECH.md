# 地图路线 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 投影 | d3.geoMercator + geoPath 画到画布 | 标准地图投影 |
| 路线 | d3.geoInterpolate 大圆弧 | 航线自然弯曲 |
| 推拉 | 改投影中心与缩放 | 矢量地图任意缩放都清晰 |
| 示意地形 | `wk.d3.land` 噪声轮廓 | 不涉及真实地图数据 |

每帧按取景重新投影、记录路径并绘制（几块陆地 + 经纬网很快），画面是 t 的纯函数。1080p 一帧约 30–60 ms。

## 积木 API（`scripts/maproute.js` → `wk.mr`）

坐标是经纬度，字号与线宽按 1080p 写、乘 `s.u`；工具包 API 见 `engine/kits/d3/README.md`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.mr.palette`
见 STYLE.md「2. 色彩」。

### `projection(s, { center, zoom })`
墨卡托投影。

### `map(ctx, s, proj, land, { k })`
海面、经纬网、陆地与海岸线。

### `city(ctx, s, p, name, { k, t, side, sub })`
城市点与名字。

### `arc(proj, a, b, n)` · `route(ctx, s, pts, k, { ghost, plane })`
大圆弧折线；画路线。

### `km(a, b)` · `odometer(ctx, s, km, label, {...})`
大圆距离；里程牌。

### `title(ctx, s, str, sub, {...})` · `sample(ctx, s)`
片名与「示意」。

```js
const land = wk.d3.land({ seed: 1, lon: [95, 140], lat: [8, 42], n: 4 });
const proj = wk.mr.projection(s, { center: [116, 26], zoom: 1.2 });
wk.mr.map(ctx, s, proj, land);
wk.mr.route(ctx, s, wk.mr.arc(proj, [102, 30], [118, 34]), wk.seg(t, 0.5, 3));
wk.mr.city(ctx, s, proj([102, 30]), '青港', { t: s.gt, side: -1 });
```

## 性能要点

- 陆地多边形每块 72 个点就够；真实 GeoJSON 要先简化。
