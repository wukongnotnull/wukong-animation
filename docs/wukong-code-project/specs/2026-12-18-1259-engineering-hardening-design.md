# 工程加固第一批设计：风格口径、浏览器测试、依赖审计与冒烟分片

## 问题与目标

用户要求执行工程优化审计建议。本批只处理可以独立验证、风险可控的四项：

1. Agent 可见文档仍残留 72/73 变和工具包「规划中」口径；`wka new style` 的默认 order 仍固定为 101，已经插入 140 个内置风格中间。
2. `tests/browser/` 下的工作台浏览器验证脚本没有统一自动入口，也未接入 CI。
3. engine 依赖存在 critical/high 漏洞；CI 没有依赖审计步骤。
4. smoke workflow 串行渲染全风格库，反馈时间随风格数线性增长。
5. 部分核心纯函数缺少直接单元测试，后续重构只能靠集成测试间接保护。

目标是让 Agent 不再读到过期事实，让工作台浏览器验证可重复运行，把 critical/high 漏洞清零并防止回归，同时缩短 smoke workflow 的墙钟时间。

## 架构与组件边界

- 风格事实仍以 `style.json`、`kit.json` 与 `catalog.json` 为准；Markdown 文档不写会随库规模变化的总数。
- CLI 脚手架继续位于 `plugin/engine/cli/commands/project.mjs`，只改变默认 order 的推导，不改变显式 `--order` 行为。
- 浏览器测试继续使用现有 `tests/browser/*.mjs` 断言脚本；新增仓库级 runner 只负责启动夹具、调用脚本和清理进程，不重写断言。
- smoke 分片只改变用例分配方式，不改变视觉基准、确定性阈值或单风格渲染逻辑。
- 依赖身份仍由 `plugin/engine/package-lock.json` 与现有安装凭据约束，不引入浮动版本。

## 接口、数据与行为

### 风格口径与默认 order

- `wka new style <id> --name <名称>` 未显式传 `--order` 时，使用当前已登记风格最大 order 加一；显式 `--order` 保持原行为并继续要求 1–999 的整数。
- `plugin/skills/new-style/SKILL.md` 不再说自定义风格固定从第 73 变起，不把 `pixel`、`three`、`svg-gsap` 标为规划中。
- `plugin/skills/director/SKILL.md`、`plugin/commands/styles.md`、`plugin/skills/director/references/GLOSSARY.md`、`docs/ARCHITECTURE.md` 与 lint 提示不写已经过期的 72/73 变事实。
- 历史 release notes、`tools/plan72.json` 及其测试可以继续使用 72 变一词，因为那里描述的是原始规划表，不是当前风格总数。

### 浏览器测试入口

- 新增 `npm run test:browser`。
- runner 使用临时输出目录，先启动 `workbench-search-server.mjs`，从其 stdout 读取实际 URL，再依次运行 `workbench-search.mjs` 与 `workbench-fullscreen.mjs`；结束后可靠终止夹具服务。
- `workbench-preview-width.mjs` 已自行启动工作台，runner 直接运行它。
- 任一浏览器验证失败时整个命令失败；全部通过时输出每项结果。
- smoke workflow 在依赖与浏览器安装完成后运行该命令。

### 依赖升级与审计

- `playwright` 升级到 1.66.0；`remotion`、`@remotion/bundler`、`@remotion/renderer` 升级到 4.0.549，继续使用精确版本。避开发布不足一周的最新补丁，降低供应链风险。
- 使用 npm `overrides` 将 Remotion 传递依赖里的 `semver` 固定到 7.8.6、`terser` 固定到 5.51.4，消除上游 pin 住或锁文件滞留的已知漏洞版本；不放宽直接依赖版本。
- smoke workflow 增加 `npm --prefix plugin/engine audit --audit-level=high`，critical/high 漏洞会使 CI 失败；moderate/low 不阻断，由后续依赖维护继续处理。

### 核心纯函数直接测试

- 为 `render-profile`、`semver`、`spoken-text` 补 characterization tests，只固定当前明确语义，不改变实现。
- 其他核心模块的直接测试不在本批强制补齐。

### smoke 分片

- `tests/smoke/run.mjs` 支持 `--shard=<index>/<count>`；index 从 1 开始，按排序后的风格 id 以取模方式分配，count 必须为正整数且 index 不超过 count。
- 未传 `--shard` 时保持现有全量行为；显式风格 id 参数仍可再缩小范围。
- workflow 使用 4 个 shard 并行跑冒烟；基准更新 artifact 名称带 shard 编号，避免并行任务互相覆盖。
- 单元与集成测试仍在单独步骤运行，不复制到每个 shard；浏览器测试只在测试 lane 中运行一次。

## 约束、兼容性与非目标

- 不改插件版本号，不发布、不推送 tag。
- 不改变渲染算法、视觉阈值、签批语义或工作台产品行为。
- 不在本批实现 manifest 单源生成、真实客户端矩阵验证、渲染帧传输性能实验或大文件重构；这些记入 #190 后续待办。
- smoke 分片只缩短墙钟时间，可能增加 GitHub runner 总 CPU 消耗。
- 依赖升级必须通过现有单元、集成、浏览器与 smoke 验证；如视觉基准因浏览器升级出现真实差异，不在本批直接刷新基准，先报告并回退或单独处理。

## 错误处理与运维

- 浏览器测试 runner 在子进程失败、夹具启动失败或超时时返回非零，并尽量杀掉已启动进程。
- shard 参数非法时 smoke runner 立即失败，不静默跑错子集。
- npm audit 的网络或 registry 故障与真实漏洞一样会导致 CI 步骤失败，避免误以为已经审计。
- 依赖安装仍使用 lockfile；override 也写进 package/package-lock，可审查、可复现。

## 验收标准与测试

1. 新增或更新的测试先失败，再实现后通过：
   - 默认新建用户风格 order 大于当前最大内置 order；
   - 显式 `--order` 行为不变；
   - Agent 文档不再含过期的当前库规模或已实现 kit 的「规划中」标记；
   - smoke shard 参数解析与分配确定性有覆盖。
2. `npm run test:browser` 本地实际通过，输出搜索、全屏与预览宽度三项验证。
3. `npm test`、`npm run lint` 通过。
4. `npm --prefix plugin/engine audit --audit-level=high` 退出码为 0。
5. `npm run smoke -- --shard=1/4 ink-wash` 或等价小范围命令通过；workflow YAML 能表达测试 lane、4 个 smoke shard 与独立 artifact 名。
6. 新增核心纯函数测试通过。
7. 本批不要求本地全量 140 风格 smoke 全部重跑；若浏览器升级导致单风格基准差异，如实记录。
