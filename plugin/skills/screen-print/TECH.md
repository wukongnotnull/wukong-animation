# 丝网版画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 一版墨 | 离屏层画形 → source-in 染色 → destination-out 空点 → 刮印遮罩 → multiply 叠印 | 一个函数覆盖丝网印刷的全部特征 |
| 网点 | `film-post` 的 `halftone` | 与网点档案、孔版共用 |
| 刮印 | 随进度下移的遮罩加刮板条 | 是进度的纯函数 |

不需要 WebGL 或第三方库。1080p 一帧约 20–35 ms（每版一次整幅合成）。

## 积木 API（`scripts/screenprint.js` → `wk.screenprint`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.screenprint.palette`
见 STYLE.md「2. 色彩」。

### `paper(ctx, s)`
纸（缓存）。

### `ink(ctx, s, draw, { color, progress, offset, seed, opaque })`
印一版墨；`draw(g)` 在离屏层上用任意颜色画出这一版的形。

### `squeegee(ctx, s, pr)` · `dots(clip, { x, y, w, h, step, density })` · `text(g, text, { x, y, size, family, weight, align })`
刮板、网点形、标题形。

```js
wk.screenprint.ink(ctx, s, (g) => { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); }, { color: '#F6C343', progress: k, seed: 1 });
wk.screenprint.squeegee(ctx, s, k);
```

## 性能要点

- 每版一次整幅离屏合成，一帧 5 版以内。
