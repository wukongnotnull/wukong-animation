# 风格库扩充实施计划

目标：按 [spec](../specs/2026-12-06-0748-style-library-expansion-design.md) 把 70 个规划风格与 68 个扩展风格做成带示范片的内置风格。

架构：每个风格是 `plugin/skills/<id>/`（SKILL · STYLE · TECH · style.json · scripts · examples），通用能力进工具包；引擎核心不动。技术栈：browser 管线 + Canvas2D / WebGL，按批引入 film-post、pixel、three、d3 等工具包。

全局约束（摘自 spec）：只借选题、原创撰写；不模仿特定画家/作品/商标角色；不改版本号、不发布、不推送；每批 `npm test`、`npm run lint`、`npm run smoke -- <本批>`、示范片 `wka qc --proxy` 通过后提交。

## 文件

| 文件 | 职责 |
|---|---|
| `tools/plan72.json` | 新增 `extended`（第 73–140 变） |
| `tools/build-catalog.mjs` | 合并 `extended`，README 进度行带扩展计数 |
| `plugin/skills/<id>/**` | 每个风格 |
| `plugin/engine/kits/<kit>/**` | 按批实现的工具包 |
| `docs/gallery/<id>.jpg` | 画廊图 |
| `tests/smoke/baseline/darwin/<id>/**` | 冒烟基准 |

## 批次

| 批 | 内容 | 新工具包 |
|---|---|---|
| B0 | 规划表 `extended` + catalog/README | — |
| B1 | 东方 Canvas：工笔重彩、剪纸、木版年画、青花瓷、走马灯、敦煌壁画 | — |
| B2 | 手绘：铅笔速写、水彩、油画厚涂、蜡笔、粉笔黑板、炭笔、点彩 | — |
| B3 | 纯线稿图解：工程蓝图、等距信息图、爆炸拆解、线稿剖面、分色机械、说明书、笔式绘图仪、流水线 | — |
| B4 | film-post 工具包 + 电影年代/版画类 | film-post |
| B5 | pixel 工具包 + 游戏数字类 | pixel |
| B6 | svg-gsap（无 gsap）+ 平面排版与信息叙事 | svg-gsap |
| B7 | rig2d 工具包 + 卡通类：火柴人、橡皮管卡通、Q 版萌系、纸偶动画、赛璐璐、漫画分镜、小人书连环画、表情包贴纸（黏土定格用 three，留到 B9；50 年代扁平卡通、科幻情景卡通、搞笑历史卡通另排） | rig2d |
| B8 | WebGL 材质类：玻璃折射、液态金属、流体、光线行进抽象、晶体宝石、显微镜、热成像、安检 X 光、激光点云（webgl 工具包扩展到 0.1.1：画布纹理与数组 uniform；点云改用 canvas2d；粒子、萤火光点、流场风线另排） | webgl 0.1.1 |
| B9 | three 工具包 + 3D 类 | three |
| B10 | d3 / remotion 类：数据、地图、时间线、纪录片字幕、竖屏 | d3 |

## 每个风格的步骤

1. `node tools/new-style.mjs` 或手建目录；写 style.json（order 按规划表）。
2. 写 scripts 积木 → 在临时片里渲染静帧自查确定性。
3. 写 STYLE.md（10 节）、TECH.md、SKILL.md。
4. 写示范片（story · storyboard · film.json · shots · audio/build.mjs）。
5. `wka render --proxy`、`wka qc --proxy`，查看接触表，修到通过。
6. 批末：`npm run catalog`、`node tools/render-stills.mjs <ids>`、`npm run smoke -- <ids>`、`npm test`、`npm run lint`，提交。
