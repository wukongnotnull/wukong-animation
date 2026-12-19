// 一次渲染任务：读 film.json → 解析风格 → 按镜头调度渲染（带缓存）→ 拼接 → 混音 → 导出。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileDigest, treeEvidence } from './evidence.mjs';
import { digest } from './evidence.mjs';
import { runStage, rememberArtifacts } from './operations.mjs';
import { requireDep, resolveDep, kitLibs } from './deps.mjs';
import { headlessShellFrom } from '../pipelines/remotion/entry.mjs';
import { loadModule } from './registry.mjs';
import { ShotCache, hashParts, fontCssParts } from './cache.mjs';
import { prepareFonts, collectText } from './fonts.mjs';
import { ENGINE_VERSION, ENGINE_ROOT, ensureDir } from './paths.mjs';
import { run, drawLabel, concatVideo } from './ffmpeg.mjs';
import { pickCues } from './cues.mjs';
import { labelPngs } from './labels.mjs';
import { prepareWordShots, writeWordReview } from './word-sync.mjs';
import { phaseStart, phaseEnd } from './phase-timing.mjs';
import { buildFrameTimeline, TIMING_VERSION, assertVideo, recordTiming, timingFailure, requireTiming, checkOutputTiming, checkAnimaticTiming } from './timing.mjs';
import { captureFinalGeneration, recordFinalArtifact } from './final-delivery.mjs';
import { assertActiveProduction } from './state.mjs';

import { recordRenderSpeed } from './estimate.mjs';
import { outputSize, proxySampling, renderWorkers } from './render-profile.mjs';
import { contactSheetLayout } from './contact-sheet.mjs';
import { reviewFile, finalFile } from './layout.mjs';
export { outputSize } from './render-profile.mjs';

import { loadFilm } from './film-context.mjs';
export { loadFilm } from './film-context.mjs';

/** 构建传给管线的任务描述。 */
function createRenderJob(ctx, { proxy = false, nativeFps = false, workDir, shotIds = null, log }) {
  const [W0, H0] = ctx.film.size;
  const { W, H } = outputSize(ctx.film, proxy);
  const fps = nativeFps ? ctx.film.fps : outputSize(ctx.film, proxy).fps;
  const everyNthFrame = nativeFps ? 1 : proxySampling(ctx.film, proxy, ctx.pipeline.name);
  const timeline = buildFrameTimeline(ctx.shots, fps);
  const native = buildFrameTimeline(ctx.shots, ctx.film.fps);
  const shots = ctx.shots.map((s, i) => ({ ...s, frames: timeline.shots[i].frames, nativeFrames: native.shots[i].frames, startFrame: timeline.shots[i].startFrame }))
    .filter(shot => !shotIds || shotIds.has(shot.id));
  const defaultWorkDir = path.join(ctx.variant.cacheDir, 'work');
  workDir = ensureDir(workDir ?? defaultWorkDir);
  const text = collectText([...ctx.shots.map((s) => s.path), ...ctx.styleScripts, ...ctx.filmScripts]);
  const fonts = prepareFonts(ctx.style.fonts || [], { text, workDir, log });
  return prepareWordShots({
    ...ctx,
    shots, timeline,
    W,
    H,
    designW: W0,
    designH: H0,
    fps,
    everyNthFrame,
    proxy,
    seed: ctx.film.seed,
    fonts,
    libs: kitLibs(ctx.kits),
    workDir,
    browserBaseDir: workDir !== defaultWorkDir ? defaultWorkDir : null,
    runtimeDir: path.join(ENGINE_ROOT, 'runtime'),
    log,
  });
}

/** 目录下所有文件（递归、排好序）；目录不存在时为空。 */
function filesUnder(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true }).sort()
    .map((f) => path.join(dir, f))
    .filter((f) => fs.statSync(f).isFile());
}

