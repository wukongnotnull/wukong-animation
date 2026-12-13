// 示范片视频：选片规则与落地页锚点。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { filmUrl, pickExample } from '../../tools/gallery-site.mjs';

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

test('示范片链接指向落地页里风格卡片的锚点', () => {
  assert.equal(filmUrl('ink-wash'), 'https://waytoai.cn/wukong-animation#style-ink-wash');
});
