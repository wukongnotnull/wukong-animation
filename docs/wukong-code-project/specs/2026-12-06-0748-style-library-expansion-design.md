# 风格库扩充：补齐 72 变并新增扩展风格

2026-12-06。用户要求参考 lemo-opuscar 的风格清单，在项目中新建各种风格；范围选「全部覆盖」，深度选「完整加示范片」，许可选「只借选题，原创写」。规格按长期授权默认通过。

## 问题与目标

- 72 变规划表（`tools/plan72.json`）只实现了 2 个（水墨写意、发布会 Keynote），其余 70 个是 `planned`。
- lemo-opuscar 有 99 种风格，其中 31 种与 72 变重合，另外 68 种是 72 变没有的。
- 目标：把 70 个规划风格和 68 个扩展风格（第 73–140 变）全部做成可用的内置风格，每个都附一支示范片。

## 许可边界（已确认）

lemo-opuscar 的代码是 MIT，但 STYLE.md 等全部 Markdown 文档是 CC BY-NC 4.0，并要求放进产品（含改写）需另购商业授权。本仓库是 MIT 并作为插件分发，因此：

- 只参考风格的**选题与方向**（风格名称所指的通用视觉门类），不复制、翻译或改写其 STYLE.md、DEMO.md、提示词、示范片剧本与画面。
- 规范文字、配色、积木代码、示范片故事全部原创。
- 延续 `docs/CONTRIBUTING.md`：用通用技法描述，不模仿特定画家、工作室、作品或商标角色（如 lemo 的 Clawd 不出现，录屏风格自建小人）。
- 用真实数据的门类（卫星、点云、新闻）一律用程序生成的示意数据，画面标「示意」。

## 架构与组件边界

每个风格是 `plugin/skills/<id>/` 下的一个目录，结构与 ink-wash 相同：

```
SKILL.md      触发描述（≤ 200 字）+「流程按 director 执行」
STYLE.md      固定 10 节（style-sections 测试检查）
TECH.md       选型理由 + 积木 API
style.json    管线、工具包、字体、fps、画幅、qc 阈值
scripts/      风格积木，挂到 wk.<短名>
examples/<片名>/  示范片源文件：film.json · storyboard.md · story.md · shots/ · audio/build.mjs
```

- 引擎核心（`core/`、`cli/`、`runtime/`）不为单个风格改动。风格需要的通用能力放进工具包（`engine/kits/<名>/`）。
- 规划表里标注但尚未实现的工具包，在用到它的批次里实现（`status` 由 planned 改为 experimental）：
  - `film-post`、`pixel`：纯 Canvas/WebGL 实现，无第三方库。
  - `svg-gsap`：不引入 gsap，改为自带的可 seek 时间轴与矢量排版（Canvas Path2D），`libs` 置空。
  - `webgl`（已有，B8 扩展到 0.1.1）：uniform 增加 2D 画布纹理（sampler2D）与数组两种写法，原有写法不变；材质类风格先用 2D 画布画出底图，再交给 shader 做折射、调色、镜头效果。画面必须是 t 的纯函数，所以流体不用需要逐帧累积状态的模拟，改用噪声扭曲。
  - `three`、`d3`：到对应批次再向引擎加依赖（three MIT、d3 ISC），锁定发布满 7 天的版本。
    - B9 实际：引擎依赖 three 0.187.0；工具包 `kit.json` 的 `libs` 由 browser 管线按 ES module 注入页面（`window.wkLib.three`），缓存哈希与交付来源记录库版本，不用 libs 的影片哈希不变。积木不引入 `physics`（落下回弹用分段函数），卫星简报改用 three。
    - B10 实际：引擎依赖 d3 7.9.2。d3 的 ES module 入口是裸模块名，`libs` 机制因此支持 UMD：包里声明了 `unpkg` 构建就按普通脚本放在工具包之前加载。产品发布不新建 `beat` 工具包（拍点按配乐 BPM 计算），改用 three + svg-gsap；科普讲解用 canvas2d + svg-gsap。
  - 规划表里出现但还没有目录的 `rig2d`、`glyph`、`palette`、`morph`、`particles`、`physics`、`beat`：到用它的批次用 `tools/new-kit.mjs` 新建；能用现有工具包完成的风格改用现有工具包，并同步改 `plan72.json` 里该风格的 kits。
- `explainer` 原规划为 `manim` 管线；`manim` 管线仍保持规划中，`explainer` 改用 `browser` 管线实现。`doc-subtitle`、`vertical-short` 按规划走 `remotion`。

## 接口、数据与行为

### 规划表