function shotHash(job, shot) {
  // 公共输入每次任务只读/哈希一次，避免107镜重复读取同一批素材与完整字体。
  job.sharedHash ??= hashParts([
    ENGINE_VERSION,
    `${job.pipeline.name}@${job.pipeline.version}`,
    job.kits.map((k) => `${k.name}@${k.version}`).join(','),
    ...(job.libs.length ? [job.libs.map((l) => `${l.name}@${l.version}`).join(',')] : []),
    ...fs.readdirSync(job.runtimeDir).map((f) => ({ file: path.join(job.runtimeDir, f) })),
    // 管线自己的代码（如 remotion 打进页面的 WkaShot）和风格的静态素材也决定画面
    ...filesUnder(job.pipeline.dir).filter((f) => !f.endsWith('.md')).map((f) => ({ file: f })),
    ...filesUnder(path.join(job.style.dir, 'assets')).map((f) => ({ file: f })),
    ...job.kits.map((k) => ({ file: k.entryPath })),
    ...job.styleScripts.map((f) => ({ file: f })),
    ...job.filmScripts.map((f) => ({ file: f })),
    ...fontCssParts(job.fonts.cacheCss), job.fonts.stacks,
  ]);
  return hashParts([
    job.sharedHash,
    { file: shot.path },
    { W: job.W, H: job.H, designW: job.designW, designH: job.designH, fps: job.fps, everyNthFrame: job.everyNthFrame, seed: job.seed, duration: shot.duration, start: shot.start, id: shot.id, timingVersion: TIMING_VERSION, frames: shot.frames, nativeFrames: shot.nativeFrames, startFrame: shot.startFrame },
    // 只算本镜（及公共脚本）用到的 cue：改一句人声不会让无关镜头重渲
    pickCues(job.film.cues, [shot.path, ...job.styleScripts, ...job.filmScripts]),
    pickCues(job.wordEvidence, [shot.path, ...job.styleScripts, ...job.filmScripts]),
    pickCues(shot.wordFrames, [shot.path, ...job.styleScripts, ...job.filmScripts]),
  ]);
}

/** 各镜头当前的缓存哈希 { 镜头 id: 哈希 }（全分辨率），签批时记进进度，用来判断镜头后来有没有动过。 */
export function shotHashes(filmDir, { aspect = null, log = () => {} } = {}) {
  const ctx = loadFilm(filmDir, { aspect });
  const job = createRenderJob(ctx, { log });
  return Object.fromEntries(job.shots.map((s) => [s.id, shotHash(job, s)]));
}

/** 实际验证环境；缺少可核验的渲染器时不复用跨调用的画面证明。 */
export function mainCheckConditions(filmDir) {
  const ctx=loadFilm(filmDir),job=createRenderJob(ctx,{log:()=>{}});
  try {
    const exe=requireDep('playwright').chromium.executablePath();
    const shell=headlessShellFrom(exe,fs);
    const browser=[...new Set([exe,shell].filter(Boolean))].map(file=>({file,sha256:fileDigest(file)}));
    const packages=['playwright',...(ctx.pipeline.name==='remotion'?['remotion','@remotion/renderer','@remotion/bundler','react']:[])].map(name=>({name,sha256:fileDigest(path.join(resolveDep(name),'package.json'))}));
    const commands=['ffmpeg','ffprobe'].map(name=>{
      const r=spawnSync(name,['-version'],{encoding:'utf8'});
      if(r.status!==0) throw new Error(name+'不可用');
      return r.stdout;
    });
    const fontDirs=process.platform==='darwin'?['/System/Library/Fonts','/Library/Fonts',path.join(os.homedir(),'Library/Fonts')]:['/usr/share/fonts','/usr/local/share/fonts',path.join(os.homedir(),'.fonts'),path.join(os.homedir(),'.local/share/fonts')];
    return {platform:[process.platform,process.arch,os.release(),process.version],browser,packages,commands,
      fonts:fontCssParts(job.fonts.css).map(p=>p?.file?{name:path.basename(p.file),sha256:fileDigest(p.file)}:p),fontState:job.fonts.report,
      systemFonts:fontDirs.map(dir=>[dir,treeEvidence(dir)]),
      engine:treeEvidence(ENGINE_ROOT,(rel,ent)=>ent.isDirectory()&&['node_modules','.cache'].includes(ent.name)),
      size:ctx.film.size, fps:ctx.film.fps, timeline:job.timeline};
  } catch { return null; }
}

