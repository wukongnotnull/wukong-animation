# WebCodecs 生产接入实施计划

目标：proxy/daily 预览渲染默认走 WebCodecs，不支持自动回退 JPEG；native 不变（spec：`docs/wukong-code-project/specs/2026-12-19-1200-webcodecs-production-proxy-design.md`）。

架构：纯函数 `resolveWebCodecsMode` 统一解析语义；renderShots 启动后一次性探针；中途失败会话级禁用+回队重试；CI 三平台 lane。

技术栈：Node.js 20+、Playwright、ffmpeg；无新依赖。

全局约束：native 正式输出逐比特不变；remotion 管线不变；不改版本号；TDD（先失败测试后实现）。

## 文件

| 文件 | 职责 |
| --- | --- |
| `plugin/engine/pipelines/browser/webcodecs.mjs` | 加 `resolveWebCodecsMode`、`probeCodecSupport`；wcInitPage 支持测试注入 |
| `plugin/engine/pipelines/browser/index.mjs` | renderShots 探针+分发+中途回退 |
| `plugin/engine/core/job.mjs` | keyOf 缓存域改用 resolveWebCodecsMode |
| `plugin/engine/cli/commands/environment.mjs` | wka check 加 WebCodecs 可用性一行 |
| `tests/unit/webcodecs.test.mjs` | resolveWebCodecsMode 单测 |
| `tests/integration/webcodecs.test.mjs` | lenient 语义、回退、缓存域集成测试 |
| `.github/workflows/webcodecs-matrix.yml` | 新建三平台 lane |

## 任务

### 任务 1：resolveWebCodecsMode 纯函数（TDD）

步骤：
1. 先写失败单测：四态（unset/0/1/strict）× proxy/daily/native × browser/remotion pipeline、非法值报错、bitrate 覆盖值仅在启用时进缓存域。
2. 实现 `resolveWebCodecsMode(env, { proxy, daily, pipelineName })` → `{ enabled, strict, cacheDomain }`。
3. 转绿提交。

### 任务 2：探针与 renderShots 分发（TDD）

步骤：
1. 先写失败集成测试：
   - proxy 无 env 默认渲染产物无 x264 SEI（走了 WebCodecs）且时间轴过；
   - native 无 env 仍有 SEI（零回归）；
   - `WKA_WEBCODECS=0` proxy 有 SEI；
   - remotion 管线不受 env 影响（若 remotion 测试基建允许，否则单测覆盖）。
2. 实现 `probeCodecSupport`（页面侧自包含，复用 codecCandidates/encoderConfig）；renderShots 启动浏览器后探针，失败整次 JPEG 并打日志。
3. 转绿提交。

### 任务 3：回退路径（TDD）

步骤：
1. 测试钩子设计（写进代码注释与 spec 验收）：`WKA_WEBCODECS_TEST_PROBE_FAIL=1` 使探针返回 null；`WKA_WEBCODECS_TEST_FAIL_AFTER=N` 使页面侧编码器第 N 帧后抛错。两个钩子只在测试中使用，命名带 TEST 前缀。
2. 先写失败集成测试：probe-fail 时 lenient 渲染成功、产物有 SEI、日志含回退说明；mid-shot 失败时该镜头最终产物合法 mp4、时间轴过、日志含重试说明。strict 模式下两者都报错（已有部分覆盖）。
3. 实现中途回退：会话级 wcDisabled、镜头回队（重试标记防循环）、JPEG 再失败按原 abort 抛出。
4. 转绿提交。

### 任务 4：缓存域改造（TDD）

步骤：
1. 先写失败集成测试：auto+proxy 与 `WKA_WEBCODECS=0` 渲染互不命中缓存；同模式重复渲染全命中。
2. job.mjs keyOf 改用 resolveWebCodecsMode 的 cacheDomain（含 bitrate 覆盖值规则不变）。
3. 转绿提交。

### 任务 5：wka check 与 CI lane

步骤：
1. wka check 加一行 WebCodecs 可用性（复用 probe；若 check 已有浏览器检查则挂在其后）。
2. 新建 `.github/workflows/webcodecs-matrix.yml`：三平台矩阵，复制 smoke.yml 的依赖安装模式，跑 `node --test tests/integration/webcodecs.test.mjs tests/integration/png-capture.test.mjs`（测试内 strict）。
3. actionlint 验证；本地验证 check 输出。

### 任务 6：全量验证与收尾

步骤：
1. `npm test`、`npm run lint`、`npm run test:browser` 全量；`npm run smoke -- --shard=<n> ink-wash` 抽查。
2. proxy 渲染冒烟对照：preview 一支示范片看日志确认走 WebCodecs。
3. 提交、推送、开 PR、更新 issue #200、盯 CI 全绿（含新 lane 三平台）后合并。
