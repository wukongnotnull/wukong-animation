// browser 管线：Chromium 逐帧 seek → JPEG → ffmpeg(libx264)。
// 接口（所有管线一致）：check() / renderShots(job, todo, {onDone}) / renderStills(job, points, outDir)
import fs from 'node:fs';
import os from 'node:os';
import { renderWorkers } from '../../core/render-profile.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { requireDep } from '../../core/deps.mjs';
import { hasFfmpeg, openImagePipe, concatVideo } from '../../core/ffmpeg.mjs';
import { phaseStart, phaseEnd, phaseMark } from '../../core/phase-timing.mjs';
import { digest } from '../../core/evidence.mjs';
import { HOME } from '../../core/paths.mjs';
import { ENGINE_VERSION } from '../../core/paths.mjs';
import { aspectOf, orientationOf } from '../../core/variants.mjs';
import { planShotChunks, splitEligible } from './shot-chunks.mjs';
import {
  parseBitrateOverride, defaultBitrate, keyframeInterval, codecCandidates, encoderConfig,
  resolveWebCodecsMode, probeCodecSupportPage,
  createChunkValidator, wcInitPage, wcFramePage, wcFinishPage,
} from './webcodecs.mjs';

const RUNTIME_ORDER = ['wk.js', 'rng.js', 'easing.js', 'noise.js', 'timeline.js'];

const LAUNCH_ARGS = [
  '--allow-file-access-from-files',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  // 2D 画布走 CPU 光栅：在无 GPU 的机器上比 SwiftShader 模拟快 5–10 倍（WebGL 仍走 SwiftShader）
  '--disable-accelerated-2d-canvas',
  '--disable-background-timer-throttling',
  '--force-color-profile=srgb',
  '--font-render-hinting=none',
];

export async function check() {
  const missing = [];
  if (!hasFfmpeg()) missing.push('ffmpeg');
  let pw = null;
  try {
    pw = requireDep('playwright');
  } catch {
    missing.push('playwright');
  }
  if (pw) {
    try {
      const exe = pw.chromium.executablePath();
      if (!exe || !fs.existsSync(exe)) missing.push('chromium');
    } catch {
      missing.push('chromium');
    }
  }
  return {
    ok: missing.length === 0,
    missing,
    hint: missing.length ? '运行 /wukong-animation:setup（或 node engine/bin/wka.mjs setup）安装依赖。' : '',
  };
}

// 工具包声明的第三方库挂到 window.wkLib[名称]。UMD 构建按普通脚本放在工具包之前，加载时就可用；
// ES module 在页面 load 之前执行完，镜头在 load 之后注入，所以工具包要在调用时（而不是脚本加载时）取 wkLib。
// 库在加载时可能调用 Math.random（如生成 UUID）：module 按文档顺序执行，前后各插一段换成固定序列再换回。
function umdScripts(libs = []) {
  return libs.filter((l) => l.kind === 'umd').flatMap((l) => [
    `<script src="${pathToFileURL(l.file).href.replace(/"/g, '%22')}"></script>`,
    `<script>(window.wkLib ||= {})[${JSON.stringify(l.name)}] = window[${JSON.stringify(l.name)}];</script>`,
  ]);
}
function libScripts(libs = []) {
  libs = libs.filter((l) => l.kind !== 'umd');
  if (!libs.length) return [];
  return [
    '<script type="module">window.__wkRandom = Math.random; let n = 0x2545f491; Math.random = () => ((n = (Math.imul(n ^ (n >>> 15), 2246822507) + 0x6d2b79f5) >>> 0) / 4294967296);</script>',
    ...libs.map((l) => `<script type="module">import * as m from ${JSON.stringify(pathToFileURL(l.file).href)}; (window.wkLib ||= {})[${JSON.stringify(l.name)}] = m;</script>`),
    '<script type="module">Math.random = window.__wkRandom; delete window.__wkRandom;</script>',
  ];
}

const tags = (files) => files.map((s) => `<script src="${pathToFileURL(s).href.replace(/"/g, '%22')}"></script>`);

