# 网点档案 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 网点照片 | 深浅函数 + `film-post` 的 `halftone` | 不需要真实照片，任何画面都能写成深浅函数 |
| 打字机 | 逐字绘制，每字固定种子的抖动 | 纯函数，可 seek |
| 纸与桌 | 缓存的纸纹与木纹 | 只画一次 |

不需要 WebGL 或第三方库。1080p 一帧约 20–40 ms（网点照片约几千个点）。

## 积木 API（`scripts/dossier.js` → `wk.dossier`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.dossier.palette`
见 STYLE.md「2. 色彩」。

### `desk(ctx, s)` · `folder(ctx, s, { x, y, w, h, label })` · `page(ctx, s, { x, y, w, h, clip })`
桌面、档案夹、纸页。

### `photo(ctx, { x, y, w, h, step, dark, develop, frame, u })`
网点照片；`dark(x, y)` 返回 0..1。

### `type(ctx, lines, { x, y, size, lead, progress, u })` · `redact(ctx, x, y, w, h, k)` · `stamp(ctx, s, { x, y, text, size, rot, progress })`
打字机、涂黑、印章。

### `finish(ctx, s)`
档案后期。

```js
wk.dossier.photo(ctx, { x, y, w, h, step: 9 * s.u, dark: (px, py) => py > y + h * 0.6 ? 0.7 : 0.15, develop: k, u: s.u });
wk.dossier.type(ctx, ['编号：0451'], { x: tx, y: ty, size: 27 * s.u, progress: k2, u: s.u });
```

## 性能要点

- 网点数 = 照片面积 ÷ 步长²，步长 8–10px 为宜。
