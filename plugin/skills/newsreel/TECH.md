# 老新闻片 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 胶片后期 | `film-post` 工具包 | 与默片共用，褐色调 |
| 旋转报纸 | 旋转 + 缩放，`cubicOut` 停住 | 经典新闻片手法，纯函数 |
| 人群 | 前后两排背影剪影（头、帽、斜肩），带一道浅色轮廓光，相位驱动起伏与挥帽 | 看得出一个个人，又不用画脸 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/newsreel.js` → `wk.newsreel`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.newsreel.palette`
见 STYLE.md「2. 色彩」。

### `titleCard(ctx, s, { title, sub, progress })` · `paper(ctx, s, { masthead, headline, progress })`
标题卡与旋转报纸（都铺满或居中）。

### `street(ctx, s)` · `tram(ctx, s, x, y, scale)` · `bunting(ctx, s, t, { y, alpha })` · `crowd(ctx, s, t, { y, seed })` · `wireY(s)`
街景、电车、彩旗、人群。`tram` 的 `(x, y)` 是车身底边中点，轨道在 `0.83 * s.H`；`wireY(s)` 是架空线的高度（`scale` 为 1 的电车集电杆正好搭上）。`crowd` 的 `y` 是人群底边，默认画面底边，人群约占下方三分之一。

### `finish(ctx, s)`
新闻片后期。

```js
wk.newsreel.paper(ctx, s, { masthead: '城 市 日 报', headline: '城里通电车了', progress: wk.seg(t, 0, s.cueIn('头条'), 'sineOut') });
wk.newsreel.finish(ctx, s);
```

## 性能要点

- 街景缓存；人群每帧几十个形状。