function buildHost(job) {
  const scripts = [
    ...RUNTIME_ORDER.map((f) => path.join(job.runtimeDir, f)),
    ...job.kits.map((k) => k.entryPath),
    ...job.styleScripts,
    ...job.filmScripts,
  ];
  for (const s of scripts) if (!fs.existsSync(s)) throw new Error(`脚本不存在: ${s}`);
  const config = {
    engineVersion: ENGINE_VERSION,
    W: job.W,
    H: job.H,
    designW: job.designW,
    designH: job.designH,
    aspect: aspectOf([job.designW, job.designH]),
    orientation: orientationOf([job.designW, job.designH]),
    fps: job.fps,
    seed: job.seed,
    fonts: job.fonts.stacks,
    proxy: job.proxy,
    style: job.style.id,
    cues: job.film.cues || {},
  };
  const tpl = fs.readFileSync(path.join(job.runtimeDir, 'host.html'), 'utf8');
  const base = job.browserBaseDir && pathToFileURL(job.browserBaseDir + path.sep).href.replaceAll('&', '&amp;').replaceAll('"', '%22');
  const html = tpl
    .replace('<head>', base ? `<head><base href="${base}">` : '<head>')
    .replace('{{FONT_CSS}}', job.fonts.css)
    .replace('{{CONFIG}}', JSON.stringify(config))
    .replace('{{W}}', job.W)
    .replace('{{H}}', job.H)
    .replace('{{SCRIPTS}}', [...tags(scripts.slice(0, RUNTIME_ORDER.length)), ...umdScripts(job.libs), ...tags(scripts.slice(RUNTIME_ORDER.length)), ...libScripts(job.libs)].join('\n'));
  const file = path.join(job.workDir, `host-${job.proxy ? 'proxy' : 'full'}.html`);
  fs.writeFileSync(file, html);
  return file;
}

let openShotPageSeq = 0;

async function openShotPage(browser, job, hostFile, shot) {
  const ospKey = `rs.openShotPage#${openShotPageSeq++}`;
  phaseStart(ospKey);
  const page = await browser.newPage({ viewport: { width: job.W, height: job.H }, deviceScaleFactor: 1 });
  const errors = [];
  const warned = new Set();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    else if (m.type() === 'warning' && !warned.has(m.text())) {
      warned.add(m.text());
      job.log(`  [${shot.id}] ${m.text()}`);
    }
  });
  try {
    await loadShot(page, job, hostFile, shot, errors);
  } catch (e) {
    await page.close().catch(() => {});
    phaseEnd(ospKey);
    throw e;
  }
  phaseEnd(ospKey);
  return { page, errors };
}

async function loadShot(page, job, hostFile, shot, errors) {
  await page.goto(pathToFileURL(hostFile).href);
  if (errors.length) throw new Error(`宿主页加载出错：${errors.join(' | ')}`);
  // 等字体就绪，避免前几帧用了 fallback 字体
  await page.evaluate(async (families) => {
    await Promise.all(families.map((f) => document.fonts.load(`48px '${f}'`, '永字八法').catch(() => {})));
    await document.fonts.ready;
  }, Object.keys(job.fonts.stacks));
  await page.evaluate((id) => wk._beginShot(id), shot.id);
  await page.addScriptTag({ path: shot.path });
  await page.evaluate(() => wk._endShot());
  const ok = await page.evaluate((id) => wk._hasShot(id), shot.id);
  if (errors.length || !ok) {
    throw new Error(`镜头 ${shot.id} (${shot.file}) 加载失败：${errors.join(' | ') || '文件里没有调用 wk.shot()'}`);
  }
}

