# WebCodecs 码率/质量标定实施计划

目标：按 spec 跑出 4 风格×2 模式的码率梯子曲线，得出 proxy/native 默认 bppf 并按结论调整 `defaultBitrate`（spec：`docs/wukong-code-project/specs/2026-12-19-1102-webcodecs-bitrate-calibration-design.md`）。

架构：新工具 `tools/bench-webcodecs-quality.mjs` 复用 `bench-webcodecs.mjs` 辅助函数；不改管线（除可能的常量）。

技术栈：Node.js 20+、ffmpeg psnr/ssim 滤镜；无新依赖。

全局约束（摘自 spec）：JPEG 路径零变化；不改版本号；不加依赖；TDD。

## 文件

| 文件 | 职责 |
| --- | --- |
| `tools/bench-webcodecs.mjs` | 修改：加 direct-run guard、导出辅助函数（runRender/manifestSegments/probeVideo/psnrStats/writeInkFilm），行为不变 |
| `tools/bench-webcodecs-quality.mjs` | 新建：梯子驱动、SSIM/PSNR 度量、放大图导出、JSON 输出 |
| `tests/unit/webcodecs.test.mjs` | 若改常量：先改失败测试 |
| `plugin/engine/pipelines/browser/webcodecs.mjs` | 若改常量：defaultBitrate 新值/签名 |
| `docs/wukong-code-project/reports/<date>-webcodecs-bitrate-calibration.md/.json` | 标定报告与原始数据 |

## 任务

### 任务 1：bench-webcodecs 可复用化

步骤：
1. 给 `main()` 调用加 `process.argv[1]` 直跑 guard；导出 runRender/manifestSegments/probeVideo/psnrStats/writeInkFilm/writeSyntheticFilm/environment。
2. 冒烟：`node tools/bench-webcodecs.mjs --only synthetic-proxy --out /tmp/x.json` 行为不变。
3. 提交。

### 任务 2：标定工具

步骤：
1. `tools/bench-webcodecs-quality.mjs`：4 风格前两镜片段、jpeg 参考 + 5 档梯子、SSIM/PSNR min/avg、字节/实际码率、边界档放大图、JSON 输出。支持 `--only <style>`、`--mode proxy|native` 便于调试。
2. 用 `--only ink-wash --mode proxy` 小跑验证解析正确，修正后提交。

### 任务 3：全量标定与报告

步骤：
1. 完整运行（估 5–8 分钟，期间不跑其他重负载）。
2. 按决策规则得出推荐值，写报告（曲线表、放大图、风险）。
3. 提交。

### 任务 4：按结论调整 defaultBitrate（若需要）

步骤：
1. 先改 `tests/unit/webcodecs.test.mjs` 断言新常量/签名，确认失败。
2. 改实现，测试转绿。
3. `npm test`、`npm run lint` 全量；提交、推送、开 PR、更新 issue #198。
