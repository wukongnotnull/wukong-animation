# 纸偶动画 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 分片角色 | `rig2d` 人形骨架 + 每段一片圆头纸 | 关节位置由骨骼给出 |
| 定格感 | 时间量化到每秒 12 格 | 动作顿挫而可重复 |
| 纸感 | 纸纹缓存 + Canvas 阴影 | 层次来自投影 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms（阴影较多）。

## 积木 API（`scripts/puppet.js` → `wk.puppet`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/rig2d/README.md`。

### `wk.puppet.palette`
见 STYLE.md「2. 色彩」。

### `kraft(ctx, s)` · `cut(ctx, draw, color, u, depth)` · `stage(ctx, s, { rise, scroll })`
牛皮纸、剪纸片、布景。

### `postman(ctx, J, H, u)` · `fastener(ctx, x, y, r)`
纸偶邮差（`J` 为 `wk.rig.solve` 的结果，返回手与头的位置）、铜扣。

### `letter(ctx, x, y, size, rot, u)` · `house(ctx, x, y, S, flag, u)` · `title(ctx, text, { x, y, size, k, u })`
信封、房子与信箱（返回投信口位置）、标题。

```js
const t = wk.rig.stepped(s.gt, 12);
const J = wk.rig.solve(wk.rig.humanoid(330 * s.u), wk.rig.walk(t * 1.25), { x, y: hipY });
wk.puppet.postman(ctx, J, 330 * s.u, s.u);
```

## 性能要点

- 每片纸一次带阴影的填充，几十片以内。
