# 晶体宝石 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 形状 | 17 个平面加一个圆柱相交的距离场 | 明亮式切割的台面、冠部、亭部 |
| 透射 | 折射进内部，在内部最多反射 3 次再射出 | 宝石内部的光路 |
| 火彩 | 红、绿、蓝三种折射率各算一次 | 射出时颜色分开 |
| 环境 | 程序生成的灯板、顶光、轮廓光 | 不需要环境贴图 |

不需要第三方库。着色器按一半分辨率渲染；无头浏览器里 1080p 一帧约 200–400 ms。

## 积木 API（`scripts/crystal.js` → `wk.gem`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`。

### `wk.gem.palette`
见 STYLE.md「2. 色彩」。

### `render(ctx, s, { yaw, tilt, dist, tint, light, t, quality })`
`tilt` 默认 0.35（看得到台面）；`dist` 默认 4.6；`light` 灯光绕转角度。

### `sparkle(ctx, x, y, r, k, color)` · `glints(ctx, cx, cy, R, t, { n, size, k, seed, color })` · `title(ctx, text, { x, y, size, family, weight, align, tracking, alpha, color })`
星芒与文字。

```js
wk.gem.render(ctx, s, { yaw: s.gt * 0.32, dist: 5.6, tint: wk.gem.palette.sapphire, light: s.gt * 0.25, t: s.gt });
wk.gem.glints(ctx, s.W / 2, 0.42 * s.H, 240 * s.u, s.gt, { n: 7, size: 120 * s.u });
```

## 性能要点

- 透射要为三种颜色各走一遍内部光路，是最慢的一步。
