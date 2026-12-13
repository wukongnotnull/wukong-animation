#!/usr/bin/env node
// 制作落地页（https://waytoai.cn/wukong-animation）的示范片视频：每个风格的示范片出全画质成片
// （留在 dist/gallery-masters/），转成网页码率的 1080p 视频，连同封面写到 dist/gallery-site/{videos,posters}/。
// 上传到网站服务器的命令见 AGENTS.md。
// 用法：node tools/build-gallery-site.mjs [风格id…] [--encode-only]
//   指定风格时只重做这些视频；--encode-only 不重新渲染，只把已有成片重新转码
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';
import { pickExample } from './gallery-site.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WK = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const SITE = path.join(ROOT, 'dist/gallery-site');
const MASTERS = path.join(ROOT, 'dist/gallery-masters');
const WEB_CRF = '26';
const encodeOnly = process.argv.includes('--encode-only');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin/catalog.json'), 'utf8'));
for (const d of [MASTERS, path.join(SITE, 'videos'), path.join(SITE, 'posters')]) fs.mkdirSync(d, { recursive: true });

/** 在临时工程里制作示范片成片，存到 dist/gallery-masters/<id>.mp4；失败时返回失败的步骤。 */
function renderMaster(id, src) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-'));
  const film = path.join(tmp, path.basename(src));
  // 新建制作进度再复制源文件：示范片只提交源文件，不带旧进度（否则会被当作只读旧项目）
  initializeProduction(film);
  fs.cpSync(src, film, { recursive: true, filter: (f) => !['.wka', '.cache', 'review', '成片'].includes(path.basename(f)) });
  let failure = ['music', 'soundtrack', 'final'].find((cmd) => {
    const r = spawnSync(process.execPath, [WK, cmd, film], { encoding: 'utf8' });
    if (r.status !== 0) console.error(r.stdout.slice(-2000), r.stderr.slice(-2000));
    return r.status !== 0;
  });
  if (failure) failure = `wka ${failure}`;
  const out = path.join(film, '成片');
  const mp4 = !failure && fs.existsSync(out) && fs.readdirSync(out).find((f) => f.endsWith('.mp4'));
  if (mp4) fs.copyFileSync(path.join(out, mp4), path.join(MASTERS, `${id}.mp4`));
  else failure ||= '没有 mp4';
  fs.rmSync(tmp, { recursive: true, force: true });
  return failure;
}

const failed = [];
for (const { id } of catalog.styles) {
  if (only.length && !only.includes(id)) continue;
  const src = pickExample(path.join(ROOT, 'plugin/skills', id));
  if (!src) continue;
  const master = path.join(MASTERS, `${id}.mp4`);
  let failure = encodeOnly ? (fs.existsSync(master) ? null : '没有已渲染的成片') : renderMaster(id, src);
  // 成片是 crf 16 的交付码率（单支最大 160 MB），网页播放保持 1080p，降到网页码率
  if (!failure && spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', master, '-c:v', 'libx264', '-preset', 'slow', '-crf', WEB_CRF, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(SITE, 'videos', `${id}.mp4`)], { stdio: 'inherit' }).status !== 0) failure = 'ffmpeg 转码';
  if (failure) {
    failed.push(`${id}（${failure}）`);
    console.error(`✗ ${id}`);
  } else console.log(`✓ videos/${id}.mp4`);
}

const styles = catalog.styles.filter((s) => fs.existsSync(path.join(SITE, 'videos', `${s.id}.mp4`)));
for (const s of styles) {
  const poster = path.join(ROOT, 'docs/gallery', `${s.id}.jpg`);
  if (fs.existsSync(poster)) fs.copyFileSync(poster, path.join(SITE, 'posters', `${s.id}.jpg`));
}
const total = fs.readdirSync(path.join(SITE, 'videos')).reduce((t, f) => t + fs.statSync(path.join(SITE, 'videos', f)).size, 0);
console.log(`dist/gallery-site：${styles.length} 支视频，共 ${(total / 1024 / 1024).toFixed(0)} MB`);
if (failed.length) {
  console.error(failed.map((f) => `制作失败：${f}`).join('\n'));
  process.exit(1);
}
