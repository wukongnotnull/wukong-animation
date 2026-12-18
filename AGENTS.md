# wukong-animation 协作规则

本文件同时供 Codex 与 Claude Code 使用。`CLAUDE.md` 指向这里，两处规则保持同一份。

## 项目

wukong-animation 用代码逐帧制作动画，不调用视频生成模型，也没有生成费用。不要询问模型、数量、时长、费用或预算。

制作流程以 [plugin/skills/director/SKILL.md](plugin/skills/director/SKILL.md) 为准。插件源码在本仓库；已安装的插件缓存只读，不在缓存里改代码。

`films/` 被本仓库忽略。每支影片是独立 Git 仓库，影片签批只提交该影片仓库中的对应文件。

## 版本与记录

- 修改版本号前，先说明建议版本，得到明确允许后再改。
- 新建或修订 spec 默认通过，写完后直接实施。此授权只针对 spec，不包含版本号、发布和推送。
- 继续维护 GitHub issue 与 PR，不同步 GitHub Projects 看板。
- 对话里不全文贴剧本、分镜或长交付文稿，只给文件链接、短说明和待审事项。

## 开发

在仓库根目录运行，使用 Node.js 20 或更高版本：

- `npm test`：单元与集成测试
- `npm run lint`：清单、文档与架构检查
- `npm run smoke`：冒烟渲染
- `npm run test:browser`：工作台浏览器验证
- `npm run test:jianying`：剪映必跑集合

只运行与本次改动直接相关的检查。

## 收尾

核对改动并完成必要验证后，为本次改动建立 commit，保留无关的未提交文件。任务结束时检查分支和 Git worktree：已合并且闲置的删除；正在使用、有独立提交或未提交工作的保留，并说明原因。

## 内置风格与示范片

- 风格库扩充按 `docs/wukong-code-project/plans/2026-12-06-0748-style-library-expansion.md` 分批推进，进度记在 issue #176。
- 示范片只提交源文件（film.json、story.md、storyboard.md、shots/、audio/*.mjs）；`story.md` 需带模板的「人声文案」「自检与待确认」两节（templates-structure 测试会查）。
- 示范片自查：在临时工程里先 `initializeProduction` 再复制源文件，依次 `wka music`、`wka soundtrack`、`wka render --proxy`、`wka qc --proxy`，看接触表；不需要签批。
- 每个风格收尾：`npm run smoke -- <id>`（写 darwin 基准）、`node tools/render-stills.mjs <id>`、`node tools/build-catalog.mjs`，再跑 `npm test`、`npm run lint`。linux 基准需在 GitHub 手动运行 smoke workflow（勾选 update）后补交。
- 示范片视频不进仓库，在 waytoai.cn 落地页（https://waytoai.cn/wukong-animation ，源码在 wukongnotnull/waytoai-pro）展示：新增或改动风格后运行 `node tools/build-gallery-site.mjs <id>`（不带 id 则全部重做，产物在 `dist/gallery-site/{videos,posters}/`），再 `rsync -av --checksum dist/gallery-site/videos dist/gallery-site/posters ubuntu@118.25.83.245:/var/www/waytoai-media/wukong-animation/` 上传；风格有增减时在 waytoai-pro 运行 `node scripts/import-wukong-animation-showcase.mjs <本仓库路径>` 刷新清单。
- README 有用户未提交改动时，只暂存 progress / gallery 两个生成块。
- 画廊图默认取末镜 80% 处；以字幕卡、排行榜这类画面收尾的示范片，在 `tools/gallery-frames.json` 里按「镜号:秒」指定取帧点。
- 改已有风格的画面：先出每镜 3 帧的接触表逐帧看（`wka still <片目录> --proxy --at s01:1.0,s01:2.4,…`），再跑示范片自查；推近的镜头重点看标题、标注有没有被主体压住。
- 在 Git worktree 里跑 `npm test`：`node_modules` 与 `plugin/engine/node_modules` 不能用符号链接（集成测试会报管线不可用），用 `cp -cR` 从主工作区克隆一份。
- `node tools/new-style.mjs` 会在 `examples/` 留一个 `.gitkeep`，写好示范片后删掉（gallery 测试会把它当成示范片目录）。
- three 类风格：工具包在页面 load 后才可用，风格脚本顶层不要碰 THREE，用 `wk.three.lib()`；镜头之间相机路径要连续，否则 `wka qc` 会数出硬切。
