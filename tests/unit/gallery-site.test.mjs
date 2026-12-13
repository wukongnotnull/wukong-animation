// 示范片视频画廊页：选片、页面生成与 Pages 体积限制。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pickExample, renderPage, siteProblems } from '../../tools/gallery-site.mjs';

const categories = { a: '甲类', b: '乙类' };
const styles = [
  { id: 'b-one', order: 9, name: '乙一', category: 'b' },
  { id: 'a-two', order: 2, name: 'A & <B>', category: 'a' },
  { id: 'a-one', order: 1, name: '甲一', category: 'a' },
];

test('画廊页按分类分节、按 order 排序，每个风格一张带视频的卡片', () => {
  const html = renderPage({ categories, styles });
  for (const s of styles) {
    assert.ok(html.includes(`id="${s.id}"`), s.id);
    assert.ok(html.includes(`<video controls preload="none" poster="posters/${s.id}.jpg" src="videos/${s.id}.mp4">`), s.id);
  }
  assert.ok(html.indexOf('甲类') < html.indexOf('乙类'));
  assert.ok(html.indexOf('id="a-one"') < html.indexOf('id="a-two"'));
  assert.ok(html.indexOf('id="a-two"') < html.indexOf('id="b-one"'));
});

test('画廊页转义文本，不列没有风格的分类', () => {
  const html = renderPage({ categories, styles: styles.filter((s) => s.category === 'a') });
  assert.ok(html.includes('A &amp; &lt;B&gt;'));
  assert.ok(!html.includes('<B>'));
  assert.ok(!html.includes('乙类'));
});

test('选最短的示范片；没有示范片时返回 null', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gallery-site-'));
  assert.equal(pickExample(dir), null);
  for (const [name, durations] of [['long', [5, 9]], ['short', [4, 6]]]) {
    fs.mkdirSync(path.join(dir, 'examples', name), { recursive: true });
    fs.writeFileSync(path.join(dir, 'examples', name, 'film.json'), JSON.stringify({ shots: durations.map((duration) => ({ duration })) }));
  }
  fs.mkdirSync(path.join(dir, 'examples', 'empty'));
  assert.equal(pickExample(dir), path.join(dir, 'examples', 'short'));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('超过 Pages 单文件或站点体积限制时报问题', () => {
  const MB = 1024 * 1024;
  assert.deepEqual(siteProblems([{ name: 'a.mp4', size: 5 * MB }]), []);
  const big = siteProblems([{ name: 'big.mp4', size: 101 * MB }]);
  assert.equal(big.length, 1);
  assert.match(big[0], /big\.mp4/);
  const many = siteProblems(Array.from({ length: 11 }, (_, i) => ({ name: `${i}.mp4`, size: 99 * MB })));
  assert.equal(many.length, 1);
  assert.match(many[0], /1 GB/);
});
