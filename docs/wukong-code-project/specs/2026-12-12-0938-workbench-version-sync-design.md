# 审阅工作台跨版本平滑切换与发布版本号一致性校验

关联：[#178](https://github.com/wukongnotnull/wukong-animation/issues/178)

## 问题与目标

审阅工作台顶栏版本号由服务端按自身所在插件目录的 `plugin.json` 或 `bundle.json` 动态渲染，但存在两处版本同步盲区：

1. 本机工作台协调器通过 `/_workbench/status` 复用常驻服务时未返回和比对插件版本。插件升级后，若旧版工作台进程仍在监听默认端口（如 `63711`），新版 `wka workbench` 会静默接入旧版服务并立即退出，导致浏览器持续显示旧版本号与旧前端资源。
2. 仓库现有的清单一致性测试只比对了 `plugin/plugin.json`、`plugin/.codex-plugin/plugin.json`、`plugin/.claude-plugin/plugin.json` 与 `.claude-plugin/marketplace.json` 的 `plugins[0].version`，尚未覆盖 `.antigravity-plugin/plugin.json`、`.claude-plugin/marketplace.json` 的 `metadata.version` 以及 `README.md` 中的便携发布包版本引用。

目标是在保持本机单端口多项目体验与控制面安全边界的前提下，让新版 CLI 遇到已验证身份的旧版工作台时在同一端口平滑切换为新版服务并保留项目清单，对更高版本运行中服务只提示不降级，同时在测试与 `lint` 中锁死全渠道发布版本号一致性。本规范按仓库长期授权默认通过。

## 架构与组件边界

- **工作台服务端（`plugin/engine/cli/workbench-server.mjs`）**：负责解析自身插件版本、渲染顶栏版本标签、在控制面 `/_workbench/status` 暴露版本号，并提供受控制凭据保护的 `/_workbench/shutdown` 关闭入口。
- **工作台协调器（`plugin/engine/cli/workbench-service.mjs`）**：在 `startup.lock` 串行化保护下完成控制握手、语义化版本比对、前置目录合法性校验、旧版实例平滑停止与同端口重启接管。
- **工作台命令入口（`plugin/engine/cli/commands/workbench.mjs`）**：在跨版本接管或保留更高版本服务端时向终端输出明确版本说明；接管成为新持有进程后保持运行直至收到退出信号。
- **仓库校验与集成测试（`tools/lint.mjs`、`tests/integration/desktop-plugin.test.mjs`、`tests/integration/workbench-reuse.test.mjs`）**：校验所有随仓库维护的发布清单及文档中的版本号与 `plugin/plugin.json` 完全一致，并覆盖跨版本接管与防降级行为。

## 接口、数据与行为

- `readPluginVersion(root)` 从插件根目录依次读取 `plugin.json` 的 `version` 或 `bundle.json` 的 `pluginVersion`；满足严格三段式数字版本 `^\d+\.\d+\.\d+$` 时返回版本字符串（如 `"0.30.0"`），否则返回 `null`。页面顶栏在有版本时渲染 `v<version>`。
- 控制接口继续要求非浏览器请求（无 `Origin` 与 `Sec-Fetch-Site`）、精确匹配本机监听 `Host` 且携带常量时间比对通过的 `X-Wka-Control` 凭据：
  - `GET /_workbench/status` 返回 `{ service: "wka-workbench", protocol: 1, instanceId, version }`，其中 `version` 为 `"X.Y.Z"` 或 `null`。
  - `POST /_workbench/shutdown` 返回 `{ stopping: true }`，并在响应写出后立即关闭 HTTP 服务与空闲连接以释放端口。
- `openWorkbench` 握手验证 `service === "wka-workbench"`、`protocol === 1` 与 `instanceId === runtime.instanceId` 通过且显式 `--port` 无冲突后，按三段式语义化版本比较运行中服务端版本 `serverVersion` 与当前 CLI 版本 `clientVersion`：
  - **版本相同**（或当前 CLI 无有效版本号）：沿用既有复用路径，注册新增目录后返回 `{ reused: true, version: serverVersion, ... }`，当前命令退出。
  - **运行中服务端版本更高**（`serverVersion > clientVersion`）：不停止、不降级新版服务；照常通过 `/_workbench/projects` 注册目录并返回 `{ reused: true, version: serverVersion, newerServerVersion: serverVersion, clientVersion, ... }`，命令输出保留新版服务的提示后退出。
  - **运行中服务端版本更低或缺失版本标记**（`!serverVersion` 兼容 `<= 0.30.0` 旧服务，或 `serverVersion < clientVersion`）：
    1. 先对本次请求接入的目录执行与服务端一致的项目发现与符号链接边界校验；若目录非法则直接报错退出，不停止原服务、不改写目录清单。
    2. 优先调用受控接口 `POST /_workbench/shutdown` 请求旧服务关闭；若旧服务不支持该入口（如返回 `404`）且 `runtime.pid !== process.pid`，向已通过控制凭据验证的 `runtime.pid` 发送退出信号。
    3. 轮询等待旧监听释放（最长 3 秒）；释放后在同一端口（`port ?? catalog.port ?? 原监听端口`）启动当前版本服务，合并保留 `catalog.json` 中已有目录与本次请求目录，原子更新 `catalog.json` 与 `runtime.json`，返回 `{ reused: false, upgradedFrom: serverVersion || "legacy", version: clientVersion, ... }`，并由本次命令持有新服务进程。
- 全渠道发布版本号一致性检查以 `plugin/plugin.json` 的 `version` 为唯一基准，要求以下位置全部严格相等：
  - `plugin/.codex-plugin/plugin.json` 的 `version`
  - `plugin/.claude-plugin/plugin.json` 的 `version`
  - `.claude-plugin/marketplace.json` 的 `metadata.version` 与 `plugins[0].version`
  - `.antigravity-plugin/plugin.json` 的 `version`
  - `README.md` 中便携安装章节引用的 GitHub Release 标签 `releases/tag/v<version>`、发布包链接文案 `v<version> 发布包` 及归档文件名 `wukong-animation-agent-skills-v<version>.zip`

## 约束、兼容性与非目标

- 不修改任何版本号，不执行发布或推送，不直接修改宿主已安装的插件缓存目录。
- 未通过 `runtime.json` 控制凭据与 `instanceId` 双重验证的进程或端口绝不发送关闭请求或系统信号；非工作台占用端口仍原样报错。
- `--port 0` 临时独立服务行为不变，不读写统一服务 `catalog.json` / `runtime.json`。
- `plugin/engine/package.json` 的引擎内部版本（`0.2.0`）与历史归档 `docs/releases/*.md` 保持各自职责，不与插件发布版本强行等同。

## 错误处理与运维

- 请求接入的目录不存在、不是目录或含禁止跟随的 `films` 符号链接时，在触碰运行中旧服务之前失败，原旧版服务与 `catalog.json` 保持完好。
- 旧版服务在 3 秒超时内仍未释放端口时，放弃接管并抛出包含监听地址与旧版版本信息的可操作错误，不覆盖仍存活实例的运行记录。
- 接管在同一 `127.0.0.1:<port>` 原地完成，已打开的浏览器标签页无需更换地址或凭据即可继续同源访问并获取新版顶栏版本号。

## 验收标准与测试

1. `/_workbench/status` 返回当前插件版本号；浏览器带 `Origin` 或 `Sec-Fetch-Site` 请求 `/_workbench/shutdown` 及无凭据/错凭据请求均返回 `403`。
2. 当运行中服务无 `version` 字段（模拟 `<= 0.30.0` 旧进程）或版本低于当前 CLI 时，新版启动在同一端口平滑接管，保留之前已登记的全部影片目录并加入新目录，顶栏返回新版版本号。
3. 当运行中服务版本高于当前 CLI 时，低版本调用复用现有服务并登记新目录，不停止或降级高版本服务，且终端输出版本保留提示。
4. 新接入目录含非法 `films` 符号链接时，跨版本调用直接报错，旧版运行中服务与目录清单不受影响。
5. `npm test` 与 `npm run lint` 均校验 `.antigravity-plugin/plugin.json`、`.claude-plugin/marketplace.json`（含 `metadata.version`）及 `README.md` 发布包版本号与 `plugin/plugin.json` 一致，人为改乱任一处即报错失败。
