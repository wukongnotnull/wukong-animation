# Devin 与 Factory Droid 原生插件安装

2026-12-12。用户要求让插件兼容 Factory、Devin 等 AI 工具的安装。本规范按仓库长期授权默认通过。

## 问题与目标

- 便携技能包已支持 Devin（`cascade` / `devin` 变体）和 Factory Droid（`droid`），但两者都有原生插件机制：插件随宿主管理、可一条命令安装与更新，技能显示为 `/<插件>:<技能>`。
- 实测现状（Devin CLI 3000.17、Droid 1.30.0）：两者都能借 Claude 插件兼容层安装 `plugin/`（Devin 读 `.claude-plugin/plugin.json`；Droid 读仓库根的 `.claude-plugin/marketplace.json` 并把 `.claude-plugin/` 改名缓存）。但这只是兼容回退：
  - 插件描述写的是「Claude 用代码逐帧渲染」，在 Devin 的插件列表里显示不准确；
  - Droid 部分版本只认 `.factory-plugin/marketplace.json`（社区有安装失败的报告）；
  - 文档里没有这两个工具的原生安装方式，用户只能走便携包。
- 目标：提供两套原生清单，写明安装命令，并把新清单纳入发布版本号一致性检查。

## 架构与组件边界

- `plugin/.devin-plugin/plugin.json`：Devin 原生插件清单（优先级高于 `.claude-plugin/plugin.json`）。技能目录沿用默认的 `skills/`。
- `plugin/.factory-plugin/plugin.json`：Droid 原生插件清单。存在 `.factory-plugin/` 时 Droid 原样缓存、不再做 Claude 路径改名；插件里没有 `agents/` 与 `.mcp.json`，不受影响。
- `.factory-plugin/marketplace.json`（仓库根）：Droid 原生市场清单，唯一条目指向 `./plugin`。
- 不在仓库根放 Devin 清单：Devin 会把插件根目录的 `AGENTS.md` 作为常驻规则注入每个会话，而仓库根的 `AGENTS.md` 是维护者协作规则，不能带给用户。Devin 用子目录形式安装：`devin plugins install wukongnotnull/wukong-animation#plugin`。
- 技能按「本文件真实路径上移两级」定位插件根和 `engine/`，不依赖宿主路径变量，两种宿主的缓存位置都适用。
- 便携包只打 `plugin/engine`、`plugin/skills`、`plugin/catalog.json`，不受新清单影响。

## 接口、数据与行为

- 两个插件清单字段：`name`（`wukong-animation`）、`version`、`description`（中性描述，不写特定宿主）、`author`、`homepage`、`repository`、`license`、`keywords`。
- Droid 市场清单：`name`（`wukong-animation`）、`description`、`owner`、`metadata.version`、`plugins[0]`（`name`、`source: "./plugin"`、`description`、`version`、`category`、`keywords`）。
- 安装命令：
  - Devin：`devin plugins install wukongnotnull/wukong-animation#plugin`（本机源码：`devin plugins install --local ./plugin`），之后 `/wukong-animation:setup`。
  - Droid：`droid plugin marketplace add wukongnotnull/wukong-animation`，`droid plugin install wukong-animation@wukong-animation --scope user`，之后 `/setup` 或「使用 wukong-animation 检查环境」。
- `tools/lint.mjs` 的 `checkReleaseVersions` 增加：`plugin/.devin-plugin/plugin.json`、`plugin/.factory-plugin/plugin.json`、`.factory-plugin/marketplace.json` 的 `metadata.version` 与 `plugins[0].version`。
- `tools/build-agent-docs.mjs` 生成的安装指南增加「Devin 原生插件安装」「Factory Droid 原生插件安装」两节；README「其他 Agent 工具」一段写上两条命令。

## 约束与非目标

- 不改版本号、不发布；新清单的版本与现有清单一致（0.31.0）。
- 不改技能内容与宿主能力说明（`director/HOSTS.md` 已按实际能力判断，不依赖品牌）。
- 非目标：Devin 云端会话的组织级分发（由管理员在 Customize 页添加仓库，与本仓库无关）。

## 验收标准与测试

1. `tests/integration/desktop-plugin.test.mjs` 断言新清单的名称、版本与 `plugin/plugin.json` 一致，Droid 市场条目指向 `./plugin`；版本漂移时 `checkReleaseVersions` 报出对应文件。
2. `npm run lint`、相关测试通过；`node tools/build-agent-docs.mjs --check` 一致。
3. 实测：`devin plugins install --local ./plugin` 显示新描述与全部技能；`droid plugin marketplace add <本地仓库>` 后能安装 `wukong-animation@<市场名>` 且缓存保留 `.factory-plugin/`。测完移除，不改动用户已有的安装。
