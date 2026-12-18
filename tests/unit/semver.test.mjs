// 项目内极简 semver 的支持范围与 npm 语义边界。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, satisfies } from '../../plugin/engine/core/semver.mjs';

test('parse 省略 patch 时按 0 处理，非法版本报错', () => {
  assert.deepEqual(parse('1.2'), [1, 2, 0]);
  assert.deepEqual(parse('1.2.3'), [1, 2, 3]);
  for (const version of ['x', '1', '1.2.x', '']) assert.throws(() => parse(version), /无法解析版本号/);
});

test('精确与 >= 范围', () => {
  assert.equal(satisfies('1.2.3', '1.2.3'), true);
  assert.equal(satisfies('1.2.4', '1.2.3'), false);
  assert.equal(satisfies('1.2.3', '>=1.2'), true);
  assert.equal(satisfies('1.1.9', '>=1.2'), false);
});

test('^ 范围按主版本锁定，0.x 锁次版本', () => {
  assert.equal(satisfies('1.9.9', '^1.2'), true);
  assert.equal(satisfies('2.0.0', '^1.2'), false);
  assert.equal(satisfies('1.1.9', '^1.2'), false);
  assert.equal(satisfies('0.2.9', '^0.2'), true);
  assert.equal(satisfies('0.3.0', '^0.2'), false);
});

test('~ 范围锁次版本', () => {
  assert.equal(satisfies('1.2.9', '~1.2.3'), true);
  assert.equal(satisfies('1.3.0', '~1.2.3'), false);
  assert.equal(satisfies('1.2.2', '~1.2.3'), false);
});
