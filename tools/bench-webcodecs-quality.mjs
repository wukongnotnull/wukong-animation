#!/usr/bin/env node
// WebCodecs 码率/质量标定：4 个代表风格 × proxy/native × 5 档 bppf 梯子。
// 参考系为当前生产输出（JPEG→x264 crf16/23）；逐档测 SSIM/PSNR min/avg、字节/实际码率，
// 并导出放大局部图供视觉抽查。spec：docs/wukong-code-project/specs/2026-12-19-1102-webcodecs-bitrate-calibration-design.md
// 用法：node tools/bench-webcodecs-quality.mjs --out <report.json> [--only <style>] [--mode proxy|native] [--crops <dir>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';
import { outputSize } from '../plugin/engine/core/render-profile.mjs';
import { runRender, manifestSegments, probeVideo } from './bench-webcodecs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** spec 确认的梯子（bits/px/frame）与代表风格。 */
export const LADDER_BPPF = [0.02, 0.04, 0.07, 0.13, 0.20];
export const CALIBRATION_STYLES = ['ink-wash', 'cyber-hud', 'data-viz', 'charcoal'];

function parseArgs(argv) {
  const options = { out: null, only: null, mode: null, crops: null, shots: 2 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') options.out = argv[++i];
    else if (argv[i] === '--only') options.only = argv[++i];
    else if (argv[i] === '--mode') options.mode = argv[++i];
    else if (argv[i] === '--crops') options.crops = argv[++i];
    else throw new Error(`未知参数 ${argv[i]}`);
  }
  if (options.mode && !['proxy', 'native'].includes(options.mode)) throw new Error('--mode 只能是 proxy 或 native');
  return options;
}

/** 复制示范片并截取前 n 镜（音频剥离、cues 保留）。 */
export function writeStyleExcerpt(root, styleId, shots = 2) {
  const examples = path.join(ROOT, 'plugin/skills', styleId, 'examples');
  const films = fs.readdirSync(examples).filter((d) => fs.existsSync(path.join(examples, d, 'film.json')));
  if (!films.length) throw new Error(`${styleId} 没有示范片`);
  const lengthOf = (d) => JSON.parse(fs.readFileSync(path.join(examples, d, 'film.json'), 'utf8')).shots.reduce((t, s) => t + s.duration, 0);
  const name = films.reduce((a, b) => (lengthOf(b) < lengthOf(a) ? b : a));
  const dir = fs.mkdtempSync(path.join(root, `film-${styleId}-`));
  initializeProduction(dir);
  fs.cpSync(path.join(examples, name), dir, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  if (film.shots.length < shots) throw new Error(`${styleId} 示范片不足 ${shots} 镜`);
  film.shots = film.shots.slice(0, shots);
  film.audio = { voice_source: 'none' };
  fs.writeFileSync(filmFile, JSON.stringify(film, null, 2));
  return { dir, film, name };
}

/**
 * 逐镜质量：视频 vs pristine PNG 序列，RGB 域单次解码同时算 SSIM 与 PSNR 的 min/avg。
 * 必须先转 rgb24 再比对：两条路径的 YUV 矩阵不同（JPEG 路径 bt470bg、WebCodecs bt709），
 * 直接在 YUV 域比会把矩阵差计入误差（spec 修订 1 证据）。
 * 帧按序号一一对齐：视频第 i 帧对 PNG 第 i 帧（两路径帧时序一致、渲染确定性已证）。
 */
function qualityStats(video, pngDir) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-quality-'));
  try {
    const graph = '[0:v]format=rgb24,split=2[a1][a2];[1:v]format=rgb24,split=2[b1][b2];[a1][b1]psnr=stats_file=psnr.log;[a2][b2]ssim=stats_file=ssim.log';
    const r = spawnSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error',
      '-i', path.resolve(video),
      '-start_number', '0', '-i', path.join(pngDir, '%05d.png'),
      '-lavfi', graph, '-f', 'null', '-',
    ], { cwd: work, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`质量比对失败：${video}\n${String(r.stderr).slice(-400)}`);
    const read = (file, pattern) => {
      const values = fs.readFileSync(path.join(work, file), 'utf8').split('\n').flatMap((line) => {
        const m = pattern.exec(line);
        return m ? [Number(m[1])] : [];
      });
      if (!values.length) throw new Error(`${file} 没有读到任何帧`);
      return { min: Math.min(...values), avg: values.reduce((s, v) => s + v, 0) / values.length };
    };
    const psnr = read('psnr.log', /psnr_avg:([\d.inf]+)/);
    const ssim = read('ssim.log', /All:([\d.]+)/);
    return { psnr, ssim, frames: fs.readdirSync(pngDir).filter((x) => x.endsWith('.png')).length };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

const bareKey = (key) => key.replace(/-wc(-\d+)?/, '').replace(/-proxy$/, '');

function outputBitrate(bppf, W, H, fps) {
  return Math.round(bppf * W * H * fps);
}

/** 导出某镜 2s 处帧的中心局部 2× 放大图。 */
function exportCrop(video, outFile) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', '2', '-i', video, '-frames:v', '1', '-vf', 'crop=400:300:(iw-400)/2:(ih-300)/2,scale=800:600:flags=neighbor', outFile]);
  return r.status === 0;
}

