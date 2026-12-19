# 客户端支持矩阵

> 本文件由 `tools/build-client-matrix.mjs` 从 `distribution/client-validation.json` 生成，请勿手改。

更新日期：2026-12-19

这张表区分**安装契约**和**真实客户端验证**。安装契约只证明文件能按约定复制、升级、卸载；真实客户端验证要求证据覆盖发现 skill、环境检查、最小渲染和媒体打开。`stale` 表示曾经通过，但证据不属于当前分发的插件版本，不能当作当前版本已通过。

| 状态 | 含义 |
| --- | --- |
| verified | 当前插件版本已有通过证据 |
| stale | 旧插件版本有通过证据，当前版本需重验 |
| failed | 有明确失败证据 |
| untested | 未验证 |
| unsupported | 该表面/步骤明确不适用或不可用 |

| 表面 | 渠道 | 优先级 | 发现 skill | 环境检查 | 最小渲染 | 媒体打开 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Devin Desktop / Windsurf（portable skills） | portable | 1 | untested | untested | untested | untested | Cascade 目录契约已测试；真实客户端未验证。 |
| ChatGPT 桌面本地执行（原生插件） | native | 1 | untested | untested | untested | untested | 需要能访问本地终端和文件的桌面执行环境；普通网页聊天不适用。 |
| Claude Code（原生插件） | native | 1 | verified (claude-2026-12-19-v035) | untested | untested | untested | 原生 marketplace 安装契约已测试；官方客户端已枚举 skill，但模型会话触发、环境检查与渲染未验证。 |
| Codex（原生插件） | native | 1 | verified (codex-2026-12-19-v035) | untested | untested | untested | Codex 原生清单与 marketplace 契约已测试；插件管理面已安装并枚举，但模型会话触发、环境检查与渲染未验证。 |
| Codex（portable skills） | portable | 1 | stale (codex-2026-10-29-portable) | stale (codex-2026-10-29-portable) | stale (codex-2026-10-29-portable) | untested | 0.15.0 证据只代表旧版本；当前 0.35.0 需要重新验证。 |
| Cursor（portable skills） | portable | 1 | untested | untested | untested | untested | Cursor 目录契约已测试；真实客户端发现与渲染未验证。 |
| Devin CLI/Desktop（原生插件） | native | 1 | verified (devin-2026-12-19-v035) | untested | untested | untested | Devin 原生清单契约已测试；本机正式安装渠道已枚举 skill，但模型会话触发、环境检查与渲染未验证。 |

## 证据

| ID | 日期 | 客户端 | 插件版本 | commit | 方法 | 材料 |
| --- | --- | --- | --- | --- | --- | --- |
| codex-2026-10-29-portable | 2026-10-29 | Codex CLI 0.147.0 | 0.15.0 | `1aa83f7` | 第一方安装器安装 portable 包到临时项目；codex app-server --stdio initialize + skills/list(forceReload) 发现入口；随后从安装副本执行 wka check、list styles、init、final | docs/wukong-code-project/reports/2026-10-29-agent-installation-validation.md |
| claude-2026-12-18-native | 2026-12-18 | Claude Code 2.1.352 | 0.33.0 | `a942317` | claude plugin validate plugin；claude plugin validate .claude-plugin/marketplace.json。官方客户端解析并枚举 skill 清单，未触发模型会话。 | docs/wukong-code-project/verification/2026-12-18-client-discovery.md |
| codex-2026-12-18-native | 2026-12-18 | Codex CLI 0.179.0 | 0.33.0 | `a942317` | 隔离 CODEX_HOME 中 codex plugin marketplace add / plugin add / plugin list；插件 installed, enabled，版本 0.33.0。未触发模型会话。 | docs/wukong-code-project/verification/2026-12-18-client-discovery.md |
| devin-2026-12-18-native | 2026-12-18 | Devin 3000.17.20 | 0.33.0 | `515e121` | 本机正式安装渠道 devin plugins list / info 只读确认 wukong-animation v0.33.0 并枚举 skills。未触发模型会话。 | docs/wukong-code-project/verification/2026-12-18-client-discovery.md |
| claude-2026-12-19-native | 2026-12-19 | Claude Code 2.1.353 | 0.34.0 | `eb46d83` | claude plugin validate plugin；claude plugin validate .claude-plugin/marketplace.json。官方客户端解析并枚举 skill 清单，未触发模型会话。 | docs/wukong-code-project/verification/2026-12-19-client-discovery-v034.md |
| codex-2026-12-19-native | 2026-12-19 | Codex CLI 0.179.0 | 0.34.0 | `eb46d83` | 隔离 CODEX_HOME 中 codex plugin marketplace add / plugin add / plugin list；安装到缓存 0.34.0 并枚举为 installed, enabled。 | docs/wukong-code-project/verification/2026-12-19-client-discovery-v034.md |
| devin-2026-12-19-native | 2026-12-19 | Devin 3000.17.20 | 0.34.0 | `eb46d83` | plugin/ 本地副本 devin plugins install --local；list 显示 v0.34.0 与正式 v0.33.0 并存；info 枚举全部 skill。验证后 remove 并确认用户注册表恢复。 | docs/wukong-code-project/verification/2026-12-19-client-discovery-v034.md |
| claude-2026-12-19-v035 | 2026-12-19 | Claude Code 2.1.353 | 0.35.0 | `075fe23` | claude plugin validate plugin；claude plugin validate .claude-plugin/marketplace.json。官方客户端解析并枚举 skill 清单，未触发模型会话。 | docs/wukong-code-project/verification/2026-12-19-client-discovery-v035.md |
| codex-2026-12-19-v035 | 2026-12-19 | Codex CLI 0.179.0 | 0.35.0 | `075fe23` | 隔离 CODEX_HOME 中 codex plugin marketplace add / plugin add；安装到缓存 0.35.0（安装输出明示版本路径）。 | docs/wukong-code-project/verification/2026-12-19-client-discovery-v035.md |
| devin-2026-12-19-v035 | 2026-12-19 | Devin 3000.17.20 | 0.35.0 | `075fe23` | plugin/ 本地副本 devin plugins install --local；list 显示 v0.35.0 与正式 v0.34.0 并存；skill 清单枚举正确。验证后 remove 并确认用户注册表恢复。 | docs/wukong-code-project/verification/2026-12-19-client-discovery-v035.md |

## 验证协议

新增证据时，先记录客户端版本、平台、插件版本、源码 commit、操作方法和 artifact/report 路径，再把对应步骤改为 verified/stale/failed。不得把目录安装契约、模型口头声明或旧版本结果写成当前版本 verified。媒体打开必须实际打开视频或剪映草稿；只生成文件不算通过。
