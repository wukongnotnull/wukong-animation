# 示范片视频画廊页

2026-12-13。用户要求把示范片视频推送到 GitHub 方便预览，并选定：视频放 GitHub Pages 画廊页（`gh-pages` 分支），画质用成片全画质。本规范按仓库长期授权默认通过。issue #184。

## 问题与目标

- 138 个风格各有一支示范片，仓库只提交源文件和一张画廊静帧（`docs/gallery/<id>.jpg`）。想看动起来的效果，只能装好环境自己渲染。
- 目标：每个风格的示范片成片可以在浏览器里直接播放；README 的画廊图点一下就到对应视频。

## 架构与组件边界

- `tools/gallery-site.mjs`：纯函数。`pickExample(skillDir)` 选出风格的示范片（最短的一支，与 `render-stills.mjs` 的规则相同）；`renderPage(entries)` 生成画廊页 HTML；`siteProblems(files)` 按 Pages 限制检查体积。
- `tools/build-gallery-site.mjs`：命令行。逐个风格在临时工程里制作成片，写出站点目录 `dist/gallery-site/`（`dist/` 已被忽略）。
- `tools/publish-gallery-site.mjs`：命令行。把站点目录提交到 `gh-pages` 分支并推送。
- `tools/build-catalog.mjs`：README 画廊图外包一层链接，指向画廊页里对应风格的锚点。
- `main` 分支不放视频，`.gitignore` 不变；「示范片只提交源文件」的规则不变。

## 接口、数据与行为

- `node tools/build-gallery-site.mjs [风格id…]`
  - 对每个已选风格：新建临时工程（`initializeProduction` 后复制源文件），依次 `wka music`、`wka soundtrack`、`wka final`，把 `成片/` 里的主版 mp4 存为 `dist/gallery-masters/<id>.mp4`，然后删除临时工程。
  - 成片再转成网页码率写到 `dist/gallery-site/videos/<id>.mp4`：分辨率和帧率不变（1080p），libx264 `-preset slow -crf 26`，音频 AAC 128k，`+faststart`。原因见「约束」。
  - 指定风格 id 时只重做这些视频，其余保留已有文件；不指定则全部重做。`--encode-only` 不渲染，只把 `dist/gallery-masters/` 里已有的成片重新转码。
  - 封面用 `docs/gallery/<id>.jpg`，复制为 `posters/<id>.jpg`。
  - 每次都按 `plugin/catalog.json` 重写 `index.html`，只列出站点目录里有视频的风格；另写 `.nojekyll`。
  - 结束时打印视频数与总体积。
- 画廊页：单个静态 HTML，无外部依赖。按 catalog 的分类分节、按 `order` 排序；每个风格一张卡片，`id` 为风格 id（供锚点跳转），内容是 `<video controls preload="none" poster="posters/<id>.jpg" src="videos/<id>.mp4">` 和风格名。页面带目录（各分类的锚点）与仓库链接。风格名等文本做 HTML 转义。
- `node tools/publish-gallery-site.mjs`
  - 远端已有 `gh-pages` 时浅克隆它，没有时新建孤立分支；用站点目录替换全部内容，提交并普通推送（不强推）。内容没变化时不提交。
  - 提交说明带上 `main` 的短哈希，便于追溯是哪版源文件渲染的。
- 画廊页地址：`https://wukongnotnull.github.io/wukong-animation/`。README 画廊格子变为 `<a href="<地址>#<id>"><img …></a>`，画廊区上方加一句指向画廊页的说明。

## 约束、兼容性与非目标

- 不改版本号、不发布。
- GitHub Pages 限制：单文件 100 MB，站点不超过 1 GB。实测成片（crf 16）前 6 支合计 138 MB、单支最大 83 MB，138 支会远超 1 GB，所以画廊页保持 1080p、只降码率；同样 6 支转码后合计 22 MB。超过任一项时 `build-gallery-site` 报错并以非零退出，`publish-gallery-site` 拒绝发布。
- 视频在本机（darwin）渲染，与画廊静帧一致。非目标：CI 自动渲染和部署、竖屏副版、GIF、把视频嵌进 README。
- `gh-pages` 是生成分支，只由发布工具写入；历史按普通提交累积，内容相同的视频不会重复占用空间。

## 错误处理与运维

- 某个风格制作失败：打印风格 id 与失败的步骤，继续做其余风格，最后以非零退出并列出失败清单；失败的风格保留旧视频（若有）。
- 发布前站点目录不存在或没有视频：报错退出。
- 新增或修改风格后：`node tools/build-gallery-site.mjs <id>`，再 `node tools/publish-gallery-site.mjs`。写入 AGENTS.md 的风格收尾步骤。
- Pages 需在仓库设置里开启一次（来源：`gh-pages` 分支根目录）。

## 验收标准与测试

1. `renderPage` 的输出里，每个传入的风格有一张 `id` 为风格 id 的卡片，视频与封面路径正确，分类按 catalog 顺序分节；文本经过转义。（单元测试）
2. `pickExample` 选最短的示范片；没有示范片时返回 null。（单元测试）
3. `siteProblems` 对超过 100 MB 的文件和超过 1 GB 的总量各报一条问题。（单元测试）
4. README 画廊区每张图都链接到画廊页对应锚点。（`tests/unit/gallery.test.mjs`）
5. 138 个风格的视频全部制作成功，站点体积在限制内；发布后画廊页可访问、视频可播放。（实际运行并在浏览器里查看）
6. `npm test`、`npm run lint` 通过。
