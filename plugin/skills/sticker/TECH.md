# 表情包贴纸 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 白边 | 图案朝 24 个方向偏移叠加后整体填白，再盖上原图 | 任意形状都能模切 |
| 缓存 | 一张贴纸的两帧各存一张离屏画布 | 每帧只做贴图 |
| 投影 | Canvas 阴影 | 贴纸浮在桌面上 |

不需要 WebGL 或第三方库。1080p 一帧约 3–6 ms。

## 积木 API（`scripts/sticker.js` → `wk.sticker`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。

### `wk.sticker.palette`
见 STYLE.md「2. 色彩」。

### `bg(ctx, s)` · `pop(k)`
波点底、弹出曲线。

### `blob(g, R, { face, arm, f })` · `prop(g, kind, x, y, r)` · `word(g, text, x, y, size, color)`
芽团（`face`：`smile` / `happy` / `laugh` / `wink` / `sleep` / `cry` / `love`；`arm`：`down` / `up` / `wave` / `salute` / `cheek`）、小道具、词。

### `cut(key, size, draw, border)` · `emote(def, f)` · `label(id, text, size, color)`
模切并缓存（返回画布）；`def` 为 `{ id, size, face, arm, word, color, props }`。

### `place(ctx, img, { x, y, scale, rot, sx, sy, alpha, u })`
贴到画面上。

```js
const f = Math.floor(s.gt * 4) % 2;
const img = wk.sticker.emote({ id: 'haha', size: 370 * s.u, face: 'laugh', arm: 'up', word: '哈哈哈', color: wk.sticker.palette.red }, f);
wk.sticker.place(ctx, img, { x: s.W / 2, y: s.H / 2, scale: wk.sticker.pop(k), rot: f ? 0.07 : -0.07, u: s.u });
```

## 性能要点

- 贴纸按 key 缓存；`id` 相同而内容不同会取到旧图，换内容要换 `id`。
