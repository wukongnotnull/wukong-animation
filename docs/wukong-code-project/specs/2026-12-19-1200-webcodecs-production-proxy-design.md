# WebCodecs 生产接入：proxy/daily 预览路径设计

跟踪 issue：#200。状态：已确认（用户授权 spec 默认通过）。

## 问题与目标

WebCodecs 原型（#196）证明了技术可行性，码率标定（#198）定出了工作点。当前状态：`WKA_WEBCODECS=1` 严格 opt-in——不支持即报错，不回退。这适合验证，不适合生产：用户要么不知道这个开关存在（拿不到 1.4–4.5× 速度收益），要么在不支持的平台上直接渲染失败。

目标：让 **proxy/daily 预览渲染默认走 WebCodecs**，不支持时自动回退 JPEG 路径，用户无感；native 正式输出保持 JPEG→x264 不变。

证据基础（已归档，不再重测）：

- 速度：proxy 1.4–2×、native 重负载 ≥4.5×（标定报告）；峰值 RSS 1/6、CPU 1/4（原型报告）。
- 保真：proxy bppf 0.13 与生产基线感知等价，低端损伤被度量正确捕获（标定报告，含视觉证据）。
- 字节：proxy 与 JPEG 链相当。
- 风险已定界：openh264 逐比特保真追不上 x264-crf16，native 正式输出不走 WebCodecs。

已核实的事实依据（写 spec 前验证）：

- 启用面：`wka preview`（daily 局部小样）、`wka render --proxy`、`wka final --proxy`、`wka qc --proxy` 都是 `proxy=true`；native 正式输出（`wka render`/`wka final` 无 --proxy）为 `proxy=false`——用 `proxy` 标志即可精确分流。**注意 `preview --native` 是 daily=true + proxy=false**：它是「原画质小样」，用户用它验收质量，而标定结论正是 native 保真追不上 x264——所以它必须留在 JPEG 路径。换言之启用条件是 `proxy === true`，不是 `proxy || daily`；daily 标志只影响 worker 数与缓存新鲜度，不参与 WebCodecs 决策。
- 缓存域：当前 `-wc` 后缀由 env var 驱动（`job.mjs` keyOf），默认启用后 env 不再存在，域逻辑必须改为按解析出的模式决定。
- CI 平台覆盖：npm test 的 test lane 只在 ubuntu-latest；三平台矩阵只用于 installation contracts（不跑集成测试）。跨平台 codec 验证需要新增轻量 lane。
- 剪映链路：成片进剪映走 native 正式输出，proxy 分段不进剪映草稿；且 WebCodecs 产物本身就是标准 H.264 faststart mp4（原型集成测试已验证 concat/时间轴），兼容面与 x264 产物相同。
- 色彩标记：两路径 yuvj420p full range，bt470bg vs bt709 各有正确标记，播放器按标记解码均正确；proxy 预览不做统一处理（标定报告已确认视觉等价）。

## 架构与组件边界

```
render() 调用（proxy/daily 或强制开启）
  → resolveWebCodecsMode(env, {proxy, daily, pipeline}) 纯函数解析语义
  → 缓存域 keyOf 按解析结果加 -wc 后缀（与探针结果无关，见下）
  → renderShots 启动浏览器后、worker 开始前：一次性 codec 探针
      探针失败 → 整次渲染走 JPEG（一条日志），无其他变化
      探针通过 → 各镜头走 WebCodecs
          镜头中途编码失败 → 禁用本次渲染的 WebCodecs、该镜头回队重试走 JPEG；
          再失败则是内容错误，按原样抛出（用户永远只看到 JPEG 路径的稳定报错）
```

- `plugin/engine/pipelines/browser/webcodecs.mjs`：加纯函数 `resolveWebCodecsMode`、`probeCodecSupport`（页面侧探针，自包含可序列化）；既有 strict 行为保留为 strict 模式。
- `plugin/engine/pipelines/browser/index.mjs`：renderShots 按模式探针、分发、中途失败回退；renderShot（JPEG）签名不动。
- `plugin/engine/core/job.mjs`：keyOf 缓存域改用 resolveWebCodecsMode。
- `wka check`：报告 WebCodecs 可用性（一行），方便用户与排障。
- CI：新增三平台 `webcodecs` lane，只跑 WebCodecs/PNG 捕获两组集成测试（strict 模式断言支持性）。

非目标：native 默认启用、内容自适应码率、VideoFrame 捕获成本攻坚、B 帧、硬件编码器调优、剪映链路改动。

## 接口、数据与行为

### 启用语义（`resolveWebCodecsMode`，纯函数）

`WKA_WEBCODECS` 环境变量四态：

| 值 | 语义 |
| --- | --- |
| 未设置（auto） | `proxy=true` 的渲染启用（lenient）；其余（含 `preview --native`）不启用 |
| `0` | 全不启用 |
| `1` | 全启用含 native（lenient，实验用） |
| `strict` | 全启用，不支持/失败即报错不回退（CI 与排障） |

