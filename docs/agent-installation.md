# Agent 安装指南

正式发布包是 GitHub Release [v0.34.0](https://github.com/wukongnotnull/wukong-animation/releases/tag/v0.34.0) 的 `wukong-animation-agent-skills-v0.34.0.zip` 与同一次发布的 SHA256SUMS。源码也可运行 `npm run build:portable` 生成 dist。Claude/Codex/ChatGPT 继续使用各自原生渠道；Antigravity、Devin、Factory Droid 可用原生插件安装命令或 portable Agent Skills 安装器。

## 开始之前，你需要准备

1. **桌面执行环境**：Claude Code、Codex，或支持本地插件与本地执行的 ChatGPT 桌面环境——能运行终端命令、读写工程目录；ChatGPT 网页 / 手机端不支持。
2. **Node.js 20 或更高版本**：[nodejs.org](https://nodejs.org/) 下载安装。
3. **ffmpeg**（生成视频、处理声音），按系统安装：

| 系统 | 安装命令 |
|---|---|
| macOS | `brew install ffmpeg` |
| Windows | `winget install ffmpeg` |
| Ubuntu | `sudo apt install ffmpeg` |

以下几样可选，装了体验更好：

| 工具 | 有什么用 | 安装方式 |
|---|---|---|
| git | 每个环节确认后自动存版本，随时可退回 | [git-scm.com](https://git-scm.com/) |
| fonttools | 中文字体更小，渲染更快 | `pip install fonttools brotli` |
| whisper.cpp 与多语言模型 | 本机定位录音中的台词；可手工补时间点 | [本地语音准备](../plugin/skills/director/references/LOCAL-SPEECH.md) |

> 不确定装没装好？装完插件后说「用 wukong-animation 检查并配置环境」（Claude Code 运行 `/wukong-animation:setup`），逐项检查后告诉你缺什么、怎么装。

## Claude Code 原生插件安装

打开 Claude Code，依次输入三行（每行回车一次）：

```text
/plugin marketplace add wukongnotnull/wukong-animation
/plugin install wukong-animation@wukong-animation
/wukong-animation:setup
```

第 1 行添加来源，第 2 行安装插件，第 3 行下载渲染用的浏览器内核和依赖包（放在 `~/.wukong-animation/`，升级插件不用重下）。首次 `setup` 要下载依赖包（约 230 MB）和浏览器内核，请耐心等待。

## Codex / ChatGPT 桌面插件安装

插件含通用 Agent Plugins 清单、Codex 兼容清单和 `film`、`setup`、`styles` 技能。ChatGPT 桌面端需能访问本地终端与文件的执行环境；装插件不自动赋予本地执行能力。

在终端运行：

```bash
codex plugin marketplace add wukongnotnull/wukong-animation
codex plugin add wukong-animation@wukong-animation
```

第一行添加来源，第二行安装并启用（需要支持 `codex plugin` 的 Codex 版本）。也可在桌面端插件目录选 `wukong-animation` 来源安装启用。装完开新聊天；没发现本地来源就重启应用再看。

改动未发布时从**干净副本**试装：第一行换成 `codex plugin marketplace add /绝对路径/wukong-animation`；不要直接从含示范片成片与本机依赖的开发目录安装。副本准备见[贡献指南](CONTRIBUTING.md#桌面插件本地试装)。

装好后选插件「设置」入口，或发消息「用 wukong-animation 检查并配置本地制作环境」。设置成功后选好工程目录，再说「用 wukong-animation 拍一支关于秋天离别的水墨短片，20 秒」。浏览画风说「用 wukong-animation 推荐适合产品发布的动画风格」；继续制作说「用 wukong-animation 继续这个目录里的片子」。入口由 skills 提供，不依赖斜杠命令。

## Antigravity 原生插件安装

安装 Antigravity CLI 后，在终端运行：

```text
agy plugin install https://github.com/wukongnotnull/wukong-animation
agy plugin list
```

该 GitHub 仓库包含 Antigravity 清单 `.antigravity-plugin/plugin.json`，并将现有 `plugin/skills` 注册为插件技能目录。原生插件会随 Antigravity 管理并更新；也可从已克隆的源码目录运行 `agy plugin install .`。只想安装一个可独立更新的 Agent Skill 包时，继续使用下方 portable 安装器。

## Devin 原生插件安装

Devin CLI 与 Devin Desktop 登录后，在终端运行：

```text
devin plugins install wukongnotnull/wukong-animation#plugin
devin plugins info wukong-animation
```

插件在仓库的 `plugin/` 子目录（清单 `plugin/.devin-plugin/plugin.json`），安装后技能以 `/wukong-animation:<技能>` 出现，先运行 `/wukong-animation:setup`。默认记入个人插件清单、在登录的各台机器上生效；只装在本机加 `--local`，从已克隆的源码目录可运行 `devin plugins install --local ./plugin`。更新用 `devin plugins update wukong-animation`。不要安装仓库根目录：根目录的 AGENTS.md 是维护者规则，会被 Devin 当作常驻规则注入会话。

## Factory Droid 原生插件安装

在终端运行：

```text
droid plugin marketplace add wukongnotnull/wukong-animation
droid plugin install wukong-animation@wukong-animation --scope user
droid plugin list --scope user
```

仓库根的 `.factory-plugin/marketplace.json` 是 Droid 市场清单，唯一条目指向 `plugin/`（清单 `plugin/.factory-plugin/plugin.json`）。安装后在 Droid 里运行 `/setup` 或说“使用 wukong-animation 检查环境”。更新用 `droid plugin marketplace update wukong-animation` 与 `droid plugin update wukong-animation@wukong-animation --scope user`；只给当前项目安装把 `--scope user` 换成 `--scope project`。

## 升级诊断

v0.19.5 正式包不含这个新增入口，请使用包含第五批优化的安装包。

可从当前安装的引擎入口执行 `node <安装目录>/engine/bin/wka.mjs check --upgrade`，机器读取追加 `--json`。诊断只读且离线，显示插件/引擎版本、包格式、依赖身份及对应升级指引；远端最新版本和宿主是否已加载新版显示未知。发现失效的其他 marketplace 时提示手动核对，不自动改写配置。

## 安装与开始制作

需要 Node.js 20+。下载对应版本的 `wukong-animation-agent-skills-v<版本>.zip` 与 SHA256SUMS，核对校验和后用系统解压工具解压；进入包含 install-agent.mjs 的目录。以下命令不自动安装 Agent 客户端或渲染依赖：

```text
node install-agent.mjs list
node install-agent.mjs install --agent cursor --scope project --project "<已存在的项目绝对路径>" --dry-run
node install-agent.mjs install --agent cursor --scope project --project "<已存在的项目绝对路径>"
node install-agent.mjs status --agent cursor --scope project --project "<已存在的项目绝对路径>"
```

将 cursor 替换为下表 ID；用户级安装改为 `--scope global` 并去掉 --project。不确定写哪里时先 --dry-run；自动化加 --json 输出单个 JSON 结果，不混入日志。源码命令使用 `node tools/install-agent.mjs` 并追加 `--bundle "<仓库绝对路径>/dist/wukong-animation"`。

安装后按客户端的刷新/启用技能方法加载。发消息“使用 wukong-animation 检查环境”，检查通过后再说“使用 wukong-animation 列风格”或“使用 wukong-animation 开始制作一支短片”。工程写入用户选定目录。没有终端/文件权限时可准备简报，但不能执行制作。审片批准继续保留；已有草稿等选择不重复问。

## 工具与作用域

表中的 portable 路径均追加 /wukong-animation；不同客户端/版本可能需要启用技能。Antigravity App、CLI、IDE 的原生插件与技能目录见[官方技能文档](https://antigravity.google/docs/skills)和[插件文档](https://antigravity.google/docs/build-plugins)。其他工具的 minimumVersion 尚未确认数字下限，需使用支持 Agent Skills 的版本。下表是目录安装契约，实际发现、渲染和媒体打开证据见[客户端支持矩阵](client-support.md)与[历史验证记录](wukong-code-project/reports/2026-10-29-agent-installation-validation.md)，不能把该表当作全功能实测。

| ID | 工具族 | 项目目录 | 用户目录 | 状态 |
| --- | --- | --- | --- | --- |
| claude-code | Claude Code | .claude/skills | ~/.claude/skills | 目录契约适配 |
| codex | Codex | .agents/skills | ~/.agents/skills | 目录契约适配 |
| chatgpt-local | ChatGPT 桌面本地执行 | 原生插件 | 原生插件 | 保留原生渠道 |
| cursor | Cursor | .agents/skills | ~/.cursor/skills | 目录契约适配 |
| github-copilot | GitHub Copilot | .agents/skills | ~/.copilot/skills | 目录契约适配 |
| gemini-cli | Gemini CLI | .agents/skills | ~/.gemini/skills | 目录契约适配 |
| opencode | OpenCode | .agents/skills | ~/.config/opencode/skills | 目录契约适配 |
| cascade | Devin Desktop / Windsurf | .devin/skills | ~/.config/devin/skills | 目录契约适配 |
| antigravity | Antigravity | .agents/skills | ~/.gemini/config/skills | 目录契约适配 |
| cline | Cline | .agents/skills | ~/.agents/skills | 候选，禁止写入 |
| roo | Roo Code | .roo/skills | ~/.roo/skills | 目录契约适配 |
| kiro | Kiro | .kiro/skills | ~/.kiro/skills | 目录契约适配 |
| droid | Factory Droid | .agents/skills | ~/.factory/skills | 目录契约适配 |
| amp | Amp | .agents/skills | ~/.config/agents/skills | 目录契约适配 |
| continue | Continue | .continue/skills | ~/.continue/skills | 目录契约适配 |
| goose | Goose | .goose/skills | ~/.config/goose/skills | 目录契约适配 |
| qwen-code | Qwen Code | .qwen/skills | ~/.qwen/skills | 目录契约适配 |
| kimi-code | Kimi Code CLI | .agents/skills | ~/.agents/skills | 目录契约适配 |
| trae | Trae | .trae/skills | ~/.trae/skills | 目录契约适配 |
| codebuddy | CodeBuddy | .codebuddy/skills | ~/.codebuddy/skills | 目录契约适配 |
| qoder | Qoder | .qoder/skills | ~/.qoder/skills | 目录契约适配 |
| augment | Augment | .augment/skills | ~/.augment/skills | 目录契约适配 |
| openclaw | OpenClaw | skills | ~/.openclaw/skills | 目录契约适配 |
| openhands | OpenHands | .openhands/skills | ~/.openhands/skills | 目录契约适配 |
| pi | Pi | .agents/skills | ~/.agents/skills | 目录契约适配 |
| warp | Warp | .agents/skills | ~/.agents/skills | 目录契约适配 |
| zed | Zed | .agents/skills | ~/.agents/skills | 目录契约适配 |

具备 variants 的工具必须显式选择：cascade 使用 `--variant devin` 或 `--variant windsurf`；antigravity 使用 `--variant ide` 或 `--variant cli`；trae/qoder 使用 `--variant international` 或 `--variant cn`。目录如下，其他字段与主配置一致：

| ID / variant | 项目目录 | 用户目录 |
| --- | --- | --- |
| cascade / devin | .devin/skills | ~/.config/devin/skills |
| cascade / windsurf | .windsurf/skills | ~/.codeium/windsurf/skills |
| antigravity / ide | .agents/skills | ~/.gemini/config/skills |
| antigravity / cli | .agents/skills | ~/.gemini/antigravity-cli/skills |
| trae / international | .trae/skills | ~/.trae/skills |
| trae / cn | .trae/skills | ~/.trae-cn/skills |
| qoder / international | .qoder/skills | ~/.qoder/skills |
| qoder / cn | .qoder/skills | ~/.qoder-cn/skills |

Kiro CLI 默认 Agent 自动加载目录；自定义 Agent 需手动在资源声明中添加 `skill://.kiro/skills/**/SKILL.md`，安装器不会改已有配置。Kiro IDE 可导入包内 wukong-animation 子目录，单独核验。Cline 尚缺具体加载路径佐证，暂不启用。ChatGPT 普通网页聊天不等于桌面本地执行环境。

## 更新与卸载

先下载新版本发布包并解压，从新包目录执行同一命令的 upgrade；使用相同 agent/scope/project/variant。不会自动抓浮动 latest，不自动降级；同版本不同内容会拒绝覆盖。

```text
node install-agent.mjs upgrade --agent cursor --scope project --project "<项目绝对路径>" --dry-run
node install-agent.mjs upgrade --agent cursor --scope project --project "<项目绝对路径>"
node install-agent.mjs uninstall --agent cursor --scope project --project "<项目绝对路径>" --dry-run
node install-agent.mjs uninstall --agent cursor --scope project --project "<项目绝对路径>"
```

用户新增/修改/删除包内文件或同名外部技能时，升级卸载会停止，先自行备份与迁移后重试；没有强制覆盖开关。多个宿主共享一个物理目录时，卸载一个 owner 保留其余 owner，最后一个才删除。作品、其他技能及共享依赖缓存保留。自定义风格默认保存在用户资源目录，适合跨版本使用。

安装后同时有原生插件与 portable 入口时，核对两个版本并在宿主设置中手动停用重复项；安装器不修改宿主配置。找不到入口时先 status 核对作用域与目录，再按客户端文档刷新/启用，不要将同一包盲目复制到多个目录。中断事务可在重试时恢复；遇到用户改动或未知备份会保留文件并报错。

## 依据与限制

目录依据固定到 [skills 适配器源码 92a9a34](https://github.com/vercel-labs/skills/blob/92a9a34ac3bf88e695e468b90c7bf32f163d32c8/docs/agents.md)，Cascade 的当前目录补充[官方文档](https://docs.devin.ai/desktop/cascade/skills)。[调查报告](wukong-code-project/reports/2026-10-29-agent-installation-coverage.md)列出其他官方资料。

只有合同测试通过的具名 family 才计 portable 安装适配数；地区版和 IDE/CLI 不重复计数。远程/云端不继承本地资源或预览能力，应在其实际工作区安装检查。第三方安装器只有通过完整目录复制测试后才可作为渠道，本指南不承诺 npx skills add 本仓库已可用。