async function calibrateOne(styleId, film, makeDir, { proxy, ladder, cropsDir }) {
  const size = outputSize({ size: film.size, fps: film.fps }, proxy);
  const rows = [];
  const dirs = [];
  const cleanup = () => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); };
  try {
    // JPEG 参考（生产基线）+ 同 run pristine PNG 捕获
    const refDir = makeDir();
    dirs.push(refDir);
    const pristineRoot = fs.mkdtempSync(path.join(os.tmpdir(), `wka-pristine-${styleId}-`));
    dirs.push(pristineRoot);
    const refProfile = path.join(refDir, 'profile.json');
    const ref = await runRender(refDir, { proxy, webcodecs: false, profilePath: refProfile, extraEnv: { WKA_CAPTURE_PNG_DIR: pristineRoot, WKA_WEBCODECS: '0' } });
    if (ref.exitCode !== 0) throw new Error(`${styleId} JPEG 参考渲染失败：${ref.stderr.slice(-400)}`);
    const refSegs = manifestSegments(refDir);
    const reference = {
      wallMs: ref.wallMs,
      segments: refSegs.map((s) => {
        const pngDir = path.join(pristineRoot, bareKey(s.key));
        if (!fs.existsSync(pngDir) || !fs.readdirSync(pngDir).length) throw new Error(`${styleId} ${s.key} 没有 pristine 捕获——真值缺失无法度量`);
        const q = qualityStats(s.file, pngDir);
        return { key: s.key, file: s.file, bytes: fs.statSync(s.file).size, ...probeVideo(s.file), psnrMinDb: q.psnr.min, psnrAvgDb: q.psnr.avg, ssimMin: q.ssim.min, ssimAvg: q.ssim.avg };
      }),
    };
    if (cropsDir) {
      const first = refSegs[0];
      if (first) exportCrop(first.file, path.join(cropsDir, `${styleId}-reference.png`));
    }

    for (const bppf of ladder) {
      const bitrate = outputBitrate(bppf, size.W, size.H, size.fps);
      const dir = makeDir();
      dirs.push(dir);
      const profilePath = path.join(dir, 'profile.json');
      const run = await runRender(dir, { proxy, webcodecs: true, profilePath, extraEnv: { WKA_WEBCODECS_BITRATE: String(bitrate) } });
      if (run.exitCode !== 0) throw new Error(`${styleId} bppf=${bppf} 渲染失败：${run.stderr.slice(-400)}`);
      const segs = manifestSegments(dir);
      const shots = [];
      for (const rs of refSegs) {
        const shotId = bareKey(rs.key);
        const ws = segs.find((s) => bareKey(s.key) === shotId);
        if (!ws) continue;
        const q = qualityStats(ws.file, path.join(pristineRoot, shotId));
        shots.push({
          shot: shotId,
          bytes: fs.statSync(ws.file).size,
          referenceBytes: fs.statSync(rs.file).size,
          ...probeVideo(ws.file),
          psnrMinDb: q.psnr.min, psnrAvgDb: q.psnr.avg,
          ssimMin: q.ssim.min, ssimAvg: q.ssim.avg,
        });
      }
      if (cropsDir && segs[0]) exportCrop(segs[0].file, path.join(cropsDir, `${styleId}-bppf-${bppf}.png`));
      rows.push({
        bppf, bitrateBps: bitrate, wallMs: run.wallMs,
        totalBytes: shots.reduce((s, x) => s + x.bytes, 0),
        referenceTotalBytes: shots.reduce((s, x) => s + x.referenceBytes, 0),
        shots,
      });
      process.stderr.write(`  [${styleId}] bppf=${bppf} 完成（ssimAvg ${(shots.reduce((s, x) => s + x.ssimAvg, 0) / shots.length).toFixed(4)}）\n`);
    }
    return { style: styleId, proxy, size, reference, ladder: rows };
  } finally {
    cleanup();
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wc-quality-'));
  const cropsBase = options.crops || path.join(root, 'crops');
  fs.mkdirSync(cropsBase, { recursive: true });
  const styles = CALIBRATION_STYLES.filter((s) => !options.only || options.only === s);
  const modes = options.mode ? [options.mode] : ['proxy', 'native'];
  const results = [];
  for (const styleId of styles) {
    for (const mode of modes) {
      const proxy = mode === 'proxy';
      const cropsDir = proxy ? null : cropsBase; // 放大图只出 native（proxy 是预览画质）
      const made = writeStyleExcerpt(root, styleId, options.shots);
      process.stderr.write(`[bench-quality] ${styleId} ${mode}（${made.name} 前 ${options.shots} 镜）\n`);
      // 每档独立复制片目录：参考与梯子互不吃缓存
      const makeDir = () => {
        const copy = fs.mkdtempSync(path.join(root, `run-${styleId}-`));
        fs.cpSync(made.dir, copy, { recursive: true, filter: (f) => !['.cache'].includes(path.basename(f)) });
        return copy;
      };
      const row = await calibrateOne(styleId, made.film, makeDir, { proxy, ladder: LADDER_BPPF, cropsDir });
      row.example = made.name;
      results.push(row);
      fs.rmSync(made.dir, { recursive: true, force: true });
    }
  }
  const report = { schemaVersion: 1, createdAt: new Date().toISOString(), ladderBppf: LADDER_BPPF, styles, results };
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (options.out) {
    fs.mkdirSync(path.dirname(path.resolve(options.out)), { recursive: true });
    fs.writeFileSync(options.out, json);
    process.stderr.write(`[bench-quality] 已写出 ${options.out}；放大图在 ${cropsBase}\n`);
  } else {
    process.stdout.write(json);
  }
  if (!options.crops) fs.rmSync(root, { recursive: true, force: true });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
