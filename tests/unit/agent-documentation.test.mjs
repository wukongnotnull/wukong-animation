// Agent 可见文档里的当前事实不能继续沿用 72/73 变时代口径。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('Agent 文档不把当前风格库规模写成固定的 72 变', () => {
  for (const file of [
    'plugin/skills/director/SKILL.md',
    'plugin/commands/styles.md',
    'plugin/skills/director/references/GLOSSARY.md',
    'docs/ARCHITECTURE.md',
    'tools/lint.mjs',
  ]) {
    assert.doesNotMatch(read(file), /72\s*(?:变|种|个)风格|风格（72 变）|72 个风格常驻|72 变索引/, file);
  }
});

test('新建风格文档不写固定起始编号，已实现工具包不标规划中', () => {
  const file = 'plugin/skills/new-style/SKILL.md';
  const text = read(file);
  assert.doesNotMatch(text, /第 73 变及以后|order 为 101/);
  for (const kit of ['pixel', 'three', 'svg-gsap']) {
    const manifest = JSON.parse(read(path.join('plugin/engine/kits', kit, 'kit.json')));
    assert.notEqual(manifest.status, 'planned', `${kit} 已不再是规划中`);
    assert.equal(text.includes(`${kit}（规划中）`), false, `${kit} 不应再标为规划中`);
  }
});
