# 90 年代港片霓虹 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 发光字 | 2D 画布多层 `shadowBlur` + 不受光材质 | 灯管感 |
| 倒影 | 镜像组 + 半透明地面 | 比反射渲染便宜 |
| 残影 | 同一帧里按更早时刻重画再叠 | 画面仍是 t 的纯函数 |
| 港片色 | `soft-light` 青绿 + `screen` 品红 + bloom | 一步出味道 |

场景只建一次，每帧改招牌亮度、车与相机；抽帧叠印的镜头每帧渲染 4 次。无头浏览器里 WebGL 是软件渲染，1080p 一帧约 150–300 ms，叠印镜头约 4 倍。

## 积木 API（`scripts/hkneon.js` → `wk.hk`）

长度参数是世界单位（街宽 8），字号按 1080p 写、乘 `s.u`。工具包 API 见 `engine/kits/three/README.md`。

### `wk.hk.palette`
见 STYLE.md「2. 色彩」。

### `signArt(text, { color, vertical, size, board, frame })`
招牌画布。

### `sign(parent, canvas, height, pos, { rotY, color })`
返回 `{ group, mat, halo }`，逐帧改 `mat.opacity`、`halo.material.opacity` 控制亮度。

### `facadeArt({ w, h, seed })`
楼面窗格贴图。

### `smear(ctx, s, t, draw, { n, dt })`
抽帧叠印；draw(ctx, t) 画一整帧。

### `grade(ctx, s, { bloom, grain })` · `title(ctx, s, str, sub, {...})`
调色；霓虹片名。

```js
const st = wk.three.scene('street', (T) => { const scene = new T.Scene(); wk.three.lights(scene, { ambient: ['#6FA8A0', 0.25] });
  const sg = wk.hk.sign(scene, wk.hk.signArt('冰室', { vertical: true, color: wk.hk.palette.cyan }), 2.6, [-3, 5, -4], { rotY: 0.8 }); return { scene, sg, cam: wk.three.perspective(40) }; });
ctx.fillStyle = wk.hk.palette.sky; ctx.fillRect(0, 0, s.W, s.H);
wk.three.look(st.cam, [0, 1.6, 9], [0, 4, -12]);
wk.three.draw(ctx, s, st.scene, st.cam, { tone: 'aces' });
wk.hk.grade(ctx, s);
```

## 性能要点

- 招牌画布 160px 字号就够，太大会占显存。
- 抽帧叠印只用在需要的镜头。
