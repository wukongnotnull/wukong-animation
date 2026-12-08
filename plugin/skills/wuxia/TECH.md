# 武侠片 · 技术说明

`scripts/wuxia.js` 在浏览器内注册 `wk.wuxia`。竹林需要分层视差而不需要三维模型：用 `canvas2d` 缓存山、竹、地面与失焦的前景，用 `rig2d` 在每个采样时刻重建人物剪影，最后统一走 `film-post`。不加载第三方库或外来图像。

## 积木 API

除注明为比例的参数外，位置和长度都是当前画布的像素；线宽和字高按 `s.u` 换算。以下 `X` 代表 `wk.wuxia`。

| 调用 | 输入与输出 |
|---|---|
| `X.band(s)` | 返回可见带 `[y0, y1]`；排版先算这两条线，不拿整张画布当安全区。 |
| `X.grove(ctx, s, {key, hz, sun, clear, cam, t, seed})` | `hz` 是地平线高度比例；`sun` 是归一化中心，`clear` 是中景留空的横向区间。`cam` 的 `x/y` 是像素偏移，`z` 是倍率。 |
| `X.camApply(ctx, s, cam, p)`、`X.fore(ctx, s, {key, cam, xs})` | `camApply` 放在 `save/restore` 之间；`p` 越小视差越弱。`xs` 沿宽度指定压边近竹的位置。 |
| `X.leaves(ctx, {t, n, box, len, fall, sway, seed})`、`X.leaf(ctx, {x, y, len, ang, flip})` | 一簇循环落叶，或一枚手排的焦点叶。`box` 是像素边界 `[x0,y0,x1,y1]`，`ang` 是弧度，`flip` 模拟翻面。 |
| `X.hero(ctx, {x, y, h, pose, t, sash, cape})` | 根点为髋，`h` 定人物尺度。`sash` 用朱带，`cape` 用深披风；`poseAt(tau, keys)` 在美术关键剪影间插值。 |
| `X.split(ctx, s, drawA, drawB)` | 回调接收 `(ctx, rect)`；遮罩和分隔由积木负责。`eyes(ctx, rect, opts)`、`hilt(ctx, rect, opts)` 分别画眼光与道具近景。 |
| `X.warp(t, keys)`、`X.trail(ctx, samples, {width, alpha})` | 前者按时间、速率点求出局部动画时钟；后者把由新到旧的屏幕点对 `{guard, tip}` 连接成透明光带，不读取上一帧。 |
| `X.cutStalk(ctx, {x, y0, y1, w, cut, k, u, seed})` | 将同一根竹裁成两层，`cut` 为分界的画布高度，`k` 从 0 到 1 错开上半层。 |
| `X.title(ctx, s, text, {x, y, size, k, out, seal})` | `k` 展开软边文字遮罩，`out` 退场，`seal` 为可选印文。 |
| `X.dissolve(ctx, s, k, draw)`、`X.finish(ctx, s)` | 仅过渡区间才叠一层 `draw(ctx)`；两场合成后调用一次 `finish`，避免双重颗粒或遮幅。 |

示范片的四个场景放在 `examples/zhulin/shots/common.js`。场景用 `s.gt` 取全片时刻，各镜只用自己的 `t` 算叠化比例。前镜预画下一场时，叶子、视线和雾光仍使用下一场自己的时钟。

## 性能与确定性

- `grove` 的静景缓存按场景键、尺寸、构图尺度和种子分层。换了太阳或留空位置就换 `key`；平移时把 `cam` 传给原缓存，不要用帧号做键。
- 光束和失焦的前景竹也是缓存；叶片只按固定种子与时间求位置。无需为每片叶复制满幅画布。
- 月牙形残影只重采样短时间窗。预览任意一张中间帧时可独立构造尾迹，不靠前帧积累透明像素。
- 后期压色、颗粒、暗角、遮幅都放在最后；排查吞字或裁脚先核对 `band`，不要以去掉遮幅作修复。
