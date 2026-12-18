// smoke 分片参数：非法输入必须失败，分配结果确定且覆盖完整。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSmokeShard, selectSmokeShard } from '../smoke/shard.mjs';

test('未传 shard 时保持全量；合法 shard 从 1 开始', () => {
  assert.equal(parseSmokeShard([]), null);
  assert.deepEqual(parseSmokeShard(['--update', '--shard=2/4']), { index: 2, count: 4 });
});

test('非法 shard 立即失败', () => {
  for (const args of [['--shard'], ['--shard=0/4'], ['--shard=5/4'], ['--shard=a/b'], ['--shard=1/0']]) {
    assert.throws(() => parseSmokeShard(args), /--shard/, args.join(' '));
  }
});

test('shard 按排序后的风格 id 确定性分配，合并后不多不少', () => {
  const ids = ['delta', 'alpha', 'echo', 'bravo', 'charlie'];
  const shards = [1, 2, 3].map((index) => selectSmokeShard(ids, { index, count: 3 }));
  assert.deepEqual(shards, [['alpha', 'delta'], ['bravo', 'echo'], ['charlie']]);
  assert.deepEqual([...shards.flat()].sort(), [...ids].sort());
  assert.equal(new Set(shards.flat()).size, ids.length);
});
