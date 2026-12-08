# 安检 X 光 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 厚度与材质 | 两张 2D 画布：厚度叠加（lighter）、材质取最大（lighten） | 重叠时自然叠深 |
| 上色 | 透射率 exp(-厚度) 决定明暗，材质插值橙→绿→蓝 | 像真实的双能 X 光伪彩 |
| 质感 | 着色器加边缘增强与颗粒 | 避免像平面插画 |
| 扫入 | uniform 控制显示到哪一列 | 随传送带扫入 |

不需要第三方库。1080p 一帧约 20–40 ms。

## 积木 API（`scripts/xray.js` → `wk.xray`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/webgl/README.md`（一次 render 可传多张画布纹理）。

### `wk.xray.palette` · `ORG` / `MIX` / `MET`
见 STYLE.md「2. 色彩」；材质常量 0 / 0.5 / 1。

### `layers(s)` · `part(L, path, d, m, stroke)` · `with(L, tf, f)`
两张画布、画部件、同步变换。

### `suitcase(L, w, h, u, { bottle })` · `belt(L, s, y, offset)`
示范行李箱（返回各物品的局部中心）与传送带。

### `render(ctx, s, L, { scan, t })` · `ui(ctx, s, { bag, status, time, tool })` · `alert(ctx, s, x, y, w, h, label, k)` · `title(ctx, text, { x, y, size, weight, color, align, alpha })`
出片与界面。

```js
const L = wk.xray.layers(s);
wk.xray.with(L, (g) => g.translate(s.W / 2, s.H / 2), () => wk.xray.suitcase(L, 1180 * s.u, 640 * s.u, s.u));
wk.xray.render(ctx, s, L, { scan: 1 });
wk.xray.ui(ctx, s, { bag: 'BAG 0127', status: 'SCANNING …', time: '08:42:10' });
```

## 性能要点

- 每帧重画两张画布；部件多时 2D 绘制是主要开销。
