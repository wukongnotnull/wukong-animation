# 西部宽银幕 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 胶片后期 | `film-post`：sepia 轻调色、颗粒、细划痕、轻闪烁、暗角、2.39 遮幅 | 与其他胶片风格共用，只调参数 |
| 荒漠大远景 | 三层缓存图层（远山、近山、地面）按视差平移 | 横摇只是 drawImage 偏移，一帧很便宜 |
| 小镇主街 | 一点透视投影 `proj(X, Y, Z)`：建筑按世界坐标（米）写，投影成多边形 | 门面、木板缝、走廊、影子透视都自动正确；`street` 返回投影函数，镜头里用它放风滚草 |
| 眼睛大特写 | 矢量绘制 + 缓存的皮肤颗粒与胡茬 | 眯眼、转眼珠、汗珠都是参数，t 的纯函数 |
| 热浪 | 把一条横带复制到新建离屏层，按正弦逐行错位贴回 | 纯函数；每次新建离屏层（canvas2d 说明：复用画布在 Chromium 会偶发残影） |
| 叠化 | 下一场景画进新建离屏层，按不透明度叠回 | 不产生硬切，场景函数按全片时间 `s.gt` 画，跨镜连续 |

不需要 WebGL 或第三方库。1080p 一帧约 30–50 ms（热浪与叠化各多一次整幅拷贝）。

## 积木 API（`scripts/western.js` → `wk.western`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.western.palette` · `band(s)`
色板见 STYLE.md「2. 色彩」；`band` 返回遮幅内可见带的 `[y0, y1]`。

### `land(ctx, s, { pan, hz, sun })` · `roadAt(s, q, hz, side)` · `sky(ctx, s, { hz, sun })`
荒漠大远景；`pan` 横摇像素、`hz` 地平线（画高比例）、`sun` 太阳位置。`roadAt` 取土路上一点（图层坐标，用时减去 `pan`）。

### `street(ctx, s, { sign, clock })` → `proj`
小镇主街；`sign` 招牌摆角，`clock` 街尽头钟面距十二点的分钟数。返回投影函数 `proj(X, Y, Z)`（世界米 → 像素）。

### `cactus(ctx, x, y, h, seed)` · `tumbleweed(ctx, { x, ground, r, lift, rot })` · `rider(ctx, x, y, size, t, dir)`
仙人掌、风滚草、远处的骑手。

### `gunman(ctx, { x, y, h, face, wind, hand, color, rim })` · `longShadow(ctx, { x, y, h, face, len, skew, alpha })`
枪手剪影（可带轮廓光）与投在地上的长影子。

### `tower(ctx, { x, base, h, minutes, bell })` · `clockFace(ctx, x, y, R, minutes)`
钟楼与钟面。

### `eyes(ctx, { x, y, w, h, mirror, squint, look, iris, scar, sweat, seed, zoom })`
帽檐下的眼睛大特写，画在给定矩形内；`mirror` 画对峙的另一方。

### `heat(ctx, s, { y0, y1, x0, x1, t, amp })` · `dust(ctx, s, { t, ground, amount, wind })`
热浪与尘土。

### `title(ctx, s, text, { x, y, size, progress, sub })` · `dissolve(ctx, s, k, draw)` · `finish(ctx, s)`
片名、叠化、西部后期。

```js
wk.western.land(ctx, s, { pan: 0.14 * s.W * k, hz: 0.6, sun: [0.16, 0.2] });
wk.western.dissolve(ctx, s, wk.seg(t, 3.5, 4.5, 'sineInOut'), (c) => wk.film.street(c, s, s.gt));
wk.western.finish(ctx, s);
```

## 性能要点

- 远山、近山、地面、主街、风滚草贴图、皮肤颗粒都缓存，只画一次。
- 热浪的横带越窄越快（40–60px 即可）；不需要时不调。
