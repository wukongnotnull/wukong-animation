# 示波器数学 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 亮线与余辉 | 按时间回溯取样光点轨迹 `fn(τ)`，亮度按年龄指数衰减，分 10 档成路径，每档三遍描边（宽光晕、中光晕、亮芯），`lighter` 叠加 | 不累积画布，`render` 是 t 的纯函数，可任意跳帧 |
| 稳定图形与扫描光点 | `floor` 参数：0 为只有拖尾的慢扫描；1 为高速扫描下的稳定波形 | 同一个积木覆盖两种观感 |
| 刻度网格 | 每帧矢量绘制 | 推到 3 倍以上仍清晰 |
| 机壳与面板 | 缓存的 Canvas 绘制 | 只画一次；推近时轻微变软，主体是屏幕 |
| 荧光发光与扫描线 | 屏内扫描线与弧面暗角随取景缩放；整体发光用 `film-post` 的 `crt`（只取 glow），极轻颗粒用 `grain` | 与其他显像管风格共用工具包 |

不需要 WebGL 或第三方库。1080p 一帧约 25–45 ms（亮线约 1000–1400 段 × 3 遍，加一次整幅模糊）。

## 积木 API（`scripts/osc.js` → `wk.osc`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支（`layout` 已处理），规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/film-post/README.md`。

### `wk.osc.palette` · `layout(s)`
色板见 STYLE.md「2. 色彩」；`layout` 返回机壳、屏幕、读数条、四个旋钮与侧面板的位置。

### `chassis(ctx, s, { labels, plate })` · `lamp(ctx, s, on)`
机壳面板（缓存）与电源指示灯。`labels` 四个旋钮的标签，`plate` 铭牌型号（虚构）。

### `screen(ctx, s, { label })`
荧光屏玻璃与 8×10 刻度网格、中心十字细刻度；`label` 屏内左右上角的小字。

### `trace(ctx, s, { fn, t, span, decay, floor, gain, steps, width, color, dot })`
亮线与余辉。`fn(τ)` 返回光点位置 `[x, y]`（单位：格，中心为 0，横 ±5、纵 ±4），返回 `null` 表示熄灭；`span` 回溯秒数；`gain` 用于阶段之间的淡入淡出。

### `glyphs(ctx, s, text, { x, y, size, alpha })`
屏内荧光字（坐标单位是格）。

### `knob(ctx, { x, y, r, value })` · `readout(ctx, s, items, { color })`
旋钮（value 0..1）与读数条。

### `camera(ctx, s, v, draw)` · `blend(a, b, k)` · `finish(ctx, s, v)`
取景与插值、示波器后期（扫描线与暗角跟随取景 `v`）。

```js
const v = wk.osc.blend(V.close, V.edge, wk.seg(gt, 9.4, 10.9, 'sineInOut'));
wk.osc.camera(ctx, s, v, () => {
  wk.osc.chassis(ctx, s);
  wk.osc.screen(ctx, s, { label: ['CH1 1 V/格', 'X-Y'] });
  wk.osc.trace(ctx, s, { fn: (tau) => [3 * Math.sin(2 * Math.PI * tau), 3 * Math.sin(4 * Math.PI * tau)], t: gt, span: 1.3, floor: 0.2 });
});
wk.osc.finish(ctx, s, v);
```

## 性能要点

- `steps` 取能覆盖最高频率的最小值：每个周期 ≥ 20 个取样点即可。
- 几路信号交叠时，`gain` 为 0 的那一路会直接跳过。