- `tools/plan72.json` 新增 `extended` 数组，格式与 `styles` 相同，列出第 73–140 变（清单见附录）。id 一旦公开不再改。
- `tools/build-catalog.mjs` 把 `extended` 合并进 `catalog.json`：未实现的标 `planned`，`order` 从 73 起。
- README 进度行改为 `**已修成 N / 72 变 · 扩展 M / 68**`；画廊分类表同时列出扩展风格。
- 分类沿用现有 8 类（schema 枚举不变），扩展风格按画面归入最接近的一类（见附录）。

### 每个风格的验收内容

- `STYLE.md` 10 节齐全，含画幅重排规则与景别对照表（≥ 3 种景别），第 9 节链接示范片；第 10 节质检清单可执行。
- `style.json` 通过 schema，`qc` 至少给出 `diff_max`、`cuts_max`，有明确底色/点缀色的风格同时给出 `paper`/`accent` 相关阈值。
- `scripts/` 积木确定性：只用 `s.rng` / `wk.rng(seed)`，`render` 是 `t` 的纯函数；不随时间变化的层用 `wk.c2d.cached` 缓存。
- 示范片：10–20 秒、3–5 镜、16:9 主版；有景别变化；配乐、环境声和音效由 `audio/build.mjs` 用 `synth` 合成，无人声（插件只接用户录音，不做 TTS）。
- 示范片按 director 第 6 道写 `storyboard.md`（转场、景别等只用 STYLE.md 里写过的取值）。library 示范片不走用户签批，只要求 `wka render --proxy` 与 `wka qc --proxy` 通过，渲染结果不进 Git（已被 `.gitignore` 挡掉）。
- `docs/gallery/<id>.jpg` 由 `tools/render-stills.mjs` 生成，README 画廊展示。

## 约束、兼容性与非目标

- 不改版本号、不发布、不推送；每批一个提交（或一组提交），版本与发布另行请示。
- 不删改水墨写意、发布会 Keynote 的已有行为。
- 冒烟基准：本机生成 darwin 基准；linux 基准需在 GitHub 手动运行 smoke workflow（勾选 update）后下载提交，CI 在补齐前会报缺基准。
- 非目标：实现 `manim` 管线；TTS 配音；从 lemo-opuscar 复制任何文档或示范片素材。

## 错误处理与运维

- 风格脚本出错时由 browser 管线照常报错并保留日志；`wka check` 把缺工具包的风格标为不可用。
- 某个风格在一批里做不完时保持 `planned`（不建半成品目录），在 issue 里记录原因。

## 验收标准与测试

每批结束时：

1. `npm test`、`npm run lint` 通过（style-sections、gallery、catalog-paths 等覆盖新风格）。
2. `npm run smoke -- <本批风格>` 通过：同帧两次渲染一致，darwin 基准已写入。
3. 每支示范片 `wka qc --proxy` 无未处理问题；人工查看静帧接触表，画面符合 STYLE.md。
4. `plugin/catalog.json` 与 README 已重新生成，本批风格显示为可用。

全部完成的判据：`catalog.json` 中 140 个条目除 `manim` 相关外全部 `available`，每个都有示范片与画廊图。

## 附录：扩展风格清单（第 73–140 变）

