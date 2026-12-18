// smoke 分片的纯函数：runner 与单元测试共用。
export function parseSmokeShard(args) {
  const raw = args.find((arg) => arg === '--shard' || arg.startsWith('--shard='));
  if (!raw) return null;
  const match = /^--shard=(\d+)\/(\d+)$/.exec(raw);
  if (!match) throw new Error('--shard 要写成 --shard=<index>/<count>，例如 --shard=1/4');
  const index = Number(match[1]);
  const count = Number(match[2]);
  if (!Number.isInteger(index) || !Number.isInteger(count) || index < 1 || count < 1 || index > count) {
    throw new Error(`--shard 的 index/count 无效：${raw.slice('--shard='.length)}（index 从 1 开始且不能超过 count）`);
  }
  return { index, count };
}

export function selectSmokeShard(ids, shard) {
  const sorted = [...ids].sort();
  if (!shard) return sorted;
  return sorted.filter((_, position) => position % shard.count === shard.index - 1);
}
