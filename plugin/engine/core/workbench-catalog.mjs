// Read-only discovery. No film scripts, rendering or progress migration.
import fs from 'node:fs';
import path from 'node:path';
import { digest, fileDigest } from './evidence.mjs';
import { finalContract } from './final-delivery.mjs';
import { pickCues } from './cues.mjs';
import { aspectOf, suffixOf } from './variants.mjs';
import { FINAL_DIR } from './layout.mjs';
import { PRODUCTION_ROLES, skipsLocalStoryboard, hasNoMusic } from './state.mjs';
import { readLocalStoryboard, LOCAL_STORYBOARD_CHECK } from './local-storyboard.mjs';

const { voice: VOICE_STEP, music: MUSIC_STEP, storyboard: STORYBOARD_STEP, localStoryboard: LOCAL_STORYBOARD_STEP, proxy: PROXY_STEP, final: FINAL_STEP, variant: VARIANT_STEP, draft: DRAFT_STEP } = PRODUCTION_ROLES;

export function workbenchJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return fallback; throw new Error(`工作台无法读取 ${file}：${error.message}`); }
}

export function scopedPath(root, file) {
  const absolute = path.resolve(root, file), rel = path.relative(root, absolute);
  if (rel.startsWith('..' + path.sep) || rel === '..' || path.isAbsolute(rel)) throw new Error('文件超出项目范围');
  let cursor = root;
  for (const part of rel.split(path.sep).filter(Boolean)) {
    cursor = path.join(cursor, part);
    try { if (fs.lstatSync(cursor).isSymbolicLink()) throw new Error(`不跟随文件链接：${cursor}`); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return absolute;
}

export function workbenchKind(file) {
  const ext = path.extname(file).toLowerCase();
  if (['.mp4', '.webm', '.mov'].includes(ext)) return 'video';
  if (['.m4a', '.mp3', '.wav', '.ogg', '.aac', '.flac'].includes(ext)) return 'audio';
  if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'].includes(ext)) return 'image';
  if (['.md', '.txt', '.json', '.srt', '.vtt', '.csv'].includes(ext)) return 'text';
  return 'file';
}

function walk(root, relative, track = () => {}) {
  const base = scopedPath(root, relative);
  track(base);
  if (!fs.existsSync(base)) return [];
  const out = [];
  for (const ent of fs.readdirSync(base, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = path.join(relative, ent.name); scopedPath(root, rel);
    if (ent.isDirectory()) out.push(...walk(root, rel, track));
    else if (ent.isFile()) out.push(rel);
  }
  return out;
}

// The main aspect also carries a suffix (局部小样-9x16/); only other aspects belong to the variant step.
function inferredStep(file, mainSuffix) {
  if (/台词定位|逐词时间表/.test(file)) return VOICE_STEP;
  if (/(^|[/\\])配乐[/\\]/.test(file)) return MUSIC_STEP;
  if (/(^|[/\\])局部分镜[/\\]/.test(file)) return LOCAL_STORYBOARD_STEP;
  const suffixes = [...file.matchAll(/[-./\\](\d+x\d+)(?=[./\\-]|$)/g)].map(match => match[1]);
  if (suffixes.some(suffix => suffix !== mainSuffix)) return VARIANT_STEP;
  if (/QC报告(?!-proxy)|最终交付|主版不变/.test(file)) return FINAL_STEP;
  return PROXY_STEP;
}

const withoutPlacement = value => Object.fromEntries(Object.entries(value || {}).filter(([key]) => key !== 'at'));
function voiceProjection(dir, film) {
  const alignment = workbenchJson(scopedPath(dir, '.wka/voice-alignment.json'), null);
  return {
    source: film.audio?.voice_source,
    voices: (film.audio?.voices || []).map(withoutPlacement),
    alignment: alignment && Object.fromEntries(Object.entries(alignment.voices || {}).map(([id, voice]) =>
      [id, { source: withoutPlacement(voice.source), segments: voice.segments, status: voice.status }])),
  };
}

export function workbenchCatalog(dir, registrations = []) {
  const configured = fs.existsSync(scopedPath(dir, 'film.json'));
  const film = workbenchJson(scopedPath(dir, 'film.json'), {}), items = new Map(), warnings = [];
  const stages = workbenchJson(scopedPath(dir, '.wka/operations.json'), { stages: {} }).stages || {};
  const ledger = workbenchJson(scopedPath(dir, '.wka/final-delivery.json'), { artifacts: [] });
  const add = (file, step, extra = {}) => {
    const absolute = extra.external ? path.resolve(file) : scopedPath(dir, file);
    const key = absolute;
    const old = items.get(key);
    const relativePath = extra.external ? null : path.relative(dir, absolute).split(path.sep).join('/');
    items.set(key, { step, label: /QC报告|主版不变|音效电平审计/.test(file) ? '检查结果' : path.basename(file), kind: workbenchKind(file), required: true, ...old, ...extra,
      id: digest(relativePath === null ? 'external:' + absolute : 'project:' + relativePath).slice(0, 24), path: absolute, relativePath });
  };
  if (fs.existsSync(scopedPath(dir, 'review/环境检查.md'))) add('review/环境检查.md', 1, { label: '环境检查结果', required: false });
  add('brief.md', 2, { label: '方案简报' }); add('story.md', 3, { label: '剧本' }); add('storyboard.md', STORYBOARD_STEP, { label: '分镜稿' });
  const decisions = workbenchJson(scopedPath(dir, '.wka/decisions.json'), {});
  const noVoice = film.audio?.voice_source === 'none' && !(film.audio?.voices || []).length;
  if (!noVoice) {
    for (const voice of film.audio?.voices || []) if (voice.file) add(voice.file, VOICE_STEP, { label: `完整录音：${voice.cue || path.basename(voice.file)}` });
    add('review/台词/台词定位.md', VOICE_STEP, { label: '台词定位' });
  }
  const music = film.audio?.music;
  if (music && !hasNoMusic(film, decisions)) {
    add('review/配乐/配乐.m4a', MUSIC_STEP, { label: '配乐试听' });
    add('review/配乐/节奏标注.md', MUSIC_STEP, { label: '节奏标注' });
    if (!noVoice && (film.audio?.voices || []).length) add('review/配乐/人声配乐试听.m4a', MUSIC_STEP, { label: '人声配乐试听' });
    if (music.file) add(music.file, MUSIC_STEP, { label: '配乐源文件', required: false });
  }
  const mainSuffix = Array.isArray(film.size) && film.size.length === 2 ? suffixOf(aspectOf(film.size)) : null;
  const localStoryboard = readLocalStoryboard(dir);
  if (localStoryboard) {
    for (const shot of localStoryboard.shots) add(shot.file, LOCAL_STORYBOARD_STEP, { label: `局部分镜 ${shot.id}` });
    add(LOCAL_STORYBOARD_CHECK, LOCAL_STORYBOARD_STEP, { label: '检查结果' });
  }
  if (mainSuffix) { add(`review/小样/小样-${mainSuffix}.mp4`, PROXY_STEP, { label: '小样视频' }); add(`review/QC/QC报告-${mainSuffix}-proxy.json`, PROXY_STEP, { label: '检查结果' }); }
  for (const file of walk(dir, 'review')) {
    if (!['text', 'image', 'audio', 'video'].includes(workbenchKind(file))) continue;
    if (/交付清单|交付审计|字幕|subtitles/.test(file)) continue;
    // A directory may also contain user references; discovery alone is not a review contract.
    if (!items.has(scopedPath(dir, file))) {
      const formal = /^review\/(?:(?:小样|QC)\/)?(?:小样|QC报告|主版不变)[-.]/u.test(file.split(path.sep).join('/'));
      const preview = file.split(path.sep).join('/').match(/(局部小样|局部原画质)[^/]*\/([^/]+)\.\w+$/u);
      add(file, inferredStep(file, mainSuffix), { required: formal, ...(preview ? { label: `${preview[1]} ${preview[2]}` } : {}) });
    }
  }
  for (const file of walk(dir, FINAL_DIR)) if (/\.(mp4|webm|gif)$/.test(file) && !/subtitles/.test(file)) add(file, mainSuffix && file.endsWith(`-${mainSuffix}${path.extname(file)}`) ? FINAL_STEP : /-\d+x\d+/.test(file) ? VARIANT_STEP : FINAL_STEP, { required: false });
  for (const operation of Object.values(stages).filter(s => s.status === 'completed')) {
    if (/^encode:srt(\.en)?$/.test(operation.stage)) continue;
    for (const output of operation.outputs || []) {
      if (!output.file || /字幕|subtitles/.test(output.file)) continue;
      const rel = path.relative(dir, path.resolve(dir, output.file));
      if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(p => p.startsWith('.'))) continue;
      if (['text', 'image', 'audio', 'video'].includes(workbenchKind(rel))) add(rel, inferredStep(rel, mainSuffix), { required: !/局部/.test(rel) && /小样|QC报告/.test(rel) });
    }
  }
  let contract = null;
  if (film.style && film.shots) {
    try {
      contract = finalContract(dir);
      for (const slot of contract.slots) {
        const artifact = (ledger.artifacts || []).filter(a => a.slot === slot.slot).at(-1);
        const operation = Object.values(stages).find(s => s.stage === slot.stage && s.aspect === slot.aspect && !s.proxy && s.status === 'completed');
        const file = artifact?.path || operation?.outputs?.[0]?.file || slot.path;
        const label = slot.kind === 'subtitle' ? (slot.flavor === 'en' ? '英文字幕（SRT）' : '备用字幕（SRT）') : slot.kind === 'draft' ? '剪映草稿' : slot.aspect === contract.mainAspect ? '成片视频' :
          Number(slot.aspect.split(':')[0]) > Number(slot.aspect.split(':')[1]) ? '横屏成片' : Number(slot.aspect.split(':')[0]) < Number(slot.aspect.split(':')[1]) ? '竖屏成片' : '画幅成片';
        if (file) add(file, slot.kind === 'draft' ? DRAFT_STEP : slot.aspect === contract.mainAspect ? FINAL_STEP : VARIANT_STEP,
          { label, required: true, external: slot.kind === 'draft', kind: slot.kind === 'draft' ? 'directory' : workbenchKind(file), aspect: slot.aspect, technical: artifact?.technical || null });
      }
      warnings.push(...contract.errors);
    } catch (error) { warnings.push(`最终交付要求待核实：${error.message}`); }
  }
  for (const reg of registrations) add(reg.relativePath || reg.path, reg.step, reg);
  // A whole draft directory is an explicitly registered external deliverable, not an arbitrary browsing root.
  for (const item of items.values()) if (fs.existsSync(item.path) && fs.lstatSync(item.path).isDirectory()) item.kind = 'directory';
  const notApplicable = new Set();
  if (noVoice) notApplicable.add(VOICE_STEP);
  if (configured && !Object.keys(film.variants || {}).length) notApplicable.add(VARIANT_STEP);
  if (hasNoMusic(film, decisions)) notApplicable.add(MUSIC_STEP);
  if (skipsLocalStoryboard(decisions)) notApplicable.add(LOCAL_STORYBOARD_STEP);
  if (decisions.delivery?.status === 'confirmed' && decisions.delivery.value === 'video') notApplicable.add(DRAFT_STEP);
  let start = 0;
  const shots = (film.shots || []).map(s => { const row = { id: s.id, start, duration: Number(s.duration) || 0 }; start += row.duration; return row; });
  return { film, items: [...items.values()], warnings, notApplicable, shots, duration: start, contract };
}

export function workbenchDependencies(dir, item, film, observation = null) {
  const files = new Set(), projections = {};
  const add = file => { if (typeof file === 'string') files.add(file); };
  const hash = observation?.hash || fileDigest;
  const source = rel => {
    const file = scopedPath(dir, rel);
    observation?.track(file);
    if (!fs.existsSync(file)) return [rel, null];
    if (fs.statSync(file).isDirectory()) return [rel, walk(dir, rel, observation?.track).map(f => [f, hash(scopedPath(dir, f))])];
    return [rel, hash(file)];
  };
  if (item.depends) item.depends.forEach(add);
  else {
    if (item.step >= 3 && item.step <= STORYBOARD_STEP) add('brief.md');
    if (item.step >= VOICE_STEP && item.step <= STORYBOARD_STEP) add('story.md');
    if (item.step >= VOICE_STEP && item.step <= STORYBOARD_STEP) {
      projections.voice = voiceProjection(dir, film);
      if (item.step === STORYBOARD_STEP) projections.voicePlacement = (film.audio?.voices || []).map(({ cue, at }) => ({ cue, at }));
      for (const voice of film.audio?.voices || []) add(voice.file);
    }
    // 配乐与节奏标注：第 5 道本身、分镜及之后的画面都依赖它；只改音量不算变化。
    if (item.step >= MUSIC_STEP && film.audio?.music) {
      const { gain, ...music } = film.audio.music;
      projections.music = music; add(music.file || 'audio/music/配乐.wav'); add(music.build); add('.wka/music-beats.json');
    }
    const sound = item.step >= LOCAL_STORYBOARD_STEP && item.kind !== 'image';
    const picture = item.step >= LOCAL_STORYBOARD_STEP;
    if (sound && item.step === LOCAL_STORYBOARD_STEP) {
      // 局部分镜只带人声，配乐与音效变化不影响它。
      projections.audio = { voice_source: film.audio?.voice_source, voices: film.audio?.voices || [] };
      add('.wka/voice-alignment.json'); add('.wka/word-timeline.json');
      for (const voice of film.audio?.voices || []) add(voice.file);
    } else if (sound) {
      projections.audio = film.audio || {}; add(film.audio?.build); add('.wka/voice-alignment.json'); add('.wka/word-timeline.json');
      for (const track of [...(film.audio?.tracks || []), ...(film.audio?.voices || [])]) add(track.file);
    }
    if (picture) {
      const local = item.kind === 'image' || /局部小样|局部原画质|局部分镜/.test(item.path);
      const selected = local ? (film.shots || []).find(s => path.basename(item.path).startsWith(s.id + '.') || path.basename(item.path).startsWith(s.id + '-')) : null;
      const shots = selected ? [selected] : film.shots || [];
      const seen = new Set();
      const addScript = rel => {
        if (!rel || seen.has(rel)) return; seen.add(rel); add(rel);
        const file = scopedPath(dir, rel);
        const source = observation ? observation.text(file) : fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
        if (source === null) return;
        for (const match of source.matchAll(/(?:from\s*|import\s*\(?\s*|require\s*\(\s*)['"](\.[^'"]+)['"]/g)) {
          const base = path.resolve(path.dirname(file), match[1]);
          const found = [base, ...['.js', '.mjs', '.ts', '.tsx', '.jsx'].map(ext => base + ext)].find(f => {
            observation?.track(f);
            return fs.statSync(f, { throwIfNoEntry: false })?.isFile();
          });
          if (found) addScript(path.relative(dir, found));
        }
      };
      for (const shot of shots) addScript(shot.file);
      for (const script of film.scripts || []) addScript(script);
      const start = selected ? (film.shots || []).slice(0, film.shots.indexOf(selected)).reduce((sum, shot) => sum + (Number(shot.duration) || 0), 0) : null;
      projections.picture = { style: film.style, size: film.size, fps: film.fps, seed: film.seed, shots, start,
        cues: pickCues(film.cues || {}, [...seen].map(f => scopedPath(dir, f)), observation?.text), variants: item.step === VARIANT_STEP ? film.variants : undefined };
      add('brief.md'); add('story.md'); add('storyboard.md');
    }

  }
  return digest({ projections, files: [...files].sort().filter(f => path.resolve(dir, f) !== item.path).map(source) });
}