async function renderFrame(page, shot, t, frame, type, quality, profile = false) {
  const args = [shot.id, { duration: shot.duration, start: shot.start, renderStart: shot.renderStart, wordFrames: shot.wordFrames }, t, frame, type, quality];
  if (!profile) {
    const b64 = await page.evaluate(
      ([id, meta, t, frame, type, quality]) => {
        wk._renderAt(id, meta, t, frame);
        return wk._grab(type, quality);
      },
      args
    );
    return Buffer.from(b64, 'base64');
  }
  const evalStart = performance.now();
  const result = await page.evaluate(
    ([id, meta, t, frame, type, quality]) => {
      const renderStart = performance.now();
      wk._renderAt(id, meta, t, frame);
      const grabStart = performance.now();
      const b64 = wk._grab(type, quality);
      const done = performance.now();
      return { b64, renderMs: grabStart - renderStart, grabMs: done - grabStart };
    },
    args
  );
  const evaluateMs = performance.now() - evalStart;
  const decodeStart = performance.now();
  const buffer = Buffer.from(result.b64, 'base64');
  return {
    buffer,
    metrics: {
      evaluateMs,
      renderMs: result.renderMs,
      grabMs: result.grabMs,
      transportMs: Math.max(0, evaluateMs - result.renderMs - result.grabMs),
      decodeMs: performance.now() - decodeStart,
    },
  };
}

function emptyFrameTotals() {
  return { evaluateMs: 0, renderMs: 0, grabMs: 0, transportMs: 0, decodeMs: 0, ffmpegWriteMs: 0, ffmpegEndMs: 0 };
}

