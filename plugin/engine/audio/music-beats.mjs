// 配乐节奏：拍网格、节拍同步点和本地节拍检测。纯计算，不读写文件。
const EPS = 1e-9;
const NAME = /^[\p{L}\p{N}_-]+$/u;
const round = (t, digits = 6) => +t.toFixed(digits);
const DEFAULT_METER = [4, 4];

/** 速度段：显式 tempo 优先，否则一段恒定速度从 offset 起拍。 */
function segmentsOf({ bpm, meter = DEFAULT_METER, offset = 0, tempo = null }) {
  const list = tempo?.length ? tempo : [{ from: offset, bpm, meter }];
  return list.map(s => ({ from: s.from, bpm: s.bpm, meter: s.meter || meter }));
}

/**
 * 按速度段排出每一拍和每小节强拍的全片秒数。每段从自己的强拍重新起拍。
 * @returns {{beats:number[], bars:number[]}}
 */
export function beatGrid({ bpm, meter = DEFAULT_METER, offset = 0, duration, tempo = null }) {
  const segments = segmentsOf({ bpm, meter, offset, tempo }), beats = [], bars = [];
  segments.forEach((seg, i) => {
    const end = Math.min(duration, segments[i + 1]?.from ?? duration), period = 60 / seg.bpm;
    for (let k = 0, t = seg.from; t < end - EPS; k++, t = seg.from + k * period) {
      beats.push(round(t));
      if (k % seg.meter[0] === 0) bars.push(round(t));
    }
  });
  return { beats, bars };
}

/** 节奏标注 → 镜头可引用的同步点（全片秒数 [入点, 出点]）。 */
export function musicCues(map) {
  const cues = {}, t = v => round(v, 3);
  const span = (list, prefix) => list.forEach((at, i) => { cues[`${prefix}:${i + 1}`] = [t(at), t(list[i + 1] ?? map.duration)]; });
  span(map.beats || [], 'beat');
  span(map.bars || [], 'bar');
  for (const s of map.sections || []) cues[`section:${s.name}`] = [t(s.start), t(s.end)];
  for (const h of map.hits || []) cues[`hit:${h.name}`] = [t(h.at), t(h.at)];
  return cues;
}

const validMeter = m => Array.isArray(m) && m.length === 2 && Number.isInteger(m[0]) && m[0] >= 1 && m[0] <= 16 && [2, 4, 8, 16].includes(m[1]);
const validBpm = b => Number.isFinite(b) && b >= 20 && b <= 300;

function checkNamed(list, label, errors, inRange) {
  const seen = new Set();
  for (const item of list || []) {
    if (!item || typeof item.name !== 'string' || !NAME.test(item.name)) { errors.push(`${label}名称只能用文字、数字、下划线或连字符：${item?.name}`); continue; }
    if (seen.has(item.name)) errors.push(`${label}重名：${item.name}`);
    seen.add(item.name);
    const problem = inRange(item);
    if (problem) errors.push(`${label} ${item.name}：${problem}`);
  }
}

/** 校验配乐脚本或人工导入的节奏声明；返回错误列表。 */
export function validateMusicGrid(grid, duration) {
  const errors = [];
  if (!grid || typeof grid !== 'object') return ['节奏声明应为对象'];
  if (grid.tempo?.length) {
    let last = -Infinity;
    for (const seg of grid.tempo) {
      if (!Number.isFinite(seg?.from) || seg.from <= last || seg.from < 0 || seg.from >= duration) errors.push(`速度段起点须递增且在 0–${duration}s 内：${seg?.from}`);
      if (!validBpm(seg?.bpm)) errors.push(`速度段 bpm 应在 20–300：${seg?.bpm}`);
      if (seg?.meter && !validMeter(seg.meter)) errors.push(`速度段拍号无效：${JSON.stringify(seg.meter)}`);
      last = seg?.from ?? last;
    }
  } else {
    if (!validBpm(grid.bpm)) errors.push(`bpm 应在 20–300：${grid.bpm}`);
    if (grid.offset !== undefined && (!Number.isFinite(grid.offset) || grid.offset < 0 || grid.offset >= duration)) errors.push(`offset（首个强拍）应在 0–${duration}s 内：${grid.offset}`);
  }
  if (grid.meter !== undefined && !validMeter(grid.meter)) errors.push(`拍号无效：${JSON.stringify(grid.meter)}`);
  checkNamed(grid.sections, '段落', errors, s => Number.isFinite(s.start) && Number.isFinite(s.end) && s.start >= 0 && s.end > s.start && s.end <= duration + 1e-3 ? null : `段落起止须满足 0 ≤ 起 < 止 ≤ ${duration}s`);
  checkNamed(grid.hits, '重音点', errors, h => Number.isFinite(h.at) && h.at >= 0 && h.at <= duration ? null : `时间须在 0–${duration}s 内`);
  return errors;
}

