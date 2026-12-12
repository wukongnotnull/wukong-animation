# 纪录片字幕 · 技术说明

## 选型

| 需求 | 技术 | 理由 |
|---|---|---|
| 管线 | remotion（React） | 字幕密集、模板化的镜头最合适 |
| 画面 | SVG 组件（示范），正片换素材 | 无版权问题 |
| 颗粒 | SVG feTurbulence | 每两帧换种子，确定可复现 |
| 时间 | 秒 → 帧（s.fps） | 小样抽帧时也对得上 |

每个镜头是一个 React 组件，只依赖 `useCurrentFrame()` 和 props；风格组件从 `@wka/style` 引用，`ShotRoot` 自动包住每个镜头（黑底与颗粒）。

## 积木 API（`scripts/index.tsx` → `@wka/style`）

时间都按秒写（`useSec(s)`）。镜头写法见 `engine/pipelines/remotion/README.md`。

### `color` · `font`
见 STYLE.md「2. 色彩」。

### `useSec(s)` · `fade(t, a, b, d)` · `tween(t, a, b, from, to)`
当前秒数；淡入淡出；带缓动的插值。

### `<Chapter t no title sub at />`
章节卡。

### `<KenBurns t dur from to pan>`
缓推。

### `<Locator t place time at portrait />` · `<LowerThird t name role at out portrait />`
地点标；人物条。

### `<Subtitle t lines portrait />`
字幕，lines = [[文字, 入点, 出点], …]（秒）。

### `<Grain s />` · `<Disclaimer text />` · `<Headland s t light />` · `<OldPhoto s caption />`
颗粒、角标、示范画面。

```js
import { ShotProps, KenBurns, Headland, Subtitle, useSec } from "@wka/style";
export default function S02({ s }: ShotProps) {
  const t = useSec(s);
  return (<>
    <KenBurns t={t} dur={4} to={1.07}><Headland s={s} t={t} /></KenBurns>
    <Subtitle t={t} lines={[["他在这座岛上守了三十一年。", 0.6, 2.2]]} />
  </>);
}
```

## 性能要点

- SVG 画面每帧重绘，元素控制在几百个以内。
- 颗粒滤镜整屏一层，比逐像素噪声快。
