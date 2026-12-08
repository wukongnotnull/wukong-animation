# 热成像 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 温度图 | 2D 画布上用灰度画场景（亮 = 热） | 像画画一样安排温度 |
| 上色 | 着色器按铁红 / 白热色板映射，加逐帧噪点与固定条纹 | 像真实的热像仪 |
| 读数 | 直接读温度图的像素 | 数字和画面始终一致 |

不需要第三方库。温度图与着色器都按一半分辨率；1080p 一帧约 20–40 ms。

## 积木 API（`scripts/thermal.js` → `wk.thermal`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`。

### `wk.thermal.palette` · `range`
见 STYLE.md「2. 色彩」；`range` 为色标的最低、最高温（默认 [-12, 46]）。

### `map(s, scale)` · `heat(c, a)` · `v(c)` · `c(v)`
温度图与温度换算。

### `glow(g, x, y, r, c, a)` · `plume(g, x, y, h, w, c, t, seed)`
热晕与热气（画在温度图上）。

### `render(ctx, s, map, { t, white })` · `read(map, x, y)`
出片与读温度。

### `crosshair(ctx, s, x, y, temp, { hot, alpha })` · `scale(ctx, s, white)` · `hud(ctx, s, { mode, time, alpha })` · `title(ctx, text, { x, y, size, align, tracking, alpha })`
仪器界面与片名。

```js
const map = wk.thermal.map(s), g = map.ctx;
g.fillStyle = wk.thermal.heat(-8); g.fillRect(0, 0, s.W, s.H);
wk.thermal.glow(g, s.W / 2, s.H / 2, 120 * s.u, 36);
wk.thermal.render(ctx, s, map, { t: s.gt });
wk.thermal.crosshair(ctx, s, s.W / 2, s.H / 2, wk.thermal.read(map, s.W / 2, s.H / 2));
```

## 性能要点

- 读温度会从画布取像素，每帧只读一两个点。
