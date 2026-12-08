# 搞笑历史卡通 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 历史书页面 | `canvas2d` 的纸纹 + 书脊阴影、双线页框、四角回纹，整页缓存 | 只画一次，所有镜头共用同一页 |
| Q 版小人 | 圆头 + 梯形袍子 + `rig2d` 的 `ik2` 求肘的粗管手臂 | 手放到哪（抱竹简、握杵、捏竹帘、比赞）只写目标点 |
| 有限动画 | `rig2d` 的 `stepped`，表演按 12 帧/秒取帧 | 一拍二的顿挫，讲解卡通的节奏 |
| 时间轴「嗖」 | 游标位置是时间的缓动函数，速度线按进度伸缩 | 纯函数，可任意跳帧 |
| 迎光的纸 | 纸底与纤维两张缓存纹理，透光径向渐变 + 纤维显影随 `glow` | 光越亮纤维越清楚，不用逐帧重算纹理 |
| 示意地图 | 噪声扰动的虚构大陆、山的符号、罗盘，底图缓存；路线用 `smoothPath` 按进度画虚线 | 不涉及任何真实地理数据 |

不需要 WebGL、后期工具包或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/histoon.js` → `wk.histoon`）

长度参数都是已乘 `s.u` 的像素；位置由镜头按 `s.W` / `s.H` 比例给出。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/canvas2d/README.md`、`engine/kits/rig2d/README.md`。

### `palette` · `fill(ctx, path, color, { line, shade, ox, oy })` · `stroke` · `tube` · `line(s)` · `twos(t)`
色板；填色加墨线（可带一层右下浅阴影）；墨线；带墨边的粗管；描边宽（1080p 4px）；一拍二取时。`circ` / `ell` / `rrect` / `poly` 返回 Path2D。

### `page(ctx, s, { folio })`
历史书页面（缓存）。每帧第一句。

### `timeline(ctx, { x0, x1, y, stops, at, zip, u })` · `tag(ctx, { x, y, text, size, k, u })`
页眉时间轴（`at` 游标位置 0..1，`zip` 嗖的进度）；年代挂签（文字里写「示意」）。

### `caption(ctx, { x, y, w, text, size, progress, k, u })` · `bubble(ctx, { x, y, text, size, side, k, u, lift })`
旁白字幕框（逐字出现、自动断行，返回框高）；吐槽气泡（(x, y) 是尾尖）。

### `sfx(ctx, { x, y, text, size, rot, color, k })` · `speed(ctx, { x, y, w, h, k, u, n, seed })` · `sparkle(ctx, x, y, r, k, u)`
拟声字（嗖、咚、叮）；速度线；闪光。

### `kid(ctx, { x, y, h, dir, line, outfit, eyes, mouth, handF, handB, fistF, bob, lean, sweat, look, brow, step })`
Q 版小人。`outfit`：`scholar`（长袍交领、红腰带、黑软帽）/ `craftsman`（短褂围裙、宽檐草帽）；`eyes`：`dot` `happy` `tired` `wow` `closed`；`mouth`：`smile` `open` `pant` `flat` `grin` `o`；`handF` / `handB` 为近侧 / 远侧手的位置（单位身高，原点两脚之间，y 向上为负）。

### 道具：`slips` · `slipStack` · `mortar` · `vat` · `mold` · `rack` · `bark` · `sheet` · `sun` · `map` · `label` · `title`
竹简卷与一摞竹简；石臼（返回杵顶，让手握住）；纸浆槽；竹帘；晾纸架；树皮堆；迎光的纸（`glow`、`light` 光源相对纸心的位置）；卡通太阳；示意地图（`route` 0..1）；教科书式标注；片尾题签与「完」印。

```js
const u = s.u, ln = wk.histoon.line(s);
wk.histoon.page(ctx, s);
wk.histoon.timeline(ctx, { x0: 0.14 * s.W, x1: 0.84 * s.W, y: 0.1 * s.H, stops: [{ p: 0.1, label: '很久以前' }, { p: 0.6, label: '约公元 2 世纪' }], at: 0.1, u });
wk.histoon.kid(ctx, { x: 0.3 * s.W, y: 0.88 * s.H, h: 0.5 * s.H, line: ln, outfit: 'scholar', eyes: 'happy', mouth: 'grin', fistF: 'thumb', handF: [0.27, -0.62] });
wk.histoon.tag(ctx, { x: 0.6 * s.W, y: 0.2 * s.H, text: '很久以前 · 示意', u });
```

## 性能要点

- 页面、纸纹、纤维、地图底图都缓存；每帧只画小人、道具和字。
- 竹简山约 40 卷，每卷十几笔，开销不大；需要更大的山时减少竹片竖线。
