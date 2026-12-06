# 16-bit RPG · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 地图 | 字符网格 + 图块函数 | 改地图只改字符 |
| 屏幕层 | 第二张同尺寸缓冲（key 区分）+ overlay 放大 | 界面与地图分层 |
| 中文 | `wk.px.cjk` 硬边化 | 像素字体的近似 |

不需要 WebGL 或第三方库。1080p 一帧约 5–15 ms。

## 积木 API（`scripts/rpg.js` → `wk.rpg`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/pixel/README.md`。

### `wk.rpg.palette` / `W` / `H` / `T`
调色板与缓冲尺寸（320×180，图块 16）。

### `tile(g, kind, x, y, t, seed)` · `map(g, rows, t)` · `tree(g, x, y)` · `house(g, x, y)`
地图元素。

### `hero(g, x, y, dir, step)` · `elder(g, x, y)` · `chest(g, x, y, open)`
角色与宝箱。

### `dialog(g, { name, lines, count, t, rise })` · `banner(g, text, k)`
对话框与获得提示（画在屏幕层）。

```js
const map = wk.px.buffer(320, 180, '#000');
wk.rpg.map(map.ctx, ROWS, s.gt);
wk.px.present(ctx, s, map, { view: { cx, cy, zoom: 1.6 } });
const ui = wk.px.buffer(320, 180, null, 'ui');
wk.rpg.dialog(ui.ctx, { name: '村长', lines, count, t: s.gt });
wk.px.present(ctx, s, ui, { overlay: true });
```

## 性能要点

- 每帧重铺 240 个图块，仍很快。
