# 老新闻片 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 胶片后期 | `film-post` 工具包 | 与默片共用，褐色调 |
| 旋转报纸 | 旋转 + 缩放，`cubicOut` 停住 | 经典新闻片手法，纯函数 |
| 人群 | 剪影圆头与身体，相位驱动起伏 | 少量形状就有人山人海的感觉 |

不需要 WebGL 或第三方库。1080p 一帧约 15–30 ms。

## 积木 API（`scripts/newsreel.js` → `wk.newsreel`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.newsreel.palette`
见 STYLE.md「2. 色彩」。

### `titleCard(ctx, s, { title, sub, progress })` · `paper(ctx, s, { masthead, headline, progress })`
标题卡与旋转报纸（都铺满或居中）。

### `street(ctx, s)` · `tram(ctx, s, x, y, scale)` · `crowd(ctx, s, t, { y, seed })`
街景、电车、人群。

### `finish(ctx, s)`
新闻片后期。

```js
wk.newsreel.paper(ctx, s, { masthead: '城 市 日 报', headline: '城里通电车了', progress: wk.seg(t, 0, s.cueIn('头条'), 'sineOut') });
wk.newsreel.finish(ctx, s);
```

## 性能要点

- 街景缓存；人群每帧几十个形状。
