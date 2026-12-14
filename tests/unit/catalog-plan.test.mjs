// 规划表：72 变 + 扩展风格（第 73 变起）都进 catalog.json；进度只在 catalog.json，README 不携带进度行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/plan72.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin/catalog.json'), 'utf8'));

test('扩展风格从第 73 变起编号，id 不与 72 变重复', () => {
  assert.equal(plan.styles.length, 72);
  assert.ok(Array.isArray(plan.extended) && plan.extended.length > 0);
  const ids = [...plan.styles, ...plan.extended].map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, , category] of plan.extended) assert.ok(plan.categories[category], category);
});

test('catalog.json 收录全部规划与扩展风格，扩展风格 order 从 73 起', () => {
  for (const [i, [id]] of plan.extended.entries()) {
    const e = catalog.styles.find((s) => s.id === id);
    assert.ok(e, id);
    assert.equal(e.order, 73 + i, id);
  }
  assert.deepEqual(catalog.progress.extended.total, plan.extended.length);
});

test('README 不携带 progress 块，进度只由 catalog.json 提供', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  assert.equal(readme.includes('<!-- progress -->'), false, 'README 应删除 progress 块；生成器不写回，进度见 catalog.json');
  const { done, total, extended } = catalog.progress;
  assert.equal(total, plan.styles.length);
  assert.equal(extended.total, plan.extended.length);
  assert.ok(done <= total && extended.done <= extended.total);
});
