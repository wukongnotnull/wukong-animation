# 客户端发现验证记录（2026-12-19，v0.34.0）

本记录只覆盖真实客户端的插件/skill 发现，不声称环境检查、最小渲染或媒体打开已通过。验证在发布提交 `eb46d83a3f692212819bd3f45b501d946642a2cc` 的工作树内容上进行：版本号提升后、提交前的树与发布提交的插件内容一致（证据条目随下一提交落地，故 evidence 的 sourceCommit 可以准确指向发布提交）。

## Claude Code（原生插件）

在发布提交内容的工作区运行：

```bash
claude plugin validate plugin
claude plugin validate .claude-plugin/marketplace.json
```

结果：两个命令退出码均为 0，`Validation passed`。第一条由 Claude Code 解析 `plugin/.claude-plugin/plugin.json` 并枚举 skill 清单；第二条确认 marketplace manifest 有效。

边界：官方客户端校验/清单枚举，不是一次模型会话内的实际技能触发。

## Codex CLI（原生插件）

使用隔离的 `CODEX_HOME=/tmp/wka-codex-034-*`（mktemp 随机目录，验证后已删除），不修改用户既有 Codex 配置：

```bash
codex plugin marketplace add <本工作区>
codex plugin add wukong-animation@wukong-animation
codex plugin list
```

结果：三条命令退出码均为 0。插件安装到隔离缓存 `plugins/cache/wukong-animation/wukong-animation/0.34.0`；`codex plugin list` 显示：

```text
wukong-animation@wukong-animation  installed, enabled  0.34.0  <工作区>/plugin
```

边界：证明 Codex 插件管理面能安装、启用并枚举当前版本插件；尚未证明模型会话实际触发 skill。

## Devin 3000.17.20（原生插件）

本机正式安装渠道仍是已发布 v0.33.0，不能用来验证未发布版本。改用本地副本验证：将发布提交内容的 `plugin/` 复制到 `/tmp/wka-devin-verify-plugin`，以 `--local`（仅本机、不写入个人插件列表）安装：

```bash
devin plugins install --local -y /tmp/wka-devin-verify-plugin
devin plugins list --process-model in-process
devin plugins info wka-devin-verify-plugin --process-model in-process
```

结果：安装退出码 0 并枚举 `/wukong-animation:*` skill 清单。两个实例并存——用户正式安装 `wukong-animation (wukong-animation#plugin)` v0.33.0 不受影响；验证副本 `wukong-animation (wka-devin-verify-plugin)` v0.34.0 版本号、描述（140 种风格）与各风格 skill 枚举全部正确。验证后执行：

```bash
devin plugins remove wka-devin-verify-plugin --process-model in-process
```

确认恢复为原来的 3 个插件（tangseng、wukong-animation v0.33.0 官方源、devin-playbooks），临时目录已删除。

边界：本地路径安装绕过了 git 克隆环节，但 manifest 解析与 skill 枚举路径与正式安装相同；不是模型会话内的实际技能触发。
