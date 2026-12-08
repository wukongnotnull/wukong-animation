# ASCII 代码雨 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 字符流 | 每列 2–3 条字符流，列首位置 = `(phase + v·t) mod cycle`，格子亮度按与列首的距离算 | `render` 是 t 的纯函数，可任意跳帧；不累积画布 |
| 字符变换 | 每格的字符 = 哈希(列, 行, ⌊帧号 / 间隔⌋)，间隔因格而异（列首更快、约三成格子几乎不变） | 确定性；帧号按全片时间 × 30 换算，跨镜头连续 |
| 字形 | 字符集按颜色（绿、薄荷、近白）与分辨率（1×、2×、4×）各画一张图集（`wk.c2d.cached`），每格 `drawImage` 取一块 | 一帧几千格也只需几千次贴图；推近到 4 倍仍清晰 |
| 形状浮现 | 形状图画在格子分辨率的离屏画布上取样成覆盖率与轮廓；每格「第一次被列首扫过」的时刻解析求出并缓存 | 图形顺着雨被点亮，仍然可以跳帧 |
| 发光 | 整幅缩到 1/4、模糊后以 `lighter` 叠回；暗角、极轻颗粒用 `film-post` | 不用 WebGL；与 ascii-crt 不同，不加扫描线 |

不需要 WebGL 或第三方库。1080p 一帧约 25–40 ms（近层约 5000 格、远层约 14000 格，只画亮着的格子）。

## 积木 API（`scripts/rain.js` → `wk.rain`）

长度参数都是已乘 `s.u` 的像素（字号参数 `size` 按 1080p 给，积木内部乘 `s.u`）。网格按 `s.W` / `s.H` 铺满，竖版自动变成更多行、更少列，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.rain.palette` · `glyphs` · `hash(a, b, c)`
色板见 STYLE.md「2. 色彩」；字符集（数字、拉丁字母、数学符号、汉字部件）；整数哈希 → [0,1)。

### `grid(s, size)` · `cellX(g, c)` · `cellY(g, r)`
字符网格（格宽 = 0.8 字号、格高 = 1.1 字号）与格子中心坐标。

### `mask(s, g, key, draw)`
隐藏的形状图：`draw(g2d)` 在画面坐标里用白色画形状（路径、矩形、文字），返回每格覆盖率 `m` 与轮廓 `edge`，按 key 缓存。

### `field(ctx, s, { gt, view, size, seed, density, alpha, speed, shape, hero, focus })`
一层字符雨。`view` 为取景 `{ cx, cy, zoom }`；`shape` 为一个或几个 `{ mask, from, within, out, outLen, gain }`（时间都是全片时间）；`hero` 让某一列只有一条慢速字符流；`focus` 压暗其他列。

### `backdrop(ctx, s)` · `finish(ctx, s, { glow })`
底色（缓存）与代码雨后期（发光、暗角、颗粒）。

```js
const g = wk.rain.grid(s, 22);
const icon = wk.rain.mask(s, g, 'tree', (x) => { x.beginPath(); x.arc(s.W / 2, 0.4 * s.H, 180 * s.u, 0, Math.PI * 2); x.fill(); x.fillRect(s.W / 2 - 30 * s.u, 0.4 * s.H, 60 * s.u, 300 * s.u); });
wk.rain.backdrop(ctx, s);
wk.rain.field(ctx, s, { gt: s.gt, size: 13, seed: 5, speed: 0.6, alpha: 0.3 });
wk.rain.field(ctx, s, { gt: s.gt, size: 22, seed: 1, shape: { mask: icon, from: 3, within: 2 } });
wk.rain.finish(ctx, s);
```

## 性能要点

- 远层字号 12–14、近层 20–24；字号再小，格子数按平方增长。
- `mask` 与「扫过时刻」都按参数缓存；`from`、`within` 在相邻镜头里写同一个表达式，才能命中同一份缓存并保证接得上。
