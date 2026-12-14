#!/usr/bin/env node
// 扫描所有风格 → 生成 plugin/catalog.json（director 选风格用）
// 并刷新 README.md / README.zh-CN.md 里 <!-- gallery --> 与 <!-- progress --> 之间的内容。
// 用法：node tools/build-catalog.mjs [--check]   --check 只校验是否最新（CI 用）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, filmUrl } from './gallery-site.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.WUKONG_ANIMATION_HOME = process.env.WUKONG_ANIMATION_HOME || path.join(ROOT, '.tmp-home'); // 不把用户风格写进目录
const { getStyles, getRegistry } = await import(path.join(ROOT, 'plugin/engine/core/registry.mjs'));
const { resolveStyle } = await import(path.join(ROOT, 'plugin/engine/core/resolver.mjs'));

const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/plan72.json'), 'utf8'));
const { styles, problems } = getStyles();
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const reg = getRegistry();

function bestFor(dir) {
  const f = path.join(dir, 'STYLE.md');
  if (!fs.existsSync(f)) return [];
  const m = fs.readFileSync(f, 'utf8').match(/^适合[:：]\s*(.+)$/m);
  return m ? m[1].split(/[、,，]/).map((s) => s.trim()).filter(Boolean) : [];
}

const planned = [...plan.styles, ...(plan.extended || [])];
const entries = planned.map(([id, name, category, pipeline, kits], i) => {
  const st = styles.get(id);
  if (!st) return { id, order: i + 1, name, category, categoryName: plan.categories[category], status: 'planned', pipeline, kits };
  const ok = resolveStyle(st, reg).errors.length === 0;
  const examples = fs.existsSync(path.join(st.dir, 'examples'))
    ? fs.readdirSync(path.join(st.dir, 'examples')).filter((d) => fs.existsSync(path.join(st.dir, 'examples', d, 'film.json')))
    : [];
  return {
    id,
    order: st.order,
    name: st.name,
    name_en: st.name_en,
    category: st.category,
    categoryName: plan.categories[st.category],
    status: ok ? 'available' : 'broken',
    pipeline: st.pipeline,
    kits: Object.keys(st.kits),
    keywords: st.keywords,
    best_for: bestFor(st.dir),
    skill: `skills/${id}`,
    examples: examples.map((e) => `skills/${id}/examples/${e}`),
  };
});
// 不在规划表里的内置风格（第 73 变及以后）
for (const st of styles.values()) {
  if (st.origin !== 'builtin' || entries.some((e) => e.id === st.id)) continue;
  entries.push({ id: st.id, order: st.order, name: st.name, category: st.category, categoryName: plan.categories[st.category] || '其他', status: 'available', pipeline: st.pipeline, kits: Object.keys(st.kits), keywords: st.keywords, best_for: bestFor(st.dir), skill: `skills/${st.id}` });
}

const isAvailable = (e) => e.status === 'available';
const done = entries.slice(0, plan.styles.length).filter(isAvailable).length;
const extended = { done: entries.slice(plan.styles.length, planned.length).filter(isAvailable).length, total: planned.length - plan.styles.length };
const catalog = {
  _generated: '由 tools/build-catalog.mjs 生成，请勿手改',
  progress: { done, total: plan.styles.length, extended },
  categories: plan.categories,
  styles: entries,
};
const out = path.join(ROOT, 'plugin/catalog.json');
const text = JSON.stringify(catalog, null, 2) + '\n';

// README 片段
const progress = `**已修成 ${done} / ${plan.styles.length} 变 · 扩展 ${extended.done} / ${extended.total}**`;
// 画廊图只在仓库里（README 用），不写进随插件分发的 catalog.json（#64）
// 图片网格按分类分节：每个分类一行 colspan 标题，下方每行 3 张；没有画廊图的风格用文字格占位
const PER_ROW = 3;
const galleryOf = (id) => `docs/gallery/${id}.jpg`;
const cellOf = (e) =>
  fs.existsSync(path.join(ROOT, galleryOf(e.id)))
    ? `<td align="center"><a href="${filmUrl(e.id)}"><img src="${galleryOf(e.id)}" width="400" alt="${e.name}"></a><br>${e.name}</td>`
    : `<td align="center">${e.name}</td>`;
const groups = [
  ...Object.entries(plan.categories).map(([cat, cname]) => [cname, entries.filter((e) => e.category === cat)]),
  ['其他', entries.filter((e) => !(e.category in plan.categories))],
];
const picRows = [];
for (const [cname, list] of groups) {
  if (!list.length) continue;
  picRows.push(`<tr><td colspan="${PER_ROW}" align="center"><b>${cname}（${list.length} 种）</b></td></tr>`);
  for (let i = 0; i < list.length; i += PER_ROW) picRows.push(`<tr>${list.slice(i, i + PER_ROW).map(cellOf).join('')}</tr>`);
}
// 点图跳到 waytoai.cn 落地页里对应风格的示范片视频（node tools/build-gallery-site.mjs）
const gallery = picRows.length ? [`示范片视频在[风格画廊](${SITE_URL})在线播放，点下面的图直接看对应风格。`, '', '<table>', ...picRows, '</table>'].join('\n') : '';

const replaceBlock = (src, tag, body) =>
  src.replace(new RegExp(`(<!-- ${tag} -->)[\\s\\S]*?(<!-- /${tag} -->)`), `$1\n${body}\n$2`);

const check = process.argv.includes('--check');
let stale = false;
if (check) {
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== text) stale = true;
} else {
  fs.writeFileSync(out, text);
}
for (const f of ['README.md', 'README.zh-CN.md']) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8');
  const next = replaceBlock(replaceBlock(src, 'progress', progress), 'gallery', gallery);
  if (check) stale ||= next !== src;
  else fs.writeFileSync(p, next);
}
fs.rmSync(path.join(ROOT, '.tmp-home'), { recursive: true, force: true });
if (check && stale) {
  console.error('catalog.json 或 README 不是最新的，请运行 node tools/build-catalog.mjs');
  process.exit(1);
}
console.log(`${check ? '校验通过' : '已生成'} catalog.json：${done} / ${plan.styles.length} 变可用，扩展 ${extended.done} / ${extended.total}`);