function writeFrameProfile(file, profile) {
  profile.finishedAt = new Date().toISOString();
  profile.totals = emptyFrameTotals();
  for (const shot of profile.shots) {
    for (const [key, value] of Object.entries(shot.totals)) profile.totals[key] += value;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(profile, null, 2)}\n`);
}

/** 独立可用性探测（wka check 用）：自启浏览器在 file:// secure context 下探 codec，返回可用 codec 或 null。 */
export async function probeWebCodecsAvailability() {
  const { chromium } = requireDep('playwright');
  const browser = await chromium.launch({ args: LAUNCH_ARGS });
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wc-probe-')), 'probe.html');
  fs.writeFileSync(tmp, '<html><body></body></html>');
  try {
    const page = await browser.newPage();
    try {
      await page.goto(pathToFileURL(tmp).href);
      const configs = codecCandidates().map((codec) => encoderConfig({ codec, W: 1280, H: 720, fps: 30, bitrate: 2_000_000 }));
      return (await page.evaluate(probeCodecSupportPage, configs))?.codec ?? null;
    } finally {
      await page.close().catch(() => {});
    }
  } catch {
    return null;
  } finally {
    await browser.close().catch(() => {});
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
}

/** 探针磁盘缓存（issue #209）：键含浏览器版本+平台+配置 digest——浏览器升级自动失效。
 *  正负结果都缓存（不支持的平台每次渲染重探也是浪费）。WKA_PROBE_CACHE=0 禁用。 */
function probeCacheRead(key) {
  if (process.env.WKA_PROBE_CACHE === '0') return undefined;
  try {
    const file = path.join(HOME, 'cache', 'webcodecs-probe.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (data.key === key) return data.codec;
  } catch { /* 缓存缺失/损坏视为未命中 */ }
  return undefined;
}

function probeCacheWrite(key, codec) {
  if (process.env.WKA_PROBE_CACHE === '0') return;
  try {
    const file = path.join(HOME, 'cache', 'webcodecs-probe.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ key, codec }));
  } catch { /* 缓存写失败不影响渲染 */ }
}

/** 启动后一次性 codec 探针：配置与正式编码同一份（encoderConfig 构造），返回可用 codec 或 null。 */
async function probeWebCodecs(browser, job, hostFile) {
  // 测试钩子（仅集成测试使用）：模拟平台不支持，验证 lenient 回退与 strict 报错
  if (process.env.WKA_WEBCODECS_TEST_PROBE_FAIL === '1') return null;
  const bitrate = parseBitrateOverride() ?? defaultBitrate(job.W, job.H, job.fps);
  const configs = codecCandidates().map((codec) => encoderConfig({ codec, W: job.W, H: job.H, fps: job.fps, bitrate }));
  const cacheKey = digest({ version: browser.version(), platform: process.platform, arch: process.arch, configs });
  const cached = probeCacheRead(cacheKey);
  if (cached !== undefined) {
    phaseMark('rs.probeCacheHit', 0);
    return cached;
  }
  const page = await browser.newPage();
  try {
    // VideoEncoder 只在 secure context 暴露：about:blank 不是，必须导航到宿主页（file:// 是可信上下文）
    await page.goto(pathToFileURL(hostFile).href);
    const probed = (await page.evaluate(probeCodecSupportPage, configs))?.codec ?? null;
    probeCacheWrite(cacheKey, probed);
    return probed;
  } catch {
    return null;
  } finally {
    await page.close().catch(() => {});
  }
}

export async function renderShots(job, todo, { onDone } = {}) {
  const { chromium } = requireDep('playwright');
  phaseStart('rs.buildHost');
  const hostFile = buildHost(job);
  phaseEnd('rs.buildHost');
  // 生产语义（issue #200）：auto 仅 proxy 启用；lenient 探针失败回退 JPEG；strict 失败即报错。
  // 码率覆盖值先验掉，别等镜头渲到一半才报
  const wcMode = resolveWebCodecsMode(process.env, { proxy: job.proxy, pipelineName: job.pipeline?.name ?? 'browser' });
  if (wcMode.enabled) parseBitrateOverride();
  phaseStart('rs.launch');
  const browser = await chromium.launch({ args: LAUNCH_ARGS });
  phaseEnd('rs.launch');
  // 镜内分段并行（issue #205）：超长镜头按 planShotChunks 切成 chunk 级工作项，
  // worker 拉取执行；chunkCount=1 的镜头 chunkOut=out，与原单镜路径完全一致。
  // 并行度上限用 renderWorkers 而非 todo.length——分段后工作项可以超过镜头数。
  // shotStates 按镜头跟踪 chunk 完成度，末位 chunk 完成者负责镜内 concat 组装。
  const maxWorkers = renderWorkers(job);
  const queue = [];
  const shotStates = new Map();
  const workItem = (state, spec, retried = false) => ({
    ...state.item,
    startFrame: spec.start,
    frameCount: spec.count,
    chunkIndex: spec.chunkIndex,
    chunkCount: state.specs.length,
    chunkOut: spec.chunkOut,
    ...(retried ? { retried: true } : {}),
  });
  // 分割资格门（梯子实测修订）：队列已能喂饱 workers 时分割只添开销（C-uniform 实测 -16%），
  // 仅当镜头数不足 workers（有空闲容量）或存在 >2×中位数的长尾镜头时才分。
  const allFrames = todo.map((i) => i.shot.frames);
  for (const item of todo) {
    const plan = splitEligible(item.shot.frames, allFrames, maxWorkers)
      ? planShotChunks(item.shot.frames, { workers: maxWorkers, fps: job.fps })
      : null;
    const specs = (plan ?? [{ start: 0, count: item.shot.frames }]).map((c, idx) => ({
      ...c,
      chunkIndex: idx,
      chunkOut: plan ? `${item.out}.chunk${idx}` : item.out,
    }));
    const state = { item, specs, done: new Set(), pending: new Set(), inflight: new Set(), assembling: false };
    shotStates.set(item.out, state);
    for (const spec of specs) {
      state.pending.add(spec.chunkIndex);
      queue.push(workItem(state, spec));
    }
    if (plan) job.log(`  ${item.shot.id} 分 ${plan.length} 段并行渲染（${item.shot.frames} 帧）`);
  }
  const workers = Math.min(queue.length, maxWorkers);
  // 任何一个镜头失败，其余 worker 在下一帧停下；等所有 worker 都收拾干净再关浏览器
  const abort = { error: null };
  const profilePath = process.env.WKA_FRAME_PROFILE;
  const frameProfile = profilePath ? {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    film: { width: job.W, height: job.H, fps: job.fps, proxy: job.proxy, workers },
    shots: [],
  } : null;
  // 会话级 WebCodecs 状态：probe 之前是 null（未启用时 false）；中途编码失败会被禁用并回退
  const wc = { active: false, codec: null };
  try {
    if (wcMode.enabled) {
      phaseStart('rs.probe');
      wc.codec = await probeWebCodecs(browser, job, hostFile);
      phaseEnd('rs.probe');
      if (wc.codec) {
        wc.active = true;
        job.log(`  WebCodecs 预览编码已启用（${wc.codec}${wcMode.strict ? '，严格模式' : '，不支持时自动回退 JPEG'}）`);
      } else if (wcMode.strict) {
        throw new Error(`WebCodecs H.264 编码在当前浏览器不可用（候选 ${codecCandidates().join('/')} 均不支持）。严格模式不回落；如需自动回退请改用 WKA_WEBCODECS=1 或移除该环境变量`);
      } else {
        job.log('  WebCodecs 不可用，本次预览使用 JPEG 编码（x264）');
      }
    }
    // 镜内组装：全部 chunk 完成后 concat 成镜头分段（concat demuxer -c copy，chunk 首帧均为 IDR）
    const assembleShot = async (state) => {
      const { item } = state;
      if (state.specs.length === 1) {
        onDone?.(item);
        return;
      }
      const part = `${item.out}.part`;
      const list = `${item.out}.chunks.txt`;
      try {
        await concatVideo(state.specs.map((s) => s.chunkOut), { fps: job.fps, list, out: part });
        fs.renameSync(part, item.out);
      } finally {
        fs.rmSync(part, { force: true });
        fs.rmSync(list, { force: true });
        for (const s of state.specs) {
          fs.rmSync(s.chunkOut, { force: true });
          fs.rmSync(`${s.chunkOut}.part`, { force: true });
        }
      }
      onDone?.(item);
    };
    try {
      const worker = async () => {
        while (queue.length && !abort.error) {
          const item = queue.shift();
          const state = shotStates.get(item.out);
          state.pending.delete(item.chunkIndex);
          state.inflight.add(item.chunkIndex);
          const useWc = wc.active && !wc.disabled && !item.retried;
          let ok = false;
          try {
            if (useWc) await renderShotWebCodecs(browser, job, hostFile, item, abort, frameProfile);
            else await renderShot(browser, job, hostFile, item, abort, frameProfile);
            ok = true;
          } catch (e) {
            // 先摘除在途标记：finally 虽也会删，但回退扫描发生在 finally 之前，
            // 必须让失败的 chunkIndex 立即可被重排（否则镜头永久缺块）
            state.inflight.delete(item.chunkIndex);
            // lenient 中途回退：禁用本次渲染的 WebCodecs，该镜头所有未完成且不在途的
            // chunk 回队走 JPEG 重试；在途 WC chunk 跑完仍登记（openh264/x264 同为 avc1，
            // concat -c copy 混流合法，即现状镜头级回退的同一机制）。
            // JPEG 也失败则是内容错误（两路径一致），按原 abort 抛出——用户只看 JPEG 稳定报错
            if (useWc && !wcMode.strict) {
              wc.disabled = true;
              const retry = [];
              for (const spec of state.specs) {
                const idx = spec.chunkIndex;
                if (!state.done.has(idx) && !state.inflight.has(idx) && !state.pending.has(idx)) {
                  state.pending.add(idx);
                  retry.push(workItem(state, spec, true));
                }
              }
              queue.unshift(...retry);
              job.log(`  ${state.item.shot.id} WebCodecs 编码失败（${e.message}），本次渲染改用 JPEG 重试`);
            } else {
              abort.error ??= e;
            }
          } finally {
            state.inflight.delete(item.chunkIndex);
          }
          if (ok) {
            state.done.add(item.chunkIndex);
            if (state.done.size === state.specs.length && !state.assembling) {
              // done.add 与 inflight.delete 之间无 await，单线程下与回退扫描不会交错
              state.assembling = true;
              try {
                await assembleShot(state);
              } catch (e) {
                abort.error ??= e;
              }
            }
          }
        }
      };
      await Promise.all(Array.from({ length: workers }, worker));
      if (abort.error) {
        // 清理未完成镜头的 chunk 中间产物（已组装镜头的 chunk 在 assembleShot 中已删）
        for (const state of shotStates.values()) {
          if (state.specs.length > 1 && state.done.size < state.specs.length) {
            for (const s of state.specs) {
              fs.rmSync(s.chunkOut, { force: true });
              fs.rmSync(`${s.chunkOut}.part`, { force: true });
            }
          }
        }
        throw abort.error;
      }
    } finally {
      if (frameProfile) writeFrameProfile(profilePath, frameProfile);
    }
  } finally {
    phaseStart('rs.browserClose');
    phaseEnd('rs.browserClose');
    await browser.close();
  }
}

/** 渲染一个镜头（或其 chunk）到 chunkOut。先写 .part，成功才改名；失败时杀掉编码器、关页面、删半成品。
 *  chunk 语义（issue #205）：startFrame/frameCount 为镜头内局部帧区间，渲染参数用区间内
 *  绝对帧号 i=startFrame+j，与不分割渲染逐帧一致；chunkOut 缺省=out（不分割时零回归）。 */
async function renderShot(browser, job, hostFile, { shot, out, chunkOut = out, startFrame = 0, frameCount = shot.frames, chunkIndex = 0, chunkCount = 1 }, abort, frameProfile = null) {
  const part = chunkOut + '.part';
  let page = null;
  let enc = null;
  try {
    let errors;
    ({ page, errors } = await openShotPage(browser, job, hostFile, shot));
    const n = frameCount;
    enc = openImagePipe([
      '-f', 'image2pipe', '-framerate', String(job.fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', job.proxy ? 'veryfast' : 'fast',
      '-crf', job.proxy ? '23' : '16', '-pix_fmt', 'yuv420p',
      ...(job.proxy || job.daily ? ['-threads', '2'] : []),
      '-r', String(job.fps), '-movflags', '+faststart', '-f', 'mp4', part,
    ]);
    const t0 = Date.now();
    const totals = emptyFrameTotals();
    const frameBytes = [];
    let nextLog = 0.25;
    // 码率标定的测量仪器（issue #198）：设置时逐帧旁路捕获无损 PNG 真值，视频管线照常
    const captureRoot = process.env.WKA_CAPTURE_PNG_DIR;
    const captureDir = captureRoot ? path.join(captureRoot, shot.id) : null;
    if (captureDir) fs.mkdirSync(captureDir, { recursive: true });
    for (let j = 0; j < n; j++) {
      const i = startFrame + j;
      if (abort.error) throw new Error(`镜头 ${shot.id} 已中止（另一个镜头失败）`);
      const rendered = await renderFrame(page, shot, i / job.fps, i, 'image/jpeg', job.proxy ? 0.85 : 0.95, Boolean(frameProfile));
      if (errors.length) throw new Error(`镜头 ${shot.id} 第 ${i} 帧出错：${errors.join(' | ')}`);
      if (captureDir) {
        const pngB64 = await page.evaluate(() => wk._grab('image/png'));
        fs.writeFileSync(path.join(captureDir, `${String(i).padStart(5, '0')}.png`), Buffer.from(pngB64, 'base64'));
      }
      const buf = frameProfile ? rendered.buffer : rendered;
      const writeStart = frameProfile ? performance.now() : 0;
      await enc.write(buf);
      if (frameProfile) {
        for (const [key, value] of Object.entries(rendered.metrics)) totals[key] += value;
        totals.ffmpegWriteMs += performance.now() - writeStart;
        frameBytes.push(buf.length);
      }
      if ((i + 1) / shot.frames >= nextLog) {
        job.log(`  ${shot.id} ${Math.round(((i + 1) / shot.frames) * 100)}%  (${j + 1}/${n} 帧, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        nextLog += 0.25;
      }
    }
    const endStart = frameProfile ? performance.now() : 0;
    await enc.end();
    if (frameProfile) {
      totals.ffmpegEndMs += performance.now() - endStart;
      frameProfile.shots.push({
        shotId: shot.id,
        frames: n,
        wallMs: Date.now() - t0,
        frameBytes,
        totals,
        ...(chunkCount > 1 ? { chunkIndex, chunkCount, startFrame } : {}),
      });
    }
    enc = null;
    fs.renameSync(part, chunkOut);
  } catch (e) {
    await enc?.abort();
    fs.rmSync(part, { force: true });
    throw e;
  } finally {
    await page?.close().catch(() => {});
  }
}

