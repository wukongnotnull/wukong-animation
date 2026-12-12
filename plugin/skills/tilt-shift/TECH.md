# 移轴微缩 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 浅景深 | 2D 后期：多级 `ctx.filter = blur()` + 渐变遮罩 | 比 3D 景深快，带宽和位置好控制 |
| 模型感 | `wk.post.tone` 加饱和与对比 | 统一的玩具色 |
| 快动作 | 取模循环的位置函数 | 画面仍是 t 的纯函数 |
| 城市 | 程序生成的街区 | 换种子就是另一座城 |

场景只建一次，每帧改车与火车的位置、灯光和相机，再做后期。无头浏览器里 WebGL 是软件渲染，加后期 1080p 一帧约 200–350 ms。

## 积木 API（`scripts/tiltshift.js` → `wk.tilt`）

长度参数是世界单位（街区宽 6），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.tilt.palette`
见 STYLE.md「2. 色彩」。

### `blur(ctx, s, { focus, band, max, angle })`
focus 清楚带中心（高度比例）；band 半高；max 最远处模糊半径（1080p 像素）。

### `grade(ctx, s, { saturate, contrast })`
微缩调色（依赖 film-post）。

### `city(parent, { n, block, road, seed })`
返回 `{ group, houses, windows, winMat, span, pitch, road }`；`winMat.emissiveIntensity` 控制窗光。

### `car(parent, color)` · `tree(parent, pos, h)`
小车、树。

### `loop(t, speed, offset, length)`
循环位置（-length/2 … length/2）。

### `text(ctx, str, {...})`
白字柔影。

```js
const st = wk.three.scene('town', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { hemi: ['#fff', '#8D96A3', 1.3], key: { area: 26 } });
  const city = wk.tilt.city(scene, { n: 5, seed: 1 }); return { scene, city, cam: wk.three.perspective(32) }; });
wk.three.look(st.cam, [0, 30, 30], [0, 0, 2]);
wk.three.draw(ctx, s, st.scene, st.cam);
wk.tilt.grade(ctx, s);
wk.tilt.blur(ctx, s, { focus: 0.52, band: 0.09, max: 16 });
```

## 性能要点

- 四级模糊每级一张整幅离屏画布，内存约 4 × W × H × 4 字节。
- 窗户是很多小盒子，5×5 街区约 300 个；更大的城用实例化网格。
