# 光线行进抽象 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 场景 | 片元着色器光线行进距离场（最多 90 步） | 无模型、无贴图 |
| 融合 | 平滑最小值（smooth min），颜色按距离加权混合 | 软糖一样的接缝 |
| 光照 | 软阴影（32 步）、5 次采样的接触暗角、边缘光 | 柔和的影棚光 |
| 分辨率 | 着色器按一半分辨率渲染后放大 | 软件渲染也能接受的速度 |

不需要第三方库。无头浏览器里 WebGL 是软件渲染，1080p（半分辨率着色）一帧约 150–300 ms。

## 积木 API（`scripts/raymarch.js` → `wk.ray`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`。

### `wk.ray.palette`
见 STYLE.md「2. 色彩」。

### `render(ctx, s, { cam, look, fov, spheres, torus, box, blend, colors, quality })`
`spheres` 每项 `[x, y, z, r]`（最多 4 个，地面在 y = -1）；`torus` 为 `{ pos, R, r, rx, rz }`；`box` 为 `{ pos, size, ry, rz }`；`colors` 依次给 4 个球、圆环、方块。

### `orbit(look, angle, dist, h)` · `title(ctx, text, { x, y, size, family, weight, align, tracking, alpha, color })`
绕转相机与片名。

```js
wk.ray.render(ctx, s, { cam: wk.ray.orbit([0, -0.2, 0], s.gt * 0.2, 7, 2.4), look: [0, -0.3, 0], spheres: [[-0.6, -0.4, 0, 0.6], [0.3, -0.5, 0, 0.5]], blend: 0.4 });
```

## 性能要点

- 每个像素最多 90 步行进加 32 步阴影，几何体越多越慢；`quality` 是最有效的提速手段。
