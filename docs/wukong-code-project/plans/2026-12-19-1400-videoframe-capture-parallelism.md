# 实施计划：预览渲染并行化（issue #203）

Spec：docs/wukong-code-project/specs/2026-12-19-1400-videoframe-capture-parallelism-design.md

## 任务 1：workers 梯子测量工具与数据

1. 写 `tools/bench-proxy-workers.mjs`：
   - 复用 bench-webcodecs-quality 的示范片复制/截取模式（ink-wash、cyber-hud 各前 4 镜——保证梯子高档位有足量 shot）；
   - 梯子 1/2/3/4 × 2 编码路径（WebCodecs auto / WKA_WEBCODECS=0 JPEG 对照）；
   - 每渲染：清缓存分段 → /usr/bin/time -l 包装或 spawnSync 计时 → 采样峰值 RSS（渲染期间后台 ps 轮询进程树）→ ffprobe 帧数校验 → 分段合并 SHA-256；
   - 输出 JSON + 控制台表。
2. 运行梯子（较重，后台）；分析数据，按 spec 决策规则得出结论。

## 任务 2：默认值实施（条件触发）

- 若决策为改：TDD 改 `renderWorkers`——先写失败单测（proxy/daily 自适应分支、cpus mock、env 覆盖不变），再实现；集成测试补「并行与串行输出逐比特一致」与「缓存键不含 workers」回归。
- 若决策为不改：跳过实现，报告记录。

## 任务 3：报告 + 验证 + 收尾

- 写报告（机制证据链、探针数据、梯子数据、决策依据）；
- `npm test`、`npm run lint`、smoke（ink-wash shard）全绿；
- issue #203 评论更新、推送、开 PR、盯 CI 到合并、关 issue、清理分支。