async function pipelineModule(job) {
  const mod = await loadModule(job.pipeline);
  const chk = await mod.check();
  if (!chk.ok) throw new Error(`管线 ${job.pipeline.name} 不可用：${chk.missing.join('、')}。${chk.hint || ''}`);
  return mod;
}

/** 渲染所有（或指定）镜头并拼接成一条无声视频，返回其路径。 */
export async function render(filmDir, { proxy = false, only = null, selected = null, daily = false, force = false, aspect = null, segmentsOnly = false, log = console.log } = {}) {
  phaseStart('render.loadFilm1');
  let ctx = loadFilm(filmDir, { aspect });
  phaseEnd('render.loadFilm1');
  for (const id of selected || only || []) if (!ctx.shots.some(s => s.id === id)) throw new Error(`没有镜头 ${id}`);
  renderWorkers({ proxy, daily }); // 在准备声音、字体或浏览器之前校验
  phaseStart('render.soundtrack');
  const soundtrack = await (await import('../audio/soundtrack.mjs')).mixSoundtrack(filmDir, { log });
  phaseEnd('render.soundtrack');
  phaseStart('render.loadFilm2');
  ctx = loadFilm(filmDir, { aspect });
  phaseEnd('render.loadFilm2');
  phaseStart('render.createJob');
  const job = createRenderJob(ctx, { proxy, log });
  phaseEnd('render.createJob');
  job.daily = daily;
  log(`[${ctx.variant.aspect} ${proxy?'小样':'高清'} · segments] 开始`);
  log(`《${ctx.film.title}》${ctx.variant.isMain ? '' : `${ctx.variant.aspect} 副版 · `}风格 ${ctx.style.id} · 管线 ${job.pipeline.name} · ${job.W}×${job.H} @${job.fps}fps${proxy ? ' (预览)' : ''}`);
  for (const r of job.fonts.report) log(`  字体 ${r}`);

  const cache = new ShotCache(ctx.filmDir, ctx.variant.cacheDir, { log });
  // WebCodecs 与 JPEG 产物分缓存域（issue #200）：域由 resolveWebCodecsMode 的解析结果决定，
  // 与运行时探针/回退无关——keyOf 在浏览器探针之前就要用；两路径产物都是合法 mp4，
  // 域分离只为质量/字节一致性（spec 论证）。码率覆盖值继续进域。
  const { resolveWebCodecsMode } = await import('../pipelines/browser/webcodecs.mjs');
  const wcCacheDomain = resolveWebCodecsMode(process.env, { proxy, pipelineName: job.pipeline.name }).cacheDomain;
  const keyOf = (s) => `${s.id}${proxy ? '-proxy' : ''}${wcCacheDomain}`;
  const todo = [];
  const segments = [];
  const hashes = {};
  const selectedShots = job.shots.filter(s => !selected || selected.includes(s.id));
  for (const shot of selectedShots) {
    const hash = shotHash(job, shot);
    hashes[shot.id] = hash;
    // --only 指定的镜头强制重渲；其余镜头一律走缓存（代码变了的镜头哈希会变，自然会重渲）
    const forced = force || (only && only.includes(shot.id));
    const hit = !forced && cache.lookup(keyOf(shot), hash);
    if (hit) {
      try { assertVideo(hit, { fps: job.fps, frames: shot.frames }, { cacheDir: ctx.variant.cacheDir, fresh: !daily }); }
      catch (e) {
        cache.invalidate(keyOf(shot));
        timingFailure(ctx, new Error(`${shot.id}：${e.message}；请重渲此镜头`), { proxy, log });
        throw e;
      }
      segments.push(hit);
      log(`  ${shot.id} 缓存命中`);
    } else {
      const out = cache.segmentPath(keyOf(shot), hash);
      todo.push({ shot, hash, out });
      segments.push(out);
    }
  }

  if (todo.length) {
    const mod = await pipelineModule(job);
    phaseStart('render.renderShots');
    const t0 = Date.now();
    try {
      await mod.renderShots(job, todo, { onDone: ({ shot, hash, out }) => {
        assertVideo(out, { fps: job.fps, frames: shot.frames }, { cacheDir: ctx.variant.cacheDir, fresh: true });
        cache.store(keyOf(shot), hash, out);
      } });
    } catch (e) {
      timingFailure(ctx, e, { proxy, log });
      throw e;
    }
    phaseEnd('render.renderShots');
    const elapsed = Date.now() - t0;
    recordRenderSpeed(ctx.filmDir, { proxy, pipeline: job.pipeline.name, width: job.W, height: job.H, frames: todo.reduce((sum, item) => sum + item.shot.frames, 0), ms: elapsed });
    log(`  渲染 ${todo.length} 个镜头用时 ${(elapsed / 1000).toFixed(1)}s`);
  }

  const list = path.join(job.workDir, proxy ? 'concat-proxy.txt' : 'concat.txt');
  const video = path.join(ctx.variant.cacheDir, proxy ? 'video-proxy.mp4' : 'video.mp4');
  const shotSegments = selectedShots.map((s, i) => ({ id: s.id, start: s.startFrame / job.fps, duration: s.frames / job.fps, file: segments[i] }));
  rememberArtifacts(ctx.filmDir,{stage:daily?'preview-segments':'segments',aspect:ctx.variant.aspect,proxy,signature:digest(hashes),value:shotSegments,outputs:segments});
  if(segmentsOnly) return {video:null,job,segments:shotSegments,soundtrack};
  try {
    phaseStart('render.concat');
    await runStage(ctx.filmDir,{stage:'concat',aspect:ctx.variant.aspect,proxy,force,signature:digest({fps:job.fps,segments:segments.map(file=>fileDigest(file))}),log,
      run:async()=>{await concatVideo(segments,{fps:job.fps,list,out:video});return {value:video,outputs:[video]};},
      validate:file=>{try{assertVideo(file,{fps:job.fps,frames:job.timeline.totalFrames},{cacheDir:ctx.variant.cacheDir,fresh:true});return true;}catch{return false;}}});
  } catch (e) {
    timingFailure(ctx, e, { proxy, log });
    throw e;
  }
  phaseEnd('render.concat');
  phaseStart('render.recordTiming');
  recordTiming(ctx, video, segments, { proxy, log });
  phaseEnd('render.recordTiming');
  phaseStart('render.wordReview');
  await writeWordReview(job, { video });
  phaseEnd('render.wordReview');
  log(`  已拼接 → ${path.relative(ctx.filmDir, video)}`);
  return { video, job, segments: shotSegments, soundtrack };
}

