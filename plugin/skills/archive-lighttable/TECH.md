# 档案灯箱 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 灯箱光板 | 径向渐变 + 铝框拉丝 + 刻度，整幅缓存 | 只画一次；推近时放大缓存图，渐变不会出台阶 |
| 照片内容 | 灰阶矢量画正片 → 轻模糊 → 逐像素映射出负片与相纸正片（缓存） | 一份画法同时得到负片（反转 + 橙片基）和正片，翻正前后是同一张照片 |
| 胶片条 | 每帧矢量绘制：片基 `multiply` 叠到光板上，齿孔透出光板色，片边编号用等宽字 | 任何推近倍数下齿孔和编号都清楚；透光感来自 `multiply` |
| 放大镜 | 同一套「桌面」绘制函数在圆形裁切里再画几遍，由外到内放大率递增 | 近似桶形畸变；不需要离屏截图，镜下也是矢量清晰的 |
| 翻正 | 画格沿竖轴缩放 `|cos(kπ)|`，过半时由镜像负片换成正片 | 一个参数完成「翻过来」的动作，纯函数 |
| 油性笔 | 带噪声的椭圆折线，三层不同粗细与虚线叠出蜡质断续 | 有笔触感，进度 `k` 直接截断点列 |
| 摄影机 | 片内公共脚本里按全片时间写一条推拉路径 | 镜头切换处位置与速度都连续，无需转场效果 |

不需要 WebGL 或第三方库。1080p 一帧约 20–40 ms（放大镜在场时桌面要画 6 遍）；照片缓存首次生成约 0.3 s。

## 积木 API（`scripts/lighttable.js` → `wk.lighttable`）

长度参数都是已乘 `s.u` 的像素。积木只认当前坐标系，镜头可以先套一层摄影机变换（`translate · scale · translate`）。

### `wk.lighttable.palette` · `gray(v)`
见 STYLE.md「2. 色彩」；`gray(0..1)` 给灰阶颜色串（画照片用）。

### `table(ctx, s, { seed, border })`
整幅灯箱桌：铝框、刻度、乳白光板、固定的灰尘与毛、角上的「示意」贴签。缓存。

### `photo(key, w, h, draw)` → `{ pos, neg }`
`draw(g, w, h)` 用灰阶画正片；返回相纸正片与负片两张离屏画布（缓存）。

### `street(g, w, h, { seed, vp, hz, people, umbrella, light })`
老街照片的画法（一点透视、两侧铺面与竖招牌、电车轨、架空线、行人剪影），给 `photo` 用。

### `strip(ctx, { x, y, h, angle, frames, lead, code, flip })` → `frameAt(i)`
胶片条：`(x, y)` 中心线左端，`h` 片宽；`frames = [{ img, num }]`；`flip(i)` 返回第 i 格的翻正进度。返回函数给出每格的中心与尺寸。

### `slide(ctx, { x, y, size, angle, img, label, u })` · `contact(ctx, { x, y, w, angle, imgs, cols, marks, key, u })`
幻灯片框；印样（相纸上的小正片，`marks` 里的格带旧的红圈）。

### `tape(ctx, { x, y, w, h, angle, text, seed })`
遮蔽胶带标签与手写字。

### `loupe(ctx, { x, y, r, mag, warp, bands, u, draw })`
放大镜：`draw(c)` 画镜下的东西（与镜外同一坐标）；`mag` 中心放大率，`warp` 镜缘放大率的降幅。

### `grease(ctx, { x, y, rx, ry, k, lw, angle, seed })` · `scrawl(ctx, text, { x, y, size, k, angle })` · `tick(ctx, { x, y, size, k, lw })`
红色油性笔：圈、手写字、对勾，`k` 0→1 写出。

### `print(ctx, { x, y, w, angle, img, border, lift, u })`
白边相纸正片；`lift` 越大阴影越深越远。

### `finish(ctx, s)`
每帧最后一句：极轻的颗粒与暗角。

```js
const L = wk.lighttable, u = s.u, h = 186 * u;
const img = L.photo('street-17', 600, 400, (g, w, hh) => L.street(g, w, hh, { seed: 17, umbrella: true }));
const desk = (c) => {
  L.table(c, s);
  L.strip(c, { x: 0.04 * s.W, y: 0.5 * s.H, h, frames: [{ img, num: 17 }], flip: () => k });
};
desk(ctx);
L.loupe(ctx, { x: 0.3 * s.W, y: 0.5 * s.H, r: 170 * u, mag: 2, u, draw: desk });
L.finish(ctx, s);
```

## 性能要点

- 普通画格的照片 600×400，要放大到满屏的一格单独出 1500×1000；印样整张缓存。
- 放大镜 `bands` 默认 5（桌面画 5 遍）；镜不在画面里时不要调用。
- 胶片条每帧画齿孔（每格 16 个圆角矩形），一条 8 格约 130 次填充，开销可忽略。
