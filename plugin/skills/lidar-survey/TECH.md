# 激光点云 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 点 | JS 里按固定种子生成一次，存成 Float32Array | 每帧只做投影，确定可复现 |
| 投影 | 绕目标点的相机 + 透视投影，点大小随深度变化 | 有深度的三维漫游 |
| 绘制 | 按颜色分桶，每桶一次 fill 画许多小方块 | 几万个点在 2D 画布上也够快 |
| 扫描 | 按到扫描仪的距离决定显示与前沿 | 一圈圈扫出来 |

不需要 WebGL 或第三方库（规划表原写 webgl：webgl 工具包只画全屏着色器，点云用 2D 画布更直接）。约 4 万点，1080p 一帧约 15–30 ms。

## 积木 API（`scripts/lidar.js` → `wk.lidar`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.lidar.palette` · `ramp`
见 STYLE.md「2. 色彩」。

### `cloud()` · `surface(C, rng, n, f, kind)` · `tree(C, rng, x, z, y0, h, r)`
点云容器（`add(x, y, z, kind)`、`done()`）与撒点。

### `camera(look, angle, elev, dist)` · `project(s, cam, p, fov)`
相机与投影。

### `draw(ctx, s, C, { cam, fov, hmin, hmax, origin, reach, front, size })`
画点云，返回画出的点数。

### `scanner(ctx, s, cam, at, t, fov)` · `measure(ctx, s, cam, a, b, label, k, fov)` · `hud(ctx, s, { title, points, mode, hmin, hmax, alpha })` · `title(ctx, text, { x, y, size, weight, color, align, alpha })`
扫描仪、尺寸线、读数、片名。

```js
const C = wk.lidar.cloud(), rng = wk.rng(1);
wk.lidar.surface(C, rng, 20000, (a, b) => [-30 + a * 60, 0.3 * Math.sin(a * 9), -30 + b * 60]);
const P = C.done(), cam = wk.lidar.camera([0, 0, 0], s.gt * 0.1, 0.4, 40);
wk.lidar.draw(ctx, s, P, { cam, hmin: -1, hmax: 6, origin: [0, 0, 0], reach: s.gt * 8 });
```

## 性能要点

- 点数是主要开销；超过 10 万点时考虑降低密度或只画画面内的部分。