非法值（如 `true`、`yes`）：报错并说明合法值——宁愿显式失败也不要用户以为开了其实没开（继承原型「只认明确值」的哲学）。pipeline 非 browser（remotion）时一律不启用，不论 env。

lenient 与 strict 的差别只在失败处理：lenient 回退 JPEG 并打日志，strict 抛错。启用范围内两者的编码路径完全相同。

### 缓存域

keyOf 的 `-wc` 后缀按 `resolveWebCodecsMode` 解析结果决定，**与运行时探针/回退结果无关**。理由：

1. 探针结果在浏览器启动后才知道，keyOf 在缓存查找时就要用——依赖探针会把纯函数变成运行时依赖，增加排序复杂度。
2. 两路径产物都是合法 mp4、过同一个 assertVideo 时间轴校验，正确性不依赖编码器；域分离的意义只是质量/字节一致性。同一台机器同一个引擎版本，解析结果稳定，实际产物自然一致。
3. 回退发生的概率极低（probe 失败是平台级、稳定的状态），即便发生，产物也是合格预览。

`WKA_WEBCODECS_BITRATE` 覆盖值继续进域（不同码率不互吃缓存），仅在启用时生效。

### 探针

`probeCodecSupport`（页面侧，自包含）：`typeof VideoEncoder` + 对 `codecCandidates()` 逐个 `VideoEncoder.isConfigSupported(encoderConfig(...))`——与 wcInitPage 用同一份配置构造函数，保证探针结果与实际配置一致。返回 `{ codec }` 或 null。在 renderShots 启动浏览器后用一个临时 page 执行，成本约百毫秒，每次渲染一次。

### 中途失败回退

worker 捕获 WebCodecs 镜头的错误后：

1. 设置会话级 `wcDisabled` 标志并记录原因，后续镜头直接走 JPEG；
2. 失败镜头重新入队（标记已重试一次），由任一 worker 以 JPEG 路径渲染；
3. JPEG 重试也失败 → 按现有 abort 机制抛出（这才是用户该看的错误：镜头内容问题，两路径表现一致）；
4. 日志一行说明回退原因，不刷屏。

strict 模式下不做任何回退，错误原样抛出（现状不变）。

### wka check

环境检查加一行：WebCodecs H.264 编码可用性（可用 codec 或「不可用，预览将回退 JPEG」）。复用 probeCodecSupport，需要启动一次浏览器——check 已经做浏览器可用性检查，增量成本小。

### CI 跨平台 lane

`.github/workflows/` 加三平台（ubuntu/macos/windows）`webcodecs` lane：`node --test tests/integration/webcodecs.test.mjs tests/integration/png-capture.test.mjs`。集成测试用 strict 模式（`WKA_WEBCODECS=strict`），任何平台不支持即红——这正是矩阵验证的目的。成本约 2 分钟/平台，远小于全量 npm test。

## 约束、兼容性与非目标

- 默认行为变化仅限 proxy/daily 预览：编码器从 x264 换成 openh264。native 正式输出逐比特不变。remotion 管线不变。
- 预览产物质量：标定已证感知等价；且预览产物不进剪映、不进交付。
- 不改版本号、不加 npm 依赖。
- 用户文档（skill 文档里若有性能/环境说明）随 PR 同步最小更新。

## 错误处理与运维

- 探针失败：一条日志「WebCodecs 不可用（原因），本次预览使用 JPEG 编码」，渲染继续。
- 中途失败：一条日志含镜头 id 与原因。
- strict 模式：错误信息附「如需自动回退请改用 WKA_WEBCODECS=1 或移除该环境变量」。
- 日志不逐帧刷屏；回退是会话级一次事件。

## 验收标准与测试

1. `resolveWebCodecsMode` 单测覆盖四态×proxy/native(含 preview --native 的 daily 组合)×pipeline、非法值报错。
2. 集成测试（lenient）：
   - proxy 默认（无 env）渲染产物确为 WebCodecs 编码（无 x264 SEI）且时间轴检查通过；
   - native 默认渲染仍为 x264（有 SEI）——零回归对照；
   - `WKA_WEBCODECS=0` 时 proxy 也走 x264；
   - 模拟不支持（strict 语义测试已有；lenient 用 dependency injection 或 mock 探针验证回退路径——具体手法在计划任务里定）。
3. 中途失败回退测试：注入编码器错误（如非法 bitrate 触发 configure 失败之外的运行时失败）验证回队重试与 JPEG 产物正确。
4. 缓存域测试：auto+proxy 与 `=0` 渲染互不命中；同模式重复渲染全命中。
5. `npm test`、`npm run lint`、`npm run test:browser` 全量通过；`npm run smoke -- --shard` 抽查一路。
6. CI 三平台 webcodecs lane 全绿。
