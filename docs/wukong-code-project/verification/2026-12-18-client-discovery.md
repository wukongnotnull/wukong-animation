# 客户端发现验证记录（2026-12-18）

本记录只覆盖真实客户端的插件/skill 发现，不声称环境检查、最小渲染或媒体打开已通过。

## Claude Code 2.1.352（原生插件）

证据最初在 rebase 前提交 `79b270a2a28c485a7414057025220f1d50a19fef` 的插件内容上采集；合并 #191 后该提交重放为 `a9423174eb22463ad83783c72f67b967cb47fb88`，两者 tree hash 同为 `d6e317b60f82941ef6cb6c2969af73443652e871`，插件内容相同。运行：

```bash
claude plugin validate plugin
claude plugin validate .claude-plugin/marketplace.json
```

结果：两个命令退出码均为 0。第一条由 Claude Code 解析 `plugin/.claude-plugin/plugin.json` 并列出 `wukong-animation:setup`、`wukong-animation:film`、`wukong-animation:styles`、`wukong-animation:director` 与各风格 skill；第二条确认 marketplace manifest 有效。

边界：这是 Claude Code 官方插件校验/清单枚举，不是一次模型会话内的实际技能触发。

## Codex CLI 0.179.0（原生插件）

使用隔离的 `CODEX_HOME=/tmp/wka-codex-home-kFZAGN`，不修改用户既有 Codex 配置：

```bash
codex plugin marketplace add /Users/wukong/orca/workspaces/wukong-animation/nereid
codex plugin add wukong-animation@wukong-animation
codex plugin list
```

结果：三条命令退出码均为 0。marketplace 指向本工作区；插件安装到隔离缓存 `plugins/cache/wukong-animation/wukong-animation/0.33.0`；`codex plugin list` 显示：

```text
wukong-animation@wukong-animation  installed, enabled  0.33.0  /Users/wukong/orca/workspaces/wukong-animation/nereid/plugin
```

边界：这证明 Codex 插件管理面能安装、启用并枚举当前插件；尚未证明模型会话实际触发 skill。

## Devin 3000.17.20（原生插件）

本机已安装正式来源 `https://github.com/wukongnotnull/wukong-animation#plugin` 的 v0.33.0。只读运行：

```bash
devin plugins list --process-model in-process
devin plugins info wukong-animation --process-model in-process
```

结果：两个命令退出码均为 0。`list` 显示 `wukong-animation v0.33.0`；`info` 列出 `/wukong-animation:setup`、`/wukong-animation:film`、`/wukong-animation:styles`、`/wukong-animation:director` 与各风格 skill。

边界：证据来自已发布 v0.33.0（`515e1215be80663d84fa955c092753b985d81319`），不是本分支未发布改动；本分支没有改 skill 发现结构。也不是一次新模型会话内的实际技能触发。

## 清理说明

验证 Devin 隔离方式时曾误用 `--config` 假设它能隔离插件注册表，短暂安装了一个本地副本；发现后已用 `devin plugins remove plugin --process-model in-process` 移除，并确认恢复为原来的 3 个插件。未改动用户既有插件。
