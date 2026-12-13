# 示范片视频在线预览

2026-12-13。用户要求把示范片视频放到网上方便预览。最初选了 GitHub Pages 画廊页，随后改为在 waytoai.cn 新建产品落地页展示、视频传到网站服务器的独立目录。本规范按仓库长期授权默认通过。issue #184；落地页见 wukongnotnull/waytoai-pro#123。

## 问题与目标

- 138 个风格各有一支示范片，仓库只提交源文件和一张画廊静帧（`docs/gallery/<id>.jpg`）。想看动起来的效果，只能装好环境自己渲染。
- 目标：每个风格的示范片在 https://waytoai.cn/wukong-animation 在线播放；README 的画廊图点一下就到对应视频。

## 架构与组件边界

- 本仓库只负责制作视频：`tools/build-gallery-site.mjs` 逐个风格在临时工程里制作成片并转码。
- `tools/gallery-site.mjs`：`pickExample(skillDir)` 选示范片（最短的一支，与 `render-stills.mjs` 相同）；`SITE_URL` 与 `filmUrl(id)` 给出落地页地址和风格锚点。
- `tools/build-catalog.mjs`：README 画廊图外包链接 `filmUrl(id)`，画廊区上方加一句指向落地页的说明。
- 落地页、nginx 与服务器目录由 waytoai-pro 负责；视频不进本仓库，`.gitignore` 与「示范片只提交源文件」的规则不变。

## 接口、数据与行为

- `node tools/build-gallery-site.mjs [风格id…] [--encode-only]`
  - 对每个已选风格：新建临时工程（`initializeProduction` 后复制源文件），依次 `wka music`、`wka soundtrack`、`wka final`，主版 mp4 存为 `dist/gallery-masters/<id>.mp4`，然后删除临时工程。
  - 成片转成网页码率写到 `dist/gallery-site/videos/<id>.mp4`：分辨率和帧率不变（1080p），libx264 `-preset slow -crf 26`，AAC 128k，`+faststart`。成片是 crf 16 的交付码率，单支最大约 160 MB，不适合网页播放。
  - 封面复制 `docs/gallery/<id>.jpg` 为 `dist/gallery-site/posters/<id>.jpg`。
  - 指定风格 id 时只重做这些视频；`--encode-only` 不渲染，只把已有成片重新转码。结束时打印视频数与总体积。
- 上传：`rsync -av --checksum dist/gallery-site/videos dist/gallery-site/posters ubuntu@118.25.83.245:/var/www/waytoai-media/wukong-animation/`。
- 落地页锚点：`https://waytoai.cn/wukong-animation#style-<id>`。

## 约束、兼容性与非目标

- 不改版本号、不发布。视频在本机（darwin）渲染，与画廊静帧一致。
- 非目标：CI 自动渲染和上传、竖屏副版、GIF、把视频嵌进 README。

## 错误处理与运维

- 某个风格制作失败：打印风格 id 与失败的步骤，继续做其余风格，最后以非零退出并列出失败清单；失败的风格保留旧视频（若有）。
- 新增或修改风格后：重做该风格视频并上传；风格有增减时在 waytoai-pro 运行导入脚本刷新清单。写入 AGENTS.md。

## 验收标准与测试

1. `pickExample` 选最短的示范片，没有示范片时返回 null；`filmUrl` 指向落地页锚点。（单元测试）
2. README 画廊区每张图都链接到落地页对应锚点。（`tests/unit/gallery.test.mjs`）
3. 138 个风格的视频全部制作成功并上传；落地页上可播放。（实际运行并在浏览器里查看）
4. `npm test`、`npm run lint` 通过。
