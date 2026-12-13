// README 画廊区：有图片的风格展示图片；没有示范片时保留风格列表。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin/catalog.json'), 'utf8'));
const available = catalog.styles.filter((s) => s.status === 'available');
const block = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').match(/<!-- gallery -->([\s\S]*?)<!-- \/gallery -->/)[1];

const gallery = (s) => `docs/gallery/${s.id}.jpg`;

test('README 画廊区列出每个已可用的风格', () => {
  for (const s of available) assert.ok(block.includes(`**${s.name}**`), s.id);
});

test('README 画廊区只展示存在的图片，并配风格名', () => {
  for (const s of available) {
    const image = `<img src="${gallery(s)}" width="400" alt="${s.name}">`;
    assert.equal(block.includes(image), fs.existsSync(path.join(ROOT, gallery(s))), s.id);
  }
  for (const [, src] of block.matchAll(/<img src="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(ROOT, src)), `${src} 不存在`);
  }
});

test('画廊取帧表引用的风格、镜号存在，时间落在镜头时长内', () => {
  const frames = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/gallery-frames.json'), 'utf8'));
  for (const [id, at] of Object.entries(frames)) {
    const ex = path.join(ROOT, 'plugin/skills', id, 'examples');
    assert.ok(fs.existsSync(ex), `${id} 没有示范片`);
    const [shotId, time] = at.split(':');
    const shots = fs.readdirSync(ex).flatMap((d) => JSON.parse(fs.readFileSync(path.join(ex, d, 'film.json'), 'utf8')).shots);
    const shot = shots.find((s) => s.id === shotId);
    assert.ok(shot, `${id} 没有镜头 ${shotId}`);
    assert.ok(Number(time) >= 0 && Number(time) <= shot.duration, `${id} ${at} 超出镜头时长`);
  }
});

test('README 画廊图链接到画廊页里对应风格的视频', () => {
  for (const s of available) {
    if (!fs.existsSync(path.join(ROOT, gallery(s)))) continue;
    assert.ok(block.includes(`<a href="https://wukongnotnull.github.io/wukong-animation/#${s.id}"><img src="${gallery(s)}"`), s.id);
  }
});
