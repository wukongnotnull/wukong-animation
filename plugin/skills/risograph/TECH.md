# 孔版印刷 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 一版油墨 | 离屏层画形 → source-in 染色 → 粗颗粒挖空 → 印出遮罩 → multiply 叠印 | 半透明叠印是孔版的核心 |
| 网点 | `film-post` 的 `halftone` | 与丝网、网点档案共用 |
| 送纸 | 整页平移加轻微旋转 | 进度的纯函数 |

不需要 WebGL 或第三方库。1080p 一帧约 20–35 ms。

## 积木 API（`scripts/riso.js` → `wk.riso`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.riso.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)` · `feed(s, k)`
纸与送纸变换（返回 `(ctx) => void`）。

### `ink(ctx, s, draw, { color, progress, offset, seed, alpha })`
印一版；`draw(g)` 用黑色画形，可用 `globalAlpha` 表示淡色。

### `gradientDots(g, { x, y, w, h, step, d0, d1, angle })` · `leaf(g, cx, cy, S, rot)` · `text(g, text, { x, y, size, family, weight, align })`
网点渐变、叶片、文字（都画在版的离屏层上）。

```js
wk.riso.ink(ctx, s, (g) => { wk.riso.leaf(g, x, y, S, -0.5); }, { color: wk.riso.palette.blue, progress: k, offset: [4, -3] });
```

## 性能要点

- 每版一次整幅合成；颗粒纹理缓存。