| 变 | id | 名称 | 分类 | 工具包 |
|---|---|---|---|---|
| 73 | blueprint | 工程蓝图 | xinxi | canvas2d |
| 74 | risograph | 孔版印刷 | shouhui | canvas2d, film-post |
| 75 | halftone-dossier | 网点档案 | pingmian | canvas2d, film-post |
| 76 | woodcut | 木刻版画 | shouhui | canvas2d |
| 77 | engraving | 铜版雕线 | shouhui | canvas2d |
| 78 | scratchboard | 刮版长镜头 | shouhui | canvas2d |
| 79 | pop-art | 波普网点 | pingmian | canvas2d |
| 80 | art-deco | 装饰艺术 | pingmian | canvas2d |
| 81 | spy-titles | 谍战片头 | dianying | canvas2d |
| 82 | pictogram | 象形图标动画 | pingmian | canvas2d |
| 83 | scale-zoom | 扁平尺度漫游 | xinxi | canvas2d |
| 84 | text-flash | 文字闪切 | pingmian | canvas2d |
| 85 | silhouette-rhythm | 剪影律动 | pingmian | canvas2d |
| 86 | iso-infographic | 等距信息图 | xinxi | canvas2d |
| 87 | teardown | 爆炸拆解 | xinxi | canvas2d |
| 88 | cutaway | 线稿剖面 | xinxi | canvas2d |
| 89 | mechanism | 分色机械图解 | xinxi | canvas2d |
| 90 | instruction-manual | 说明书插画 | xinxi | canvas2d |
| 91 | pen-plotter | 笔式绘图仪 | xinxi | canvas2d |
| 92 | assembly-line | 流水线图解 | xinxi | canvas2d |
| 93 | urban-sketch | 钢笔淡彩 | shouhui | canvas2d, webgl |
| 94 | colored-pencil | 彩铅科普 | shouhui | canvas2d |
| 95 | sketchnote | 视觉笔记 | shouhui | canvas2d |
| 96 | tablet-sketch | 平板速写讲解 | shouhui | canvas2d |
| 97 | marker-paper | 马克笔速写 | shouhui | canvas2d |
| 98 | stained-glass | 彩色玻璃窗 | caizhi | canvas2d, webgl |
| 99 | gilded | 金箔彩绘 | shouhui | canvas2d, webgl |
| 100 | paper-lantern | 纸雕灯影 | dongfang | canvas2d, webgl |
| 101 | midcentury-toon | 50 年代扁平卡通 | katong | canvas2d |
| 102 | scifi-toon | 科幻情景卡通 | katong | canvas2d |
| 103 | comic-history | 搞笑历史卡通 | katong | canvas2d |
| 104 | hd-2d | 2.5D 像素 | youxi | pixel, webgl |
| 105 | microgame | 微游戏快闪 | youxi | pixel |
| 106 | game-show | 节奏综艺 | youxi | canvas2d |
| 107 | ascii-crt | CRT 字符终端 | youxi | canvas2d, film-post |
| 108 | backrooms | 后室录像带 | dianying | three, film-post |
| 109 | scratch-film | 胶片直刻 | dianying | canvas2d, film-post |
| 110 | double-exposure | 双重曝光 | dianying | canvas2d, webgl |
| 111 | mascot-screencast | 像素小人录屏 | xinxi | canvas2d, pixel |
| 112 | tabletop-flythrough | 桌面卡片穿梭 | xinxi | three |
| 113 | spreadsheet | 表格动画 | xinxi | canvas2d |
| 114 | one-bit-dither | 1-bit 点阵 | youxi | pixel |
| 115 | circuit-board | 电路板 | caizhi | canvas2d, webgl |
| 116 | firefly | 萤火光点 | caizhi | webgl |
| 117 | flow-field | 流场风线 | caizhi | canvas2d, webgl |
| 118 | oscilloscope | 示波器数学 | caizhi | canvas2d, film-post |
| 119 | paper-popup | 纸片立体书 | caizhi | three |
| 120 | tilt-shift | 移轴微缩 | caizhi | three, film-post |
| 121 | caption-news | 字幕新闻 | xinxi | canvas2d |
| 122 | countdown | 倒计时分屏 | xinxi | canvas2d |
| 123 | city-symphony | 城市交响曲 | dianying | canvas2d, film-post |
| 124 | visual-investigation | 视觉调查 | xinxi | canvas2d |
| 125 | kino-montage | 构成主义蒙太奇 | dianying | canvas2d, film-post |
| 126 | telestrator | 体育战术板 | xinxi | canvas2d |
| 127 | news-package | 电视新闻包装 | xinxi | canvas2d |
| 128 | archive-lighttable | 档案灯箱 | xinxi | canvas2d, film-post |
| 129 | briefing-board | 案情板 | xinxi | canvas2d |
| 130 | data-physical | 实体数据 | caizhi | three |
| 131 | dark-documentary | 暗调纪录 | dianying | canvas2d, film-post |
| 132 | isometric-book | 等距绘本 | katong | three |
| 133 | lidar-survey | 激光点云 | caizhi | webgl |
| 134 | microscope | 显微镜 | caizhi | webgl |
| 135 | pip-simulation | 画中画模拟 | xinxi | canvas2d |
| 136 | satellite-briefing | 卫星简报 | xinxi | webgl |
| 137 | security-xray | 安检 X 光 | caizhi | webgl |
| 138 | thermal-camera | 热成像 | caizhi | webgl |
| 139 | transit-map | 地铁线路图 | xinxi | canvas2d |
| 140 | white-model | 白模 | caizhi | three |

与 72 变重合、不另建的 31 项按 72 变的 id 实现：水墨、皮影、浮世绘、剪纸、水彩、油画厚涂、蜡笔（含两种蜡笔）、粉笔黑板、白板、火柴人、丝网版画、瑞士、包豪斯、孟菲斯、极简线条、拼贴、霓虹招牌、橡皮管、赛璐璐、漫画分镜、16-bit RPG、低多边形、积木、默片、老新闻片、赛博 HUD、数据可视化、地图路线、产品发布、玻璃折射。