/** 日常局部审阅：不拼接整片，不生成整片验收证据。 */
export async function preview(filmDir, { only = null, proxy = true, aspect = null, force = false, log = console.log } = {}) {
  const { job, segments } = await render(filmDir, { proxy, selected: only, daily: true, segmentsOnly: true, aspect, force, log });
  const mix = path.join(job.filmDir, '.cache', 'mix.wav');
  const audio = fs.existsSync(mix) ? fileDigest(mix) : null;
  if (!audio) log('  ! 没有现成声轨，局部小样为无声；需要声音请先运行 wka soundtrack');
  const directory = reviewFile(job.filmDir, job.variant.review(proxy ? '局部小样' : '局部原画质'));
  ensureDir(directory);
  const outputs = [];
  for (const segment of segments) {
    const out = path.join(directory, segment.id + '.mp4');
    const frames = job.shots.find(s => s.id === segment.id).frames;
    await runStage(job.filmDir, { stage: 'preview:' + segment.id, aspect: job.variant.aspect, proxy, force,
      signature: digest({ video: fileDigest(segment.file), audio, start: segment.start, duration: segment.duration }), log,
      run: async () => {
        const part = out.replace(/\.mp4$/, '.part.mp4');
        try {
          await run(audio ? ['-i', segment.file, '-ss', String(segment.start), '-i', mix,
            '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-af', 'apad', '-t', String(segment.duration), '-threads', '2', part]
            : ['-i', segment.file, '-c', 'copy', part]);
          assertVideo(part, { fps: job.fps, frames }, { cacheDir: job.variant.cacheDir, fresh: true });
          fs.renameSync(part, out);
        } finally { fs.rmSync(part, { force: true }); }
        return { value: out, outputs: [out] };
      },
      validate: file => { try { assertVideo(file, { fps: job.fps, frames }, { cacheDir: job.variant.cacheDir }); return true; } catch { return false; } },
    });
    outputs.push(out);
    log(`局部预览 ${segment.id}：${out}`);
  }
  log('  局部预览完成；整片拼接、字幕和音画检查请在完整预览/验收时运行');
  return outputs;
}