/** WebCodecs 原型路径（WKA_WEBCODECS=1 严格模式）：浏览器内 H.264 直编，裸 annexb 流 copy mux。骨架与 renderShot 一致。 */
async function renderShotWebCodecs(browser, job, hostFile, { shot, out, chunkOut = out, startFrame = 0, frameCount = shot.frames, chunkIndex = 0, chunkCount = 1 }, abort, frameProfile = null) {
  const part = chunkOut + '.part';
  let page = null;
  let enc = null;
  try {
    let errors;
    ({ page, errors } = await openShotPage(browser, job, hostFile, shot));
    const n = frameCount;
    const bitrate = parseBitrateOverride() ?? defaultBitrate(job.W, job.H, job.fps);
    const init = await page.evaluate(wcInitPage, { codecs: codecCandidates(), width: job.W, height: job.H, fps: job.fps, bitrate });
    job.log(`  ${shot.id} WebCodecs ${init.codec} @ ${(init.bitrate / 1e6).toFixed(2)}Mbps`);
    // 裸 annexb 流没有容器时间戳，demuxer 按 -framerate 生成时会量化到自身 timebase，
    // 1/fps 除不尽微秒（15/30fps 等）会累积漂移；帧序严格，按帧序号整体重建精确时间戳（同 concatVideo 思路）
    enc = openImagePipe([
      '-f', 'h264', '-framerate', String(job.fps), '-i', '-',
      '-c', 'copy', '-bsf:v', `setts=pts=N/(TB*${job.fps}):dts=N/(TB*${job.fps}):duration=1/(TB*${job.fps})`,
      '-movflags', '+faststart', '-f', 'mp4', part,
    ]);
    const validator = createChunkValidator(n);
    const keyint = keyframeInterval(job.fps);
    const frameDuration = Math.round(1e6 / job.fps);
    // pristine 捕获与 JPEG 路径同构：画布帧与编码器无关（渲染确定性已证），仪器跨路径一致
    const captureRoot = process.env.WKA_CAPTURE_PNG_DIR;
    const captureDir = captureRoot ? path.join(captureRoot, shot.id) : null;
    if (captureDir) fs.mkdirSync(captureDir, { recursive: true });
    const t0 = Date.now();
    const profileKeys = ['evaluateMs', 'renderMs', 'videoFrameMs', 'encodeSubmitMs', 'encodeWaitMs', 'drainMs', 'transportMs', 'ffmpegWriteMs', 'ffmpegEndMs', 'flushMs'];
    const totals = Object.fromEntries(profileKeys.map((key) => [key, 0]));
    const frameBytes = [];
    let nextLog = 0.25;
    const writeChunks = async (chunks) => {
      let bytes = 0;
      for (const chunk of chunks) {
        await enc.write(Buffer.from(chunk.data));
        bytes += chunk.data.byteLength;
      }
      return bytes;
    };
    // 测试钩子（仅集成测试使用）：第 N 帧起注入失败，验证 lenient 中途回退
    const testFailAfter = process.env.WKA_WEBCODECS_TEST_FAIL_AFTER === undefined ? null : Number(process.env.WKA_WEBCODECS_TEST_FAIL_AFTER);
    for (let j = 0; j < n; j++) {
      const i = startFrame + j;
      if (abort.error) throw new Error(`镜头 ${shot.id} 已中止（另一个镜头失败）`);
      // 测试钩子按 chunk 局部帧序号判定（chunk 是独立编码流，等价于原镜头内序号）
      if (testFailAfter !== null && j >= testFailAfter) throw new Error(`WebCodecs 编码器第 ${j} 帧注入失败（测试钩子）`);
      const evalStart = performance.now();
      const res = await page.evaluate(wcFramePage, {
        id: shot.id,
        meta: { duration: shot.duration, start: shot.start, renderStart: shot.renderStart, wordFrames: shot.wordFrames },
        t: i / job.fps,
        frame: i,
        // chunk 首帧强制 IDR（concat -c copy 要求每段以关键帧起）；其余对齐原 keyint 节奏
        keyFrame: j === 0 || i % keyint === 0,
        // 编码器时间戳用 chunk 局部序号（裸流经 setts 按 demuxer 序号重建，编码器只需单调即可）
        timestamp: Math.round((j * 1e6) / job.fps),
        duration: frameDuration,
        maxQueue: 4,
      });
      const evaluateMs = performance.now() - evalStart;
      if (errors.length) throw new Error(`镜头 ${shot.id} 第 ${i} 帧出错：${errors.join(' | ')}`);
      if (captureDir) {
        const pngB64 = await page.evaluate(() => wk._grab('image/png'));
        fs.writeFileSync(path.join(captureDir, `${String(i).padStart(5, '0')}.png`), Buffer.from(pngB64, 'base64'));
      }
      validator.accept(res.chunks);
      const writeStart = performance.now();
      const bytes = await writeChunks(res.chunks);
      if (frameProfile) {
        totals.evaluateMs += evaluateMs;
        for (const key of ['renderMs', 'videoFrameMs', 'encodeSubmitMs', 'encodeWaitMs', 'drainMs']) totals[key] += res[key];
        totals.transportMs += Math.max(0, evaluateMs - res.renderMs - res.videoFrameMs - res.encodeSubmitMs - res.encodeWaitMs - res.drainMs);
        totals.ffmpegWriteMs += performance.now() - writeStart;
        frameBytes.push(bytes);
      }
      if ((i + 1) / shot.frames >= nextLog) {
        job.log(`  ${shot.id} ${Math.round(((i + 1) / shot.frames) * 100)}%  (${j + 1}/${n} 帧, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        nextLog += 0.25;
      }
    }
    const fin = await page.evaluate(wcFinishPage);
    if (errors.length) throw new Error(`镜头 ${shot.id} 收尾出错：${errors.join(' | ')}`);
    validator.accept(fin.chunks);
    // 尾部批次没有帧序号：按 spec 归属到最后一帧
    const tailBytes = await writeChunks(fin.chunks);
    validator.finish();
    const endStart = performance.now();
    await enc.end();
    if (frameProfile) {
      totals.flushMs += fin.flushMs;
      totals.ffmpegEndMs += performance.now() - endStart;
      if (frameBytes.length) frameBytes[frameBytes.length - 1] += tailBytes;
      frameProfile.shots.push({
        shotId: shot.id,
        frames: n,
        wallMs: Date.now() - t0,
        codec: init.codec,
        bitrate: init.bitrate,
        frameBytes,
        totals,
        ...(chunkCount > 1 ? { chunkIndex, chunkCount, startFrame } : {}),
      });
    }
    enc = null;
    fs.renameSync(part, chunkOut);
  } catch (e) {
    await enc?.abort();
    fs.rmSync(part, { force: true });
    throw e;
  } finally {
    await page?.close().catch(() => {});
  }
}

export async function renderStills(job, points, outDir) {
  const { chromium } = requireDep('playwright');
  phaseStart('rs.buildHost');
  const hostFile = buildHost(job);
  phaseEnd('rs.buildHost');
  const browser = await chromium.launch({ args: LAUNCH_ARGS });
  const files = [];
  try {
    const byShot = new Map();
    for (const p of points) {
      if (!byShot.has(p.shot)) byShot.set(p.shot, []);
      byShot.get(p.shot).push(p);
    }
    for (const [id, pts] of byShot) {
      const shot = job.shots.find((s) => s.id === id);
      if (!shot) throw new Error(`没有镜头 ${id}`);
      const { page, errors } = await openShotPage(browser, job, hostFile, shot);
      try {
        for (const p of pts) {
          const t = Math.min(p.t, (shot.frames - 1) / job.fps);
          const buf = await renderFrame(page, shot, t, Math.round(t * job.fps), 'image/png');
          if (errors.length) throw new Error(`镜头 ${id} @${t}s 出错：${errors.join(' | ')}`);
          const f = path.join(outDir, `${id}-${t.toFixed(2)}s.png`);
          fs.writeFileSync(f, buf);
          files.push(f);
        }
      } finally {
        await page.close().catch(() => {});
      }
    }
  } finally {
    await browser.close();
  }
  return files;
}
