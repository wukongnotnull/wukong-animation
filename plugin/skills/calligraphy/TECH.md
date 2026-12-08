# 书法笔势 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 笔触 | `wk.c2d.brush`：沿控制点平滑重采样、按压力倍数变宽窄、笔毛逐根跑干出飞白，以 multiply 叠到纸上 | 工具包已有带提按与飞白的毛笔，不重写 |
| 字形 | 手工定义的笔画骨架（字框 0..1 坐标），每笔一个类型（点、横、竖、钩、提、撇、捺、卧钩、折） | 不依赖字体轮廓，笔顺与笔势可控 |
| 起收笔 | 藏锋：起笔前补一个反向短点；回锋：收笔后补一个折回的短点；出锋：不补，靠收细 | 笔画两端自然有「头」和「尾」 |
| 提按 | 每种笔画类型一条压力曲线 `press(u)` 与两端收细比例 | 横两头重中间轻、撇由重到轻、捺由轻到重再出锋 |
| 墨色浓枯 | 按「距上次蘸墨的笔数」递增 `dry`、递减不透明度；刚蘸墨的笔用同一笔毛分布再压一遍 | 一个参数表达「新蘸墨浓、写到后面渐枯」 |
| 推近仍清晰 | 笔触直接画在屏幕坐标（控制点与笔宽按取景换算），纸、落款、印章在取景变换里画 | 特写下飞白的笔毛丝缕不发虚 |
| 化 | 第二幅画面画在整幅缓冲上，按 k 叠上来 | 特写 ↔ 全景之间不用快速推拉 |

不需要 WebGL 或第三方库。1080p 一帧约 30–60 ms（每笔一次离屏笔触，叠化时两幅）。

## 积木 API（`scripts/shufa.js` → `wk.shufa`）

长度参数都是已乘 `s.u` 的像素（字框 `size` 用画面像素给）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/canvas2d/README.md`。

### `wk.shufa.palette` · `types` · `chars`
色板见 STYLE.md「2. 色彩」；笔画类型（压力曲线、收细、起收笔方式）；字库：`永`（永字八法八笔）、`山`、`心`、`水`。

### `paper(ctx, s, { gold, seed })` · `view(ctx, s, v)` · `mapper(s, v)` · `blend(a, b, k)`
宣纸（`gold: 0`）或洒金笺（缓存，四周各宽出 25%）；取景 `{ cx, cy, zoom }`、画面 → 屏幕的映射与插值。

### `stroke(ctx, s, st, { x, y, size, progress, dry, alpha, wet, weight, view, seed })`
写一笔。`st` 为字库里的一笔；`x, y, size` 为字框中心与边长。

### `glyph(ctx, s, ch, { x, y, size, ks, links, view, dip, dryEnd, wetEnd, weight, seed })`
写一个字。`ks[i]` 第 i 笔的进度；`dip` 蘸墨的笔序号；`links[i]` 第 i 笔后游丝的进度（字库里标了 `link` 的笔才有）。

### `timeline(strokes, { start, speed, pause, corner, min })`
按笔画长度排出每笔的 `{ t0, t1 }`（笔间停顿 `pause`，转折处只停 `corner`）。示范片把结果写成 `film.json` 的同步点，配音效也用同一组时间。

### `thread(ctx, s, {...})` · `inscribe(ctx, { x, y, size, text, progress })` · `seal(ctx, {...})`
游丝、竖排落款（志莽行书，逐字写出）、印章（同 `wk.c2d.seal`）。

### `dissolve(ctx, s, k, drawA, drawB)` · `finish(ctx, s)`
化（叠化）与后期（极轻颗粒、四角压暗）。

```js
const b = { x: 0.4 * s.W, y: 0.5 * s.H, size: 0.8 * s.H };
const T = wk.shufa.timeline(wk.shufa.chars['山'], { start: 0.5 });
ctx.save(); wk.shufa.view(ctx, s, v); wk.shufa.paper(ctx, s, { gold: 0.6 }); ctx.restore();
wk.shufa.glyph(ctx, s, '山', { ...b, ks: T.map((x) => wk.seg(t, x.t0, x.t1, 'sineInOut')), view: v });
wk.shufa.finish(ctx, s);
```

## 性能要点

- 笔触的离屏层随笔画在屏幕上的大小变化；特写里一笔可能有上千像素，`bristles` 保持 16 左右。
- 已写完的笔每帧照样重画（不跨帧累积）；一个字 ≤ 10 笔时不需要额外缓存。
