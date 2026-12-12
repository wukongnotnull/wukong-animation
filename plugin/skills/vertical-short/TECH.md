# 竖屏短视频 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 管线 | remotion（React + flex 布局） | 竖屏排版与逐词字幕最省事 |
| 图标 | SVG 组件 | 状态可动、无版权问题 |
| 背景 | 按全片时间的 CSS 渐变 | 跳切时背景仍连续 |
| 节奏 | 跳切 | 短视频的节奏语言 |

每个镜头是一个 React 组件，只依赖 `useCurrentFrame()` 和 props；风格组件从 `@wka/style` 引用，`ShotRoot` 自动包住每个镜头（流动背景）。

## 积木 API（`scripts/index.tsx` → `@wka/style`）

时间都按秒写（`useSec(s)`），尺寸按 1080 宽设计。镜头写法见 `engine/pipelines/remotion/README.md`。

### `color` · `font`
见 STYLE.md「2. 色彩」。

### `useSec(s)` · `pop(t, at, d)` · `fadeIn(t, at, d)`
当前秒数；回弹弹出；淡入。

### `<Caption t words size hiLast />`
大字幕，words = [[词, 入点], …]。

### `<Tag t text at />` · `<CTA t text at />`
编号标签；行动提示。

### `<Sticker t at size>`
贴纸卡片。

### `<Battery level />` · `<Brightness k />` · `<Toggle on />` · `<Bolt />`
会动的图标。

### `<Progress s t total n />` · `<Bg s t />`
进度条；背景。

```js
import { ShotProps, Progress, Tag, Caption, Sticker, Toggle, useSec } from "@wka/style";
export default function S03({ s }: ShotProps) {
  const t = useSec(s);
  return (<div style={{ display: "flex", flexDirection: "column", justifyContent: "center", height: "100%", gap: 100 }}>
    <Progress s={s} t={t} total={15} n={4} />
    <Tag t={t} text="技巧 2" />
    <Caption t={t} words={[["关掉", 0.4], ["后台", 0.65], ["刷新", 0.9]]} />
    <Sticker t={t} at={1.1}><Toggle on={Math.min(1, Math.max(0, t - 1.8) / 0.3)} /></Sticker>
  </div>);
}
```

## 性能要点

- SVG 图标很轻；字幕词数每屏不超过 6 个。
