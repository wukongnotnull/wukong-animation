# 第二批工程优化实施计划

目标：落地 `docs/wukong-code-project/specs/2026-12-18-1352-client-manifest-performance-design.md`。

架构：manifest 由 canonical JSON + Node 生成器输出；客户端矩阵由机器可读 JSON、校验/生成脚本和证据报告组成；渲染测量由 browser 管线的可选 profiling 与独立 bench 工具组成。技术栈为 Node.js 20+、node:test、Playwright。

## 文件职责

- `distribution/plugin-meta.json`：插件清单唯一事实源。
- `tools/build-manifests.mjs`：生成/检查各宿主 manifest。
- `tests/unit/manifests.test.mjs`：覆盖动态风格数、宿主差异、stale 检查。
- `tools/lint.mjs`、`package.json`、相关文档：接入生成检查。
- `distribution/client-validation.json`：真实客户端验证矩阵事实源。
- `tools/build-client-matrix.mjs`：校验矩阵并生成人类可读表。
- `tests/unit/client-validation.test.mjs`：覆盖状态、证据和旧版本不得计为当前 verified。
- `docs/client-support.md` 或等价生成文档：公开支持状态。
- `plugin/engine/pipelines/browser/index.mjs`：可选 profiling。
- `tools/bench-frame-transport.mjs`：生成 fixture、运行测量、输出摘要。
- `tests/unit/frame-transport.test.mjs` 或集成测试：确认默认关闭、开启后写出分解指标。
- `docs/wukong-code-project/reports/2026-12-18-frame-transport-measurement.md`：本机测量报告。

## 任务

### 1. manifest 单源化

1. 先写生成器单测：风格数来自 catalog；宿主文件保留必要差异；缺少生成文件或手改输出时 `--check` 失败。确认失败。
2. 从现有清单提取 canonical metadata 与宿主差异，写 `distribution/plugin-meta.json`。
3. 实现 `tools/build-manifests.mjs`，生成所有现有清单。
4. 运行生成器，核对 diff 只包含格式统一、动态事实和明确描述修正。
5. 接入 lint 与 desktop-plugin 测试；提交。

验证：`node --test tests/unit/manifests.test.mjs`、`node tools/build-manifests.mjs --check`、`npm run lint`。

### 2. 客户端验证矩阵

1. 先写矩阵校验测试：非法状态、缺证据、旧版本证据标 verified 都失败。确认失败。
2. 定义 `distribution/client-validation.json`，优先列 Claude Code、Codex、Devin/Cascade、Cursor、ChatGPT 本地执行；其他客户端可继承 untested。
3. 迁移现有 Codex 证据为 `stale`（老插件版本/老 commit），不得当作当前版本 verified。
4. 实现 `tools/build-client-matrix.mjs` 生成表格并接入 lint。
5. 如探针可安全自动化，补充最小 CLI 探测；否则保持 explicit untested，不虚构结果。
6. 提交。

验证：`node --test tests/unit/client-validation.test.mjs`、`node tools/build-client-matrix.mjs --check`、`npm run lint`。

### 3. 渲染帧传输测量

1. 先写 profiling 测试：默认不产生 profile；设置环境变量后输出分解指标，且渲染仍成功。确认失败。
2. 最小修改 browser pipeline，仅在环境变量开启时计时并写 JSON。
3. 实现 `tools/bench-frame-transport.mjs`：确定性小 fixture、proxy 渲染、汇总均值/占比。
4. 运行本机测量并写报告。
5. 提交。

验证：聚焦测试、`npm run test:browser`、一个小 smoke 样本；必要时 `npm test`。

### 4. 收尾

1. 更新 #192 评论。
2. 核对 diff 与 working tree。
3. 向用户汇报已完成、未验证和是否需要推送第二批。

## 完成情况（2026-12-18）

- manifest 单源化：`a942317`；`distribution/plugin-meta.json` 生成各宿主清单，lint 检查生成结果保持最新。
- 客户端验证矩阵：`7616b7a`；`distribution/client-validation.json` 区分 `verified/stale/failed/untested/unsupported`，旧版本证据不得冒充当前通过。
- 渲染帧传输测量：`25c4caa`；可选 profiling 默认关闭，`tools/bench-frame-transport.mjs` 与[测量报告](../reports/2026-12-18-frame-transport-measurement.md)已落地。结论是浏览器内 JPEG 编码占逐帧路径 64.1%（proxy）/ 78.1%（native），transport + decode 的理论上限只有 22.7% / 15.7%；WebCodecs 是最值得后续原型验证的方向，但本批未改生产编码路径。
- 收尾验证：`npm test` 1332/1332 通过；`npm run lint` 通过；`npm run test:browser` 通过；`npm run smoke -- --shard=3/4 ink-wash` 通过，3 帧平均差 0.00、变化像素 0.00%。
