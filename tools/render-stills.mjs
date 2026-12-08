#!/usr/bin/env node
// 为每个风格渲染画廊图：取最短的示范片（标准示范片 10–20 秒，更长的是示范特定做法的特例）
// 里最"完整"的一帧（最后一镜的 80% 处；以字幕卡收尾的片子在 tools/gallery-frames.json 里指定「镜号:秒」），
// 输出 docs/gallery/<id>.jpg（1280 宽），可选 --gif 同时输出预览 GIF。
// 用法：node tools/render-stills.mjs [风格id…] [--gif]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { aspectOf, suffixOf } from '../plugin/engine/core/variants.mjs';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WK = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const gif = process.argv.includes('--gif');
const out = path.join(ROOT, 'docs/gallery');
const frames = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/gallery-frames.json'), 'utf8'));
fs.mkdirSync(out, { recursive: true });

const skills = path.join(ROOT, 'plugin/skills');
for (const id of fs.readdirSync(skills)) {
  if (only.length && !only.includes(id)) continue;
  const ex = path.join(skills, id, 'examples');
  if (!fs.existsSync(path.join(skills, id, 'style.json')) || !fs.existsSync(ex)) continue;
  const filmLength = (d) => JSON.parse(fs.readFileSync(path.join(ex, d, 'film.json'), 'utf8')).shots.reduce((t, s) => t + s.duration, 0);
  const films = fs.readdirSync(ex).filter((d) => fs.existsSync(path.join(ex, d, 'film.json')));
  if (!films.length) continue;
  const name = films.reduce((a, b) => (filmLength(b) < filmLength(a) ? b : a));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-'));
  const film = path.join(tmp, name);
  // 新建制作进度再复制源文件：示范片只提交源文件，不带旧进度（否则会被当作只读旧项目）
  initializeProduction(film);
  fs.cpSync(path.join(ex, name), film, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
  const fj = JSON.parse(fs.readFileSync(path.join(film, 'film.json'), 'utf8'));
  const last = fj.shots[fj.shots.length - 1];
  const r = spawnSync(process.execPath, [WK, 'still', film, '--at', frames[id] || `${last.id}:${(last.duration * 0.8).toFixed(2)}`], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status);
  const stillsDir = path.join(film, 'review', '静帧', suffixOf(aspectOf(fj.size)));
  const png = fs.readdirSync(stillsDir).find((f) => f.endsWith('.png'));
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(stillsDir, png), '-vf', 'scale=1280:-2', '-q:v', '3', path.join(out, `${id}.jpg`)]);
  console.log(`✓ docs/gallery/${id}.jpg`);
  if (gif) {
    spawnSync(process.execPath, [WK, 'final', film, '--proxy', '--formats', 'gif'], { stdio: 'inherit' });
    const g = fs.readdirSync(path.join(film, '成片')).find((f) => f.endsWith('.gif'));
    if (g) fs.copyFileSync(path.join(film, '成片', g), path.join(out, `${id}.gif`));
    console.log(`✓ docs/gallery/${id}.gif`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}
