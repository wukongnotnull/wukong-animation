# 复古街机 CRT · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 像素画面 | `pixel` 缓冲 + 整数倍放大 | 与其他像素风格共用 |
| 显像管 | `film-post` 的 `crt` | 与字符终端共用 |
| 编队 | 网格位置 + 正弦摆动 | 全片时间的纯函数 |

不需要 WebGL 或第三方库。1080p 一帧约 15–25 ms（发光需要一次模糊）。

## 积木 API（`scripts/arcade.js` → `wk.arcade`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/pixel/README.md` 与 `engine/kits/film-post/README.md`。

### `wk.arcade.palette` / `W` / `H`
调色板与缓冲尺寸（320×180）。

### `stars(g, t)` · `ship(g, x, y)` · `bug(g, x, y, t, color)` · `formation(g, { t, rows, cols, dead, y })`
星空、战机、敌机、编队（返回每架位置）。

### `bullet(g, x, y0, y1, k, color)` · `boom(g, x, y, k, size)` · `hud(g, score, hi, t)` · `lives(g, n)`
子弹、爆炸、分数栏、剩余战机。

### `finish(ctx, s, { bezel = true })`
街机后期（放大之后调用）：荧光屏暗底、`film-post` 的 `crt` 与颗粒，再画玻璃反光与圆角屏框；`bezel: false` 时不画屏框与反光。

```js
const buf = wk.px.buffer(320, 180, '#000');
wk.arcade.stars(buf.ctx, s.gt);
wk.arcade.formation(buf.ctx, { t: s.gt });
wk.px.present(ctx, s, buf);
wk.arcade.finish(ctx, s);
```

## 性能要点

- 缓冲小；发光一次整幅模糊。
