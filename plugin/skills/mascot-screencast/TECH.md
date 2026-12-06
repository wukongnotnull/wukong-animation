# 像素小人录屏 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 界面 | Canvas 2D 矢量绘制 | 清晰、可推拉 |
| 小人 | `pixel` 的字符画精灵按整数倍格子画 | 与界面形成质感反差 |
| 气泡 | 小缓冲 + 硬边中文 + 最近邻放大 | 像素气泡 |

不需要 WebGL 或第三方库。1080p 一帧约 10–20 ms。

## 积木 API（`scripts/mascot.js` → `wk.mascot`）

长度参数都是已乘 `s.u` 的像素。主版与副版共用镜头时按 `s.orientation` 分支，规则见 STYLE.md「4. 构图 · 画幅重排规则」。工具包 API 见 `engine/kits/pixel/README.md`。

### `wk.mascot.palette`
见 STYLE.md「2. 色彩」。

### `desk(ctx, s)` · `window(ctx, s, r, title)` · `text(ctx, text, x, y, { size, color, weight, align })` · `button(ctx, s, r, label, { pressed, hover, ghost })`
界面基础。

### `calendar(ctx, s, r, { today, events })` · `dialog(ctx, s, r, { k, title, value, placeholder, typed, focus, mask })`
月历与对话框（`dialog` 返回保存按钮与输入框的位置）。

### `bot(ctx, x, y, pose, scale, flip)` · `bubble(ctx, s, text, x, y, { k, count, scale })`
小机器人与像素气泡。

### `view(ctx, s, v)` · `blend(a, b, k)`
推拉。

```js
wk.mascot.window(ctx, s, win, '日历');
wk.mascot.button(ctx, s, btn, '＋ 新建日程', { pressed: k });
wk.mascot.bot(ctx, x, floor, 'point', 6 * s.u);
wk.mascot.bubble(ctx, s, '第一步：点这里', x, floor - 90 * s.u, { k: 1, scale: 4 * s.u });
```

## 性能要点

- 界面与小人都是少量路径和方块。
