# 工程加固第一批实施计划

目标：落地 `docs/wukong-code-project/specs/2026-12-18-1259-engineering-hardening-design.md` 的四项工程加固。

架构：风格事实继续由注册表和 catalog 提供；浏览器测试由仓库 runner 编排现有断言脚本；依赖身份仍由锁文件约束；smoke 分片只改变用例分配。技术栈为 Node.js 20+、node:test、Playwright、GitHub Actions。

全局约束（摘自 spec）：不改插件版本号，不发布、不推送 tag；不改变渲染算法、视觉阈值、签批语义或工作台产品行为；manifest 单源生成、真实客户端矩阵、渲染帧传输性能实验和大文件重构不在本批。

## 文件职责

- `plugin/engine/cli/commands/project.mjs`：推导新建风格默认 order。
- `tests/integration/new-style.test.mjs`：先验证默认 order 落后的问题，再验证修复。
- `plugin/skills/new-style/SKILL.md`、`plugin/skills/director/SKILL.md`、`plugin/commands/styles.md`、`plugin/skills/director/references/GLOSSARY.md`、`docs/ARCHITECTURE.md`、`tools/lint.mjs`：修正过期口径。
- `tests/unit/agent-documentation.test.mjs`：防止当前事实再次退回 72/73 变或已实现 kit 的规划中标记。
- `tools/test-browser.mjs`：编排浏览器测试夹具和三项断言脚本。
- `package.json`：增加 `test:browser`。
- `tests/smoke/run.mjs`：支持 shard 参数。
- `tests/unit/smoke-shard.test.mjs` 或等价测试：覆盖 shard 参数解析与分配。
- `.github/workflows/smoke.yml`：增加浏览器测试、依赖审计和 4 路 smoke matrix。
- `plugin/engine/package.json`、`plugin/engine/package-lock.json`：升级 playwright/Remotion 并固定 semver override。
- `tests/integration/remotion.test.mjs`：修正验证中暴露的负载敏感并发超时与诊断信息。

## 任务

### 1. 默认 order 与风格口径

1. 修改 `tests/integration/new-style.test.mjs`：默认 order 应大于当前最大内置 order。运行该单测，确认失败。
2. 最小修改 `project.mjs`：未显式传 `--order` 时取已登记风格最大 order + 1；显式参数不变。运行测试确认通过。
3. 新增 `tests/unit/agent-documentation.test.mjs`：扫描 Agent 可见文档中的过期当前事实。运行确认失败。
4. 更新文档与 lint 提示。运行测试与 `npm run lint`。
5. 提交。

验证：`node --test tests/integration/new-style.test.mjs tests/unit/agent-documentation.test.mjs`、`npm run lint`。

### 2. 浏览器测试入口

1. 新增 `tools/test-browser.mjs`，先保留严格入口；`package.json` 增加 `test:browser`。
2. 运行 `npm run test:browser`，根据真实失败修正 runner 或测试脚本，不改变产品行为。
3. 输出目录固定使用系统临时目录，运行后清理；失败时保留必要错误输出。
4. 提交。

验证：`npm run test:browser`。

### 3. smoke shard

1. 新增 shard 纯函数或测试可导入模块，先写非法参数和确定性分配测试，确认失败。
2. 修改 `tests/smoke/run.mjs` 支持 `--shard=<index>/<count>`。
3. 小范围实际运行一个命中风格的 shard。
4. 修改 workflow matrix、测试 lane 与 artifact 名。
5. 提交。

验证：`node --test tests/unit/smoke-shard.test.mjs`、`npm run smoke -- --shard=1/4 ink-wash`（或实际命中 ink-wash 的 shard）。

### 4. 依赖升级与审计

1. 修改 `plugin/engine/package.json` 精确版本与 `overrides`。
2. 运行 `npm --prefix plugin/engine install --package-lock-only --no-audit --no-fund` 更新锁文件。
3. 运行 `npm --prefix plugin/engine audit --audit-level=high`，确认退出码 0。
4. 更新 workflow 增加审计步骤。
5. 运行依赖相关的单元/集成测试和至少一个 browser pipeline smoke 小样本。
6. 提交。

验证：audit、相关测试、lint。

### 5. 核心纯函数直接测试

1. 为 `render-profile`、`semver`、`spoken-text` 补 characterization tests。
2. 运行新增测试。
3. 提交。

验证：`node --test tests/unit/render-profile.test.mjs tests/unit/semver.test.mjs tests/unit/spoken-text.test.mjs`。

### 6. 收尾

1. 复制或安装 worktree 依赖，运行 `npm test`、`npm run lint`、`npm run test:browser`。
2. 查看 diff，确认没有无关改动。
3. 在 #190 评论实施范围、验证结果和剩余后续项。
4. 若收尾验证暴露与产品语义无关的既有测试不稳定，先确认根因并最小修正测试，再重跑完整验证。
