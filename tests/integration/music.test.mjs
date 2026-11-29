// 第 5 道制作配乐：真实 CLI 合成或检测配乐、确认节奏标注、签批，镜头读取节拍同步点，换曲后拦截下游。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction, readProgress } from '../../plugin/engine/core/state.mjs';
import { check } from '../../plugin/engine/pipelines/browser/index.mjs';
import { confirmFixtureVoices } from '../helpers/production.mjs';
import { initReviewRepo } from '../helpers/review-repo.mjs';

const WKA = fileURLToPath(new URL('../../plugin/engine/bin/wka.mjs', import.meta.url));
const opts = { skip: (await check()).ok ? false : 'browser 管线依赖未安装（运行 wka setup）' };
const wka = (...args) => spawnSync(process.execPath, [WKA, ...args], { encoding: 'utf8', env: { ...process.env, WKA_NO_FONT_DOWNLOAD: '1', WKA_WORKERS: '2' } });
const ok = r => assert.equal(r.status, 0, r.stdout + r.stderr);
const read = (dir, file) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
const git = (dir, ...args) => ok(spawnSync('git', args, { cwd: dir, encoding: 'utf8' }));
/** 120 BPM、首拍 0.5s 的节拍音轨，强拍更响。 */
function clicks(file, seconds = 8) {
  const expr = `if(lt(mod(t-0.5+10,0.5),0.03)*gte(t,0.5),sin(2*PI*900*t)*exp(-mod(t-0.5+10,0.5)*120)*if(lt(mod(t-0.5+10,2),0.03),1,0.55),0)`;
  ok(spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=44100:d=${seconds}`, '-ac', '2', file], { encoding: 'utf8' }));
}
const MUSIC_SCRIPT = `export default async ({ synth, out, duration }) => {
  const buf = synth.buffer(duration);
  const grid = synth.grid({ bpm: 120, meter: [4, 4], offset: 0, duration });
  for (const t of grid.beats) synth.knock(buf, { at: t, gain: 0.5 });
  synth.writeWav(buf, out);
  return { grid: { bpm: 120, meter: [4, 4], offset: 0, sections: [{ name: 'intro', start: 0, end: 2 }, { name: 'main', start: 2, end: duration }], hits: [{ name: 'drop', at: 2 }] } };
};
`;
const SHOT = cue => `wk.shot({ render(ctx, t, s) { const at = s.cueIn('${cue}'); ctx.fillStyle = t >= at ? '#AA3322' : '#F2EDE3'; ctx.fillRect(0, 0, s.W, s.H); } });\n`;

function makeFilm(t, { source, voice = false }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-music-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initializeProduction(dir);
  for (const d of ['shots', 'audio/music']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  fs.writeFileSync(path.join(dir, 'shots/s01.js'), SHOT('beat:3'));
  fs.writeFileSync(path.join(dir, 'shots/s02.js'), SHOT('bar:2'));
  const music = source === 'synth' ? { source, build: 'audio/music.mjs', duration: 4 } : { source, file: 'audio/music/客户配乐.wav' };
  if (source === 'synth') fs.writeFileSync(path.join(dir, 'audio/music.mjs'), MUSIC_SCRIPT);
  else clicks(path.join(dir, 'audio/music/客户配乐.wav'), 4);
  if (voice) ok(spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.8', '-ac', '2', path.join(dir, 'audio/vo1.wav')]));
  const film = { title: '配乐', style: 'ink-wash', size: [320, 180], fps: 10, seed: 1,
    shots: [{ id: 's01', file: 'shots/s01.js', duration: 2, size: '全景' }, { id: 's02', file: 'shots/s02.js', duration: 2, size: '近景' }],
    audio: { voice_source: voice ? 'user' : 'none', voices: voice ? [{ cue: 'vo1', text: '山不说话。', at: 0.5, file: 'audio/vo1.wav' }] : [], music },
    export: { formats: ['mp4'], name: 'out' } };
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
  for (const f of ['brief.md', 'story.md', 'storyboard.md']) fs.writeFileSync(path.join(dir, f), '# ' + f);
  if (voice) confirmFixtureVoices(dir);
  return dir;
}

test('合成配乐按乐谱生成已确认的节奏标注、试听副本和人声配乐试听', opts, t => {
  const dir = makeFilm(t, { source: 'synth', voice: true });
  ok(wka('music', dir));
  const map = read(dir, '.wka/music-beats.json');
  assert.equal(map.origin, 'synth'); assert.equal(map.status, 'confirmed');
  assert.equal(map.beats.length, 8); assert.deepEqual(map.bars, [0, 2]);
  assert.deepEqual(map.sections.map(s => s.name), ['intro', 'main']);
  for (const f of ['audio/music/配乐.wav', 'review/配乐/配乐.m4a', 'review/配乐/人声配乐试听.m4a', 'review/配乐/节奏标注.md']) assert.ok(fs.existsSync(path.join(dir, f)), f);
  assert.match(fs.readFileSync(path.join(dir, 'review/配乐/节奏标注.md'), 'utf8'), /120[\s\S]*section:main[\s\S]*hit:drop/);
  const status = wka('music', dir, '--status'); ok(status); assert.match(status.stdout, /已确认/);
  ok(wka('render', dir, '--proxy'));
});

test('客户配乐：检测待确认时拦截签批和渲染，导入确认后可签批，换曲后拦截分镜签批', opts, t => {
  const dir = makeFilm(t, { source: 'user' }); initReviewRepo(dir); git(dir, 'add', '.'); git(dir, 'commit', '-qm', 'inputs');
  ok(wka('music', dir, '--detect'));
  let map = read(dir, '.wka/music-beats.json');
  assert.equal(map.status, 'detected'); assert.ok(Math.abs(map.bpm - 120) < 1, `bpm ${map.bpm}`);
  assert.ok(Math.abs(map.bars[0] - 0.5) < 0.03, `首个强拍 ${map.bars[0]}`);
  const early = wka('signoff', dir, '配乐通过', '--step', '5');
  assert.notEqual(early.status, 0); assert.match(early.stderr, /确认/);
  const blocked = wka('render', dir, '--proxy');
  assert.notEqual(blocked.status, 0); assert.match(blocked.stderr, /beat:3|节拍/);
  fs.mkdirSync(path.join(dir, '.cache'), { recursive: true }); fs.writeFileSync(path.join(dir, '.cache/fix.json'), JSON.stringify({ sections: [{ name: 'verse', start: 0, end: 4 }], hits: [{ name: 'in', at: 0.5 }] }));
  ok(wka('music', dir, '--import', '.cache/fix.json', '--confirm', '测试中用户确认节拍'));
  map = read(dir, '.wka/music-beats.json');
  assert.equal(map.status, 'confirmed'); assert.deepEqual(map.hits, [{ name: 'in', at: 0.5 }]);
  ok(wka('signoff', dir, '配乐通过', '--step', '5'));
  assert.equal(readProgress(dir).step, 6);
  assert.equal(readProgress(dir).history.at(-1).gate, '④配乐');
  const manifest = read(dir, 'review/交付/delivery-manifest.json');
  assert.ok(manifest.generated.some(g => g.path === 'review/配乐/节奏标注.md'));
  ok(wka('render', dir, '--proxy'));
  clicks(path.join(dir, 'audio/music/客户配乐.wav'), 5);
  ok(wka('music', dir, '--detect'));
  ok(wka('music', dir, '--import', '.cache/fix.json', '--confirm', '换曲后重新确认'));
  const stale = wka('signoff', dir, '分镜通过', '--step', '6', '--force');
  assert.notEqual(stale.status, 0); assert.match(stale.stderr, /配乐/);
});

test('客户配乐与镜头总时长不一致时，分镜签批需要明确的处理方式', opts, t => {
  const dir = makeFilm(t, { source: 'user' }); initReviewRepo(dir);
  clicks(path.join(dir, 'audio/music/客户配乐.wav'), 6);
  git(dir, 'add', '.'); git(dir, 'commit', '-qm', 'inputs');
  ok(wka('music', dir, '--detect'));
  fs.mkdirSync(path.join(dir, '.cache'), { recursive: true }); fs.writeFileSync(path.join(dir, '.cache/fix.json'), JSON.stringify({ sections: [], hits: [] }));
  ok(wka('music', dir, '--import', '.cache/fix.json', '--confirm', '测试确认'));
  ok(wka('signoff', dir, '配乐通过', '--step', '5'));
  const mismatch = wka('signoff', dir, '分镜通过', '--step', '6', '--force');
  assert.notEqual(mismatch.status, 0); assert.match(mismatch.stderr, /时长|musicFit/);
  fs.writeFileSync(path.join(dir, '.wka/decisions.json'), JSON.stringify({ version: 1, musicFit: { status: 'confirmed', value: 'fade', source: '用户选择淡出' } }));
  ok(wka('signoff', dir, '分镜通过', '--step', '6', '--force'));
  assert.equal(readProgress(dir).step, 7);
});
