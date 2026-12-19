# WebCodecs 码率/质量标定实施计划

目标：按 spec 跑出 4 风格×2 模式的码率梯子曲线，得出 proxy/native 默认 bppf 并按结论调整 `defaultBitrate`（spec：`docs/wukong-code-project/specs/2026-12-19-1102-webcodecs-bitrate-calibration-design.md`）。

架构：新工具 `tools/bench-webcodecs-quality.mjs` 复用 `bench-webcodecs.mjs` 辅助函数；JPEG 路径加 `WKA_CAPTURE_PNG_DIR` 无损真值捕获（修订 1：比较对象从 JPEG 参考改为 pristine 画布，依据见 spec 修订说明）。

技术栈：Node.js 20+、ffmpeg psnr/ssim 滤镜；无新依赖。

全局约束（摘自 spec）：JPEG 路径零变化；不改版本号；不加依赖；TDD。

## 文件

| 文件 | 职责 |
| --- | --- |
| `tools/bench-webcodecs.mjs` | 修改：加 direct-run guard、导出辅助函数（runRender/manifestSegments/probeVideo/psnrStats/writeInkFilm），行为不变 |
| `tools/bench-webcodecs-quality.mjs` | 新建：梯子驱动、对 pristine 的 SSIM/PSNR 度量、dev-jpeg 水平线、放大图导出、JSON 输出 |
| `plugin/engine/pipelines/browser/index.mjs` | 修改：帧循环加 `WKA_CAPTURE_PNG_DIR` 无损 PNG 旁路捕获（默认关闭，行为不变） |
| `tests/integration/webcodecs.test.mjs` 或新文件 | 捕获模式集成测试 |
| `tests/unit/webcodecs.test.mjs` | 若改常量：先改失败测试 |
| `plugin/engine/pipelines/browser/webcodecs.mjs` | 若改常量：defaultBitrate 新值/签名 |
| `docs/wukong-code-project/reports/<date>-webcodecs-bitrate-calibration.md/.json` | 标定报告与原始数据 |

## 任务

### 任务 1：bench-webcodecs 可复用化

步骤：
1. 给 `main()` 调用加 `process.argv[1]` 直跑 guard；导出 runRender/manifestSegments/probeVideo/psnrStats/writeInkFilm/writeSyntheticFilm/environment。
2. 冒烟：`node tools/bench-webcodecs.mjs --only synthetic-proxy --out /tmp/x.json` 行为不变。
3. 提交。

### 任务 1.5：pristine PNG 捕获（TDD）

步骤：
1. 先写集成测试：设 `WKA_CAPTURE_PNG_DIR` 渲染小样片，断言 `<dir>/<shotKey>/` 下 PNG 帧数与视频帧数一致、PNG 可解码且非纯色；不设环境变量时无捕获目录。
2. 在 JPEG 路径帧循环里加捕获：每帧追加 `canvas.toDataURL('image/png')` 写盘（视频管线照常）。
3. 测试转绿后提交。

### 任务 2：标定工具改造（方法论修订）

步骤：
1. 已完成初版（jpeg 参考对比、RGB 域单次解码双指标）；按修订 1 改造：参考渲染时开 PNG 捕获；梯子各档与 jpeg 参考统一对 pristine PNG 计算 SSIM/PSNR；输出 dev-jpeg 水平线。
2. 用 `--only ink-wash --mode proxy` 验证曲线可区分档位（dev-wc 应随码率单调改善并收敛），修正后提交。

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