// ---------- 本地节拍检测：能量起音包络 → 自相关估速 → 梳状对齐找相位与强拍 ----------
const HOP_SECONDS = 0.005;
const MIN_BPM = 60, MAX_BPM = 200;

function onsetEnvelope(samples, rate) {
  const hop = Math.max(1, Math.round(rate * HOP_SECONDS)), n = Math.floor(samples.length / hop), energy = new Float64Array(n), onset = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = i * hop; j < (i + 1) * hop; j++) sum += samples[j] * samples[j];
    energy[i] = Math.sqrt(sum / hop);
  }
  for (let i = 1; i < n; i++) onset[i] = Math.max(0, energy[i] - energy[i - 1]);
  return { onset, fps: rate / hop };
}

/** 偏好常见速度，减少半速/倍速误判。 */
const tempoPrior = bpm => Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);

function coarseBpm(onset, fps) {
  let best = null;
  const mean = onset.reduce((a, b) => a + b, 0) / onset.length;
  for (let lag = Math.floor(fps * 60 / MAX_BPM); lag <= Math.ceil(fps * 60 / MIN_BPM); lag++) {
    let sum = 0;
    for (let i = lag; i < onset.length; i++) sum += (onset[i] - mean) * (onset[i - lag] - mean);
    const bpm = 60 * fps / lag, score = sum * tempoPrior(bpm);
    if (!best || score > best.score) best = { bpm, score };
  }
  return best.bpm;
}

/** 在粗估速度附近细扫，返回梳状对齐得分最高的速度与首拍相位（秒）。 */
function combFit(onset, fps, around) {
  let best = null;
  for (let bpm = Math.max(MIN_BPM, around - 3); bpm <= Math.min(MAX_BPM, around + 3); bpm += 0.02) {
    const period = 60 * fps / bpm;
    for (let phase = 0; phase < period; phase += 1) {
      let score = 0;
      for (let t = phase; t < onset.length; t += period) score += onset[Math.round(t)] || 0;
      if (!best || score > best.score) best = { bpm, phase, score };
    }
  }
  return best;
}

/**
 * 恒定速度的节拍检测（默认 4/4）。samples 为单声道浮点采样。
 * @returns {{bpm:number, meter:number[], offset:number, confidence:number}}
 */
export function detectGrid(samples, rate) {
  const { onset, fps } = onsetEnvelope(samples, rate);
  const peak = onset.reduce((a, b) => Math.max(a, b), 0);
  if (!(peak > 1e-4) || onset.length < fps * 3) throw new Error('无法检测节拍：音频过短、过轻或没有明显节奏，请人工声明 bpm 与 offset');
  const fit = combFit(onset, fps, coarseBpm(onset, fps));
  const period = 60 * fps / fit.bpm, strength = [0, 0, 0, 0], counts = [0, 0, 0, 0];
  for (let k = 0, t = fit.phase; t < onset.length; k++, t = fit.phase + k * period) { strength[k % 4] += onset[Math.round(t)] || 0; counts[k % 4]++; }
  const down = strength.map((s, i) => s / Math.max(1, counts[i])).reduce((best, s, i, all) => s > all[best] ? i : best, 0);
  const beats = counts.reduce((a, b) => a + b, 0);
  return { bpm: round(fit.bpm, 2), meter: [...DEFAULT_METER], offset: round((fit.phase + down * period) / fps, 3), confidence: round(Math.min(1, fit.score / beats / (peak + EPS)), 3) };
}
