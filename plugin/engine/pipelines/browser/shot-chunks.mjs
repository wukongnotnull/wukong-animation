// 镜内分段并行：把超长镜头按时间切成 lane-contiguous chunk（issue #205）。
// spec：docs/wukong-code-project/specs/2026-12-19-1500-shot-segment-parallelism-design.md
// 阈值来自实测（tools/probe-shot-chunk-overhead.mjs）：每镜固定开销 WC≈86ms/JPEG≈236ms，
// 每帧 10-14ms，concat ≈90ms——分割开销可忽略，目标是让 worker 不被长镜头闲置。

const targetFrames = (fps) => Math.max(45, Math.round(4 * fps));
const minChunkFrames = (fps) => Math.max(30, Math.round(2 * fps));

/**
 * 分割资格门（梯子实测修订）：队列已能喂饱 workers（镜头数 ≥ workers）时分割只添
 * chunk 开销与编码边界差异（C-uniform 实测 -16%），仅当镜头数不足 workers（有空闲
 * 容量）或存在 >2×中位数的长尾镜头时返回 true。
 * @param {number} shotFrames 本镜头帧数
 * @param {number[]} allFrames 全部待渲染镜头帧数
 * @param {number} maxWorkers renderWorkers 上限
 */
export function splitEligible(shotFrames, allFrames, maxWorkers) {
  if (allFrames.length < maxWorkers) return true;
  const sorted = [...allFrames].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return shotFrames > 2 * median;
}

/**
 * 计算镜头的 chunk 切分；不满足条件返回 null（走原单镜路径，零回归）。
 * @param {number} frameCount 镜头总帧数（shot.frames）
 * @param {{workers:number, fps:number, env?:object}} opts
 * @returns {null | Array<{start:number, count:number}>} 按时间序的 chunk 列表，Σcount=frameCount
 */
export function planShotChunks(frameCount, { workers = 1, fps = 30, env = process.env } = {}) {
  if (!Number.isInteger(frameCount) || frameCount <= 0) return null;
  if (workers <= 1 || env.WKA_SHOT_SPLIT === '0') return null;
  const target = targetFrames(fps);
  if (frameCount <= target) return null;
  const k = Math.min(
    Math.ceil(frameCount / target),
    Math.floor(workers),
    Math.floor(frameCount / minChunkFrames(fps)),
  );
  if (k < 2) return null;
  const base = Math.floor(frameCount / k);
  const rem = frameCount - base * k;
  const chunks = [];
  let start = 0;
  for (let i = 0; i < k; i++) {
    const count = base + (i < rem ? 1 : 0);
    chunks.push({ start, count });
    start += count;
  }
  return chunks;
}
