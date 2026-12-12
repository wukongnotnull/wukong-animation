# 科幻片头 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 大气 | 自写 `ShaderMaterial` 菲涅耳壳 | 边缘亮中间透，几行代码 |
| 星空 | `Points` 固定种子 | 几千颗星一次绘制 |
| 镜头光 | 2D 径向渐变 + 横线 + 鬼影 | 可控、便宜 |
| 宽银幕 | `wk.post.matte` | 统一的电影感 |

场景只建一次，每帧改主光、行星自转、飞船与相机，再画镜头光与后期。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–300 ms（行星贴图第一次生成约 1 秒）。

## 积木 API（`scripts/scifi.js` → `wk.sf`）

长度参数是世界单位（行星半径 10），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.sf.palette`
见 STYLE.md「2. 色彩」。

### `planetArt({ w, h, seed })` · `planet(parent, { r, seed })`
行星贴图；返回 `{ group, surface, atmo }`，`atmo.material.uniforms.sunDir` 设恒星方向。

### `stars(parent, { n, r, seed })`
星空。

### `ship(parent)`
飞船，朝 -z。

### `flare(ctx, s, p, k)`
恒星与镜头光（在 3D 之后画）。

### `title(ctx, s, str, sub, { x, y, alpha, sweep, size })` · `grade(ctx, s)`
金属片名；颗粒、暗角与遮幅。

```js
const st = wk.three.scene('space', (T) => { const scene = new T.Scene(); wk.sf.stars(scene); const pl = wk.sf.planet(scene); pl.group.position.set(0, -10.6, -6);
  const key = new T.DirectionalLight('#FFF6E0', 3.2); key.position.set(-50, 4, -200); scene.add(key); return { scene, cam: wk.three.perspective(30) }; });
ctx.fillStyle = wk.sf.palette.space; ctx.fillRect(0, 0, s.W, s.H);
wk.three.look(st.cam, [0, 0.2, 6], [0, 0.8, -40]);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'aces' });
wk.sf.flare(ctx, s, wk.three.project(st.cam, [-50, 4, -200], s), 1);
wk.sf.grade(ctx, s);
```

## 性能要点

- 行星贴图 1024×512 逐像素算噪声，只生成一次。
- 星星 2500 颗足够，再多会糊成灰。
