# 显微镜 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 细胞 | 着色器里的 Voronoi 网格（每格一个细胞，位置随时间轻晃），按距离算胞膜、胞质、细胞核 | 不需要贴图，任意倍率都清晰 |
| 分裂 | 两个圆的平滑并集，随进度分开、颈部变细；中途细胞核变成一条染色体板 | 示意性的有丝分裂 |
| 失焦 | 2D 画布的模糊滤镜 | 简单可控 |
| 仪器层 | 2D 画在最上层 | 读数和标注保持清晰 |

不需要第三方库。着色器按一半分辨率渲染；无头浏览器里 1080p 一帧约 60–100 ms。

## 积木 API（`scripts/microscope.js` → `wk.scope`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`。

### `wk.scope.palette`
见 STYLE.md「2. 色彩」。

### `sample(ctx, s, { t, view, cell, div, blur, quality })`
`div` 为 `{ x, y, r, k }`（k 0..1 分裂进度）；`blur` 为失焦半径（画面像素）。

### `eyepiece(ctx, s, r)` · `reticle(ctx, s, r, alpha)` · `readout(ctx, s, { mag, mode, len, label, alpha })`
目镜、分划线、读数。

### `callout(ctx, s, from, to, text, k)` · `title(ctx, text, { x, y, size, family, weight, align, tracking, alpha, color })`
标注与片名。

```js
const R = 0.46 * s.H;
wk.scope.sample(ctx, s, { t: s.gt, view: { cx: s.W / 2, cy: s.H / 2, zoom: 2.6 }, blur: 0 });
wk.scope.reticle(ctx, s, R);
wk.scope.eyepiece(ctx, s, R);
wk.scope.readout(ctx, s, { mag: '×400', len: 130 * s.u, label: '20 µm' });
```

## 性能要点

- 失焦模糊在 2D 画布上做，半径越大越慢。