/** 审阅副本写进片目录的 review/（不隐藏、体积小，聊天和访达里都能直接播放），返回绝对路径。 */
export async function writeReview(filmDir, file, args) {
  assertActiveProduction(filmDir);
  const out = reviewFile(filmDir, file, { ensure: true });
  await run([...args, out]);
  return out;
}

/**
 * 渲染静帧。
 * at:    [{shot:'s02', t:1.5}]；省略则每镜取 frames 张（均匀分布）
 * contactSheet: 把所有静帧拼成一张接触表，方便一次看完
 * wordReview: 指定 at 时默认不做词级检查（只渲请求的帧）；为 true 时只检查 at 涉及的镜头。未指定 at 时检查整片（增量复用）。
 * isolated: 主版点位自查，所有渲染文件写到本批的临时目录。
 */
export async function stills(filmDir, { at = null, frames = 1, contactSheet = true, proxy = false, aspect = null, wordReview = false, isolated = false, log = console.log } = {}) {
  if (isolated && (!at?.length || wordReview)) throw new Error('--isolated 需要 --at 指定帧，不能与 --word-review 同用');
  const ctx = loadFilm(filmDir, { aspect, requireShots: !isolated });
  const options = { at, frames, contactSheet, proxy, wordReview, log };
  if (!isolated) return renderStillSet(ctx, options);
  if (!ctx.variant.isMain) throw new Error('--isolated 仅支持主版；副版请走正常静帧和主版核验流程');

  const shotIds = new Set();
  for (const point of at) {
    const shot = ctx.shots.find(s => s.id === point.shot);
    if (!shot) throw new Error(`没有镜头 ${point.shot}`);
    if (!fs.existsSync(shot.path)) throw new Error(`镜头 ${shot.id} 的文件不存在: ${shot.file}`);
    if (!Number.isFinite(point.t) || point.t < 0) throw new Error(`镜头 ${shot.id} 的 --at 时间必须是非负秒数`);
    shotIds.add(shot.id);
  }

  const outDir = fs.mkdtempSync(path.resolve(os.tmpdir(), 'wka-still-'));
  const workDir = path.join(outDir, '.work');
  try {
    return await renderStillSet(ctx, { ...options, shotIds, workDir, outDir, isolated: true });
  } catch (error) {
    fs.rmSync(outDir, { recursive: true, force: true });
    throw error;
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

async function renderStillSet(ctx, { at, frames, contactSheet, proxy, wordReview, log, workDir, shotIds, outDir = ctx.variant.stillsDir, isolated = false }) {
  // 静帧只取一张，保留Remotion原生时间定位精度，不必跟随视频小样降帧。
  const job = createRenderJob(ctx, { proxy, nativeFps: ctx.pipeline.name === 'remotion', workDir, shotIds, log });
  const mod = await pipelineModule(job);
  const renderPoints = (points, directory) => {
    if (ctx.pipeline.name !== 'remotion') return mod.renderStills(job, points, directory);
    const byId = new Map(job.shots.map(shot => [shot.id, shot]));
    const shots = [...new Set(points.map(point => point.shot))].map(id => {
      const shot = byId.get(id);
      if (!shot) throw new Error(`没有镜头 ${id}`);
      return shot;
    });
    return shots.length ? mod.renderStills({ ...job, shots }, points, directory) : [];
  };
  let points = at;
  if (!points) {
    points = [];
    for (const s of ctx.shots) {
      for (let i = 0; i < frames; i++) {
        const t = frames === 1 ? s.duration * 0.6 : (s.duration * (i + 0.5)) / frames;
        points.push({ shot: s.id, t: +t.toFixed(3) });
      }
    }
  }
  ensureDir(outDir);
  const files = await renderPoints(points, outDir);
  if (!at || wordReview) {
    await writeWordReview(job, { renderStills: renderPoints, shotKey: shotHash, shots: at ? [...new Set(points.map((point) => point.shot))] : null });
  } else log('  已跳过词级检查（只渲了 --at 指定的帧）；需要时加 --word-review，或不带 --at 跑整片静帧');
  if (!isolated) log(`  静帧 ${files.length} 张 → ${path.relative(ctx.filmDir, outDir)}/`);
  let contactSheetFile = null;
  if (contactSheet && files.length) {
    const { cols, rows, tw, th } = contactSheetLayout(files.length, job.W, job.H, frames);
    contactSheetFile = path.join(outDir, 'sheet.jpg');
    // 标注取自静帧文件名（s02-2.70s.png）：管线按镜头分组渲染，文件顺序和 --at 的顺序可能不同，时间也可能被夹到镜头末尾
    const tags = files.map((f) => path.basename(f, '.png').replace('-', ' '));
    const labels = await labelPngs(tags, { size: 20, workDir: job.workDir, log, what: '接触表' });
    const inputs = [...files, ...(labels || [])].flatMap((f) => ['-i', f]);
    const scaled = files
      .map((_, i) => (labels
        ? `[${i}:v]scale=${tw}:${th}[s${i}];[s${i}][${files.length + i}:v]overlay=10:10[v${i}]`
        : `[${i}:v]scale=${tw}:${th}${drawLabel(tags[i])}[v${i}]`))
      .join(';');
    const layout = files.map((_, i) => `${(i % cols) * tw}_${Math.floor(i / cols) * th}`).join('|');
    // 只有一张时不拼图，缩放加标注就是接触表
    const filter = files.length === 1
      ? `${scaled};[v0]null`
      : `${scaled};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=gray`;
    // 每个滤镜分支各开线程，上百张时会耗尽系统线程（swscaler 报 Resource temporarily unavailable）：滤镜图单线程
    await run([...inputs, '-filter_complex_threads', '1', '-filter_complex', filter, '-frames:v', '1', '-q:v', '3', contactSheetFile]);
    if (!isolated) log(`  接触表 → ${path.relative(ctx.filmDir, contactSheetFile)} (${cols}×${rows})`);
  }
  if (isolated) log(`  静帧 ${files.length} 张 → ${outDir}/`);
  return { files, contactSheet: contactSheetFile };
}

const ANIMATIC_FPS = 12;
const ANIMATIC_BATCH = 16;

/**
 * 动态分镜：每镜一张代表帧，按镜头时长停留，叠加 wka soundtrack 混好的声轨。
 * 交给用户审的两样都放进 review/小样/：动态分镜和接触表（静帧与它的接触表放在 review/静帧/）。
 */
export async function animatic(filmDir, { proxy = false, aspect = null, log = console.log } = {}) {
  const ctx = loadFilm(filmDir, { aspect });
  const timeline = buildFrameTimeline(ctx.shots, ANIMATIC_FPS);
  const { files, contactSheet: sheet } = await stills(filmDir, { frames: 1, proxy, aspect, log });
  const contactSheet = sheet ? reviewFile(ctx.filmDir, ctx.variant.review('接触表.jpg'), { ensure: true }) : null;
  if (sheet) fs.copyFileSync(sheet, contactSheet);
  const audio = path.join(ctx.filmDir, '.cache', 'mix.wav');
  const hasAudio = fs.existsSync(audio);
  if (!hasAudio) log('  ! 没有 .cache/mix.wav，动态分镜不带声轨（先运行 wka soundtrack）');
  const workDir = ensureDir(path.join(ctx.variant.cacheDir, 'work'));
  const labels = await labelPngs(ctx.shots.map((s) => s.id), { size: 28, workDir, log, what: '动态分镜' });
  // 上百镜塞进一个滤镜图会极慢甚至耗尽线程：分批出片段，再按时间轴拼接
  const segments = [];
  for (let first = 0; first < files.length; first += ANIMATIC_BATCH) {
    const indexes = files.map((_, i) => i).slice(first, first + ANIMATIC_BATCH);
    const inputs = [
      ...indexes.flatMap((i) => ['-loop', '1', '-framerate', String(ANIMATIC_FPS), '-t', String((timeline.shots[i].frames + 1) / ANIMATIC_FPS), '-i', files[i]]),
      ...(labels ? indexes.flatMap((i) => ['-i', labels[i]]) : []),
    ];
    const frame = (i, slot) => (labels
      ? `[${slot}:v]trim=end_frame=${timeline.shots[i].frames},setpts=PTS-STARTPTS,format=yuv420p[f${slot}];[f${slot}][${indexes.length + slot}:v]overlay=20:20,format=yuv420p[v${slot}]`
      : `[${slot}:v]trim=end_frame=${timeline.shots[i].frames},setpts=PTS-STARTPTS,format=yuv420p${drawLabel(ctx.shots[i].id, { x: 20, y: 20, size: 28 })}[v${slot}]`);
    const filter = indexes.map((i, slot) => frame(i, slot)).join(';') + `;${indexes.map((_, slot) => `[v${slot}]`).join('')}concat=n=${indexes.length}:v=1:a=0[v]`;
    const segment = path.join(workDir, `animatic-${String(segments.length + 1).padStart(3, '0')}.mp4`);
    await run([...inputs, '-filter_complex_threads', '1', '-filter_complex', filter, '-map', '[v]', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(ANIMATIC_FPS), segment]);
    segments.push(segment);
  }
  const silent = path.join(workDir, 'animatic-video.mp4');
  await concatVideo(segments, { fps: ANIMATIC_FPS, list: path.join(workDir, 'animatic-concat.txt'), out: silent });
  const out = reviewFile(ctx.filmDir, ctx.variant.review('动态分镜.mp4'), { ensure: true });
  await run(hasAudio
    ? ['-i', silent, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', out]
    : ['-i', silent, '-c:v', 'copy', out]);
  for (const file of [...segments, silent, path.join(workDir, 'animatic-concat.txt')]) fs.rmSync(file, { force: true });
  checkAnimaticTiming(ctx, out, timeline, log);
  log(`  动态分镜 → ${path.relative(ctx.filmDir, out)}（${files.length} 镜 · ${ctx.totalDuration.toFixed(1)}s${hasAudio ? ' · 含声轨' : ''}）`);
  return { file: out, contactSheet, hasAudio };
}

/** 导出：调用 film.json 里声明的各个导出器。 */
export async function encodeOutputs(filmDir, { video, audio, timeline = null, proxy = false, formats = null, suffix = '', aspect = null, force = false, fontFiles = [], unknownReasons = [], reuseOnly = false, log = console.log }) {
  const ctx = loadFilm(filmDir, { aspect });
  const wanted = formats || ctx.film.export?.formats || ['mp4'];
  if(wanted.some(f=>f!=='jianying')) requireTiming(ctx,{proxy});
  else {
    if(!timeline) throw new Error('草稿需要可验证时间线');
    const frames=buildFrameTimeline(ctx.shots,outputSize(ctx.film,proxy).fps);
    for(const s of frames.shots) assertVideo(timeline.shots.find(t=>t.id===s.id)?.file,{fps:frames.fps,frames:s.frames},{cacheDir:ctx.variant.cacheDir,fresh:true});
  }
  const base = ctx.variant.exportName;
  const outputs = [];
  for (const name of wanted) {
    const exp = ctx.registry.exporters.get(name);
    if (!exp) throw new Error(`导出器 "${name}" 没有注册。可用: ${[...ctx.registry.exporters.keys()].join(', ')}`);
    if (exp.status === 'planned') throw new Error(`导出器 "${name}" 还在规划中`);
    const mod = await loadModule(exp);
    const target = finalFile(ctx.filmDir, `${base}${suffix}${proxy ? '-proxy' : ''}.${exp.ext}`, { ensure: true });
    let generation=null;
    if(!proxy)try {
      const kind=name==='jianying'?'draft':'video',flavor=kind==='video'?'clean':null;
      const slot=[ctx.variant.aspect,kind,name,...(flavor?[flavor]:[])].join('/'),projection={slot,name:base,...(kind==='draft'?{title:ctx.variant.title}:{}),...(kind==='video'?{size:ctx.film.size,fps:ctx.film.fps}:{})};
      generation=captureFinalGeneration(ctx.filmDir,{slot,fontFiles,unknownReasons,inputFiles:[audio,...(timeline?[...timeline.shots,...timeline.tracks].map(t=>t.file):[])].filter(Boolean),descriptor:{slot,aspect:ctx.variant.aspect,kind,format:name,flavor,projection,contractDigest:digest(projection)}});
    }catch(e){log(`  ! 交付来源未取证，保留导出任务：${e.message}`);}
    // 导出器可返回实际产物路径（如写到片目录之外的剪映草稿）
    const signature=digest({target,draftRoot:name==='jianying'?(process.env.WKA_JIANYING_DRAFTS||path.join(os.homedir(),'Movies/JianyingPro/User Data/Projects/com.lveditor.draft')):null,video:video&&fileDigest(video),audio:audio&&fileDigest(audio),timeline,inputs:timeline?[...timeline.shots,...timeline.tracks].map(t=>[t.file,fileDigest(t.file)]):[],exporter:treeEvidence(exp.dir),name,suffix,proxy,settings:ctx.film.export});
    const out=await runStage(ctx.filmDir,{stage:name==='jianying'?'draft-export':`encode:${name}${suffix}`,aspect:ctx.variant.aspect,proxy,signature,force,log,reuseOnly:name==='mp4'&&reuseOnly,
      run:async()=>{const out=(await mod.encodeOutput({video,audio,out:target,filmDir:ctx.filmDir,fps:outputSize(ctx.film,proxy).fps,duration:buildFrameTimeline(ctx.shots,outputSize(ctx.film,proxy).fps).duration,proxy,timeline,force}))||target;return {value:out,outputs:[out]};}});
    if (name === 'mp4') checkOutputTiming(ctx, out, { proxy, log });
    const technical={status:['mp4','jianying'].includes(name)?'passed':'unknown',
      checks:name==='jianying'?['native writer 时间线及素材校验']:name==='mp4'?['实际输出时间轴校验']:[],errors:[]};
    if(generation)try{recordFinalArtifact(ctx.filmDir,{generation,path:out,stage:name==='jianying'?'draft-export':`encode:${name}${suffix}`,technical});}catch(e){log(`  ! 产物已生成，交付证据未存档，待核实；可 delivery --final --record 重试：${e.message}`);}
    if(technical.errors.length)throw new Error(technical.errors.join('；'));
    log(`  导出 ${name} → ${out.startsWith(ctx.filmDir + path.sep) ? path.relative(ctx.filmDir, out) : out}`);
    outputs.push(out);
  }
  return outputs;
}
