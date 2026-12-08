# 书法笔势 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 笔触 | 盖印式毛笔（积木内自带，不用 `wk.c2d.brush`）：沿骨架连续盖一个斜放的笔锋椭圆（长轴朝右下约 40°，短长比 0.74），椭圆大小随控制点半径变化 | 工具包的毛笔是平头多边形外轮廓，起笔成方块；楷书要的斜切圆头、尖入圆收、捺脚平底只有按笔锋盖印才自然 |
| 字形 | 手工定义的笔画骨架：每个控制点 `[x, y, r]`（字框 0..1 坐标，r 为该处笔锋半径），每笔一个类型（点、横、竖、钩、提、撇、捺、卧钩、折） | 不依赖字体轮廓，笔顺、笔势与粗细都由控制点决定，改字形只调数字 |
| 起收笔 | 藏锋：第一个控制点偏到起笔的左上、半径小，第二个点向右下一按、半径最大；回锋：末点向左下略收、半径不减（圆收）；出锋：末点半径 0.002 | 椭圆笔锋本身给出「\」形斜切的圆头，不会有平直方头 |
| 提按 | 控制点半径沿 Catmull-Rom 插值 | 横两头重中间轻、撇由重到轻、捺由轻到重再出锋，逐点可调 |
| 墨色浓枯 | 按「距上次蘸墨的笔数」递增 `dry`、墨色由浓黑渐偏灰；刚蘸墨的笔墨边微洇 | 一个参数表达「新蘸墨浓、写到后面渐枯」 |
| 飞白 | 22 根笔毛沿法向排开（最外两根在轮廓之外），含墨量各不相同、外侧先干；跑干的笔毛在本笔的离屏层上用**不透明**的 destination-out 挖成两端收尖的丝带，写到笔尾时再顺势延出半个笔锋盖住尾帽 | 飞白是笔毛分叉留下的丝状空白；不透明地挖、挖到轮廓外，干透处不会剩一圈浅色轮廓（工具包毛笔半透明地挖、并把边缘笔毛重描一遍，会留浅边） |
| 笔画相交 | 一个字的各笔先以 source-over 叠进同一张墨层，整字再 multiply 到纸上 | 横折、竖钩、撇的转折处不会因两层 multiply 叠出黑疙瘩 |
| 推近仍清晰 | 笔触直接画在屏幕坐标（控制点与笔宽按取景换算），纸、落款、印章在取景变换里画 | 特写下飞白的笔毛丝缕不发虚 |
| 化 | 第二幅画面画在整幅缓冲上，按 k 叠上来 | 特写 ↔ 全景之间不用快速推拉 |

不需要 WebGL 或第三方库。1080p 一帧约 30–60 ms（每笔一次离屏笔触，叠化时两幅）。

## 积木 API（`scripts/shufa.js` → `wk.shufa`）

长度参数都是已乘 `s.u` 的像素（字框 `size` 用画面像素给）。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/canvas2d/README.md`。

### `wk.shufa.palette` · `types` · `chars`
色板见 STYLE.md「2. 色彩」；笔画类型（`dryFrom` 飞白起点、`dry` 额外干枯、`texture` 顺锋细纹）；字库：`永`（永字八法八笔）、`山`、`心`、`水`，每笔 `{ name, type, pts: [[x, y, r], …], link?, dryFrom?, ratio? }`。

### `nib`
笔锋椭圆 `{ angle: 0.7, ratio: 0.74 }`（长轴方向弧度、短长比）。一笔可用 `ratio` 单独覆盖。

### `paper(ctx, s, { gold, seed })` · `view(ctx, s, v)` · `mapper(s, v)` · `blend(a, b, k)`
宣纸（`gold: 0`）或洒金笺（缓存，四周各宽出 25%）；取景 `{ cx, cy, zoom }`、画面 → 屏幕的映射与插值。

### `stroke(ctx, s, st, { x, y, size, progress, dry, alpha, wet, weight, color, view, seed })`
写一笔。`st` 为字库里的一笔；`x, y, size` 为字框中心与边长；`weight` 为笔锋半径倍数（默认 1）；单独调用时直接 multiply 到 `ctx`。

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

- 每笔先画在一张整幅离屏层上，只清理、合成这一笔的包围盒（裁到画面内）；画面外的笔锋印子直接跳过，特写里只画看得见的部分。
- 盖印步长取笔锋半径的 0.18（0.5–2.5 px），边缘不起锯齿；一个字一帧几千个椭圆，合成一条 Path2D 一次填充。
- 噪声按字框边长归一化，推拉时笔画形状与飞白丝缕不变。
- 已写完的笔每帧照样重画（不跨帧累积）；一个字 ≤ 10 笔时不需要额外缓存。
