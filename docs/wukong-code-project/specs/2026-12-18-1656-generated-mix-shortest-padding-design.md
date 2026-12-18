# 引擎混音的 `-shortest` 安全尾隙

Status: Confirmed — 按 AGENTS.md，新建 spec 默认通过，写完后直接实施

日期：2026-12-18（Asia/Shanghai）

依据：[issue #194](https://github.com/wukongnotnull/wukong-animation/issues/194)；PR #193 push smoke 失败日志；本地 ffmpeg 8.0.1 最小复现；已批准的[统一时间轴与累计误差质检](2026-10-29-1407-timeline-integrity-design.md)。源码基线为 PR #193 合并后的 `origin/main`。

## 1. 问题与目标

小样 review 和 MP4 导出会把已验证的视频轨与 `.cache/mix.wav` 混合：视频 stream copy、音频编码 AAC，并用 `-shortest` 对齐。引擎混音理论上与视频时间轴等长，但 FFmpeg 在「视频不可切分复制 + AAC 重新编码 + 等长边界」下受同步队列、AAC frame 粒度和 mux 调度影响，偶尔丢弃末尾附近的视频 packet。PR #193 的 CI 出现 40 帧变 39 帧；同一 commit 另一路测试和本地全量测试通过，说明这是边界条件的间歇风险。

目标是做最小根因修复：引擎生成的混音在参与 `-shortest` 前始终带一个足够小但明确的尾部安全余量，让视频成为限制流；不放宽任何帧数、时间戳或时长检查，也不掩盖真正过短的用户声轨。

## 2. 架构与组件边界

| 组件 | 本批职责 |
| --- | --- |
| `core/ffmpeg.mjs` | 调整 `generatedMixPadding()` 的尾隙计算；这是唯一生产逻辑改动 |
| `cli/commands/media.mjs` | 继续在小样 review 混音时调用该 helper，不改调用方式 |
| `exporters/mp4/index.mjs` | 继续在 MP4 导出时调用该 helper，不改调用方式 |
| `tests/unit/timing.test.mjs` | 覆盖等长、轻微偏短、明显偏短、已经足够长和原始用户音频 |
| `tests/integration/music.test.mjs` | 继续作为真实 CLI 回归证据，不放宽预期 |

不重写 mux 架构、不改 browser/remotion 渲染、不改变 concat 或时间轴检查规则。

## 3. 接口、数据与行为

`generatedMixPadding(audio, duration, fps)` 仍返回追加给 ffmpeg 的参数数组；只有路径形如 `.cache/mix.wav` 的引擎生成混音可以补尾隙，其他音频一律返回空数组。

计算规则：

```text
gap = duration - probeDuration(audio)
repairLimit = 0.5 / fps + 1 / 48000
slack = 1025 / 48000   // 一个 1024-sample AAC frame 再加一个样本，约 21.35ms
```

- `gap > repairLimit`：返回空数组。混音明显短于视频时必须继续触发现有时间轴失败，不用静音掩盖。
- 其他情况计算 `pad = gap + slack`。
- `pad > 0`：返回 `['-af', 'apad=pad_dur=<pad>']`，使输入音频在编码前至少比视频时间轴长 `slack`。
- `pad <= 0`：音频已经比视频时间轴长至少 `slack`，返回空数组。

这意味着等长混音（`gap = 0`）也会补 `slack`；轻微偏短混音会补到同一个安全终点。补尾隙只发生在传给 ffmpeg 的滤镜里，不改写 `.cache/mix.wav` 原文件。

选择 `1025/48000` 是为了覆盖 AAC frame 粒度并严格离开等长边界；它只有约 21ms，不改变可听见内容。本批不把 `-shortest` 替换为显式音频 trim，因为那需要同时重新设计用户音频过短的诊断语义。

## 4. 约束、兼容性与非目标

- 不放宽 `inspectVideo()` 的帧数、CFR 时间戳、fps 或视频轨时长检查。
- 不对用户原始音频、外部音乐文件或非 `.cache/mix.wav` 路径补静音。
- 不明显短缺的引擎混音不得被补到视频中等长；超过 `repairLimit` 仍应失败。
- 不修改混音内容、响度、人声、配乐、字幕、剪映导出或视觉输出。
- 不在本批移除 `-shortest`、重编码复制视频、改 worker 策略或做 WebCodecs 原型。
- 不发布版本号。

## 5. 错误处理与运维

- 无法探测混音时长时维持现有行为：`probeDuration` 为 0 会使 gap 大于阈值，因而不补尾隙，后续错误仍由媒体命令或时间轴检查报告。
- ffmpeg 滤镜参数无效时命令失败，不写完成证据。
- 小样 review 或导出后的 `checkOutputTiming()` 继续作为最终防线；输出帧数不足时失败，不把失败当成可接受差异。
- 本修复只降低 `-shortest` 等长边界的调度敏感性，不承诺修复用户音频明显过短、损坏音频或非 CFR 输入视频。

## 6. 验收标准与测试

按 TDD 先补会失败的测试，再实现最小改动。

| 场景 | 预期证据 |
| --- | --- |
| `.cache/mix.wav` 与视频时间轴正好等长 | 返回 `apad` 参数，且补尾后的目标终点至少为 `duration + 1025/48000` |
| 混音轻微偏短但在半帧量化容差内 | 返回 `apad` 参数，补到同一安全终点 |
| 混音短缺超过半帧容差 | 返回空数组，不掩盖真实过短 |
| 混音已经长至少一个 AAC frame 安全余量 | 返回空数组，避免无谓滤镜 |
| 同内容但不在 `.cache/mix.wav` 路径 | 返回空数组，原文件字节不变 |
| 真实 ffmpeg 小样混音 | 等长输入 mux 后仍保持期望帧数、连续时间戳和视频轨时长 |
| 既有音乐集成测试 | `tests/integration/music.test.mjs` 通过，不更新预期、不跳过 |

完成前至少运行聚焦单测、音乐集成测试、`npm test` 与 `npm run lint`；PR CI 必须通过。记录 ffmpeg 版本与任何 skip，不用 skip 充当通过。
