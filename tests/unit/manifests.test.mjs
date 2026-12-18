import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('manifests are rendered from one canonical source with dynamic style count', async () => {
  const { renderManifests } = await import('../../tools/build-manifests.mjs');
  const files = renderManifests(ROOT, { styleCount: 173 });
  const byPath = new Map(files.map((f) => [f.path, f]));
  for (const rel of [
    'plugin/plugin.json',
    'plugin/.codex-plugin/plugin.json',
    'plugin/.claude-plugin/plugin.json',
    'plugin/.devin-plugin/plugin.json',
    'plugin/.factory-plugin/plugin.json',
    '.claude-plugin/marketplace.json',
    '.factory-plugin/marketplace.json',
    '.antigravity-plugin/plugin.json',
    '.agents/plugins/marketplace.json',
  ]) assert.ok(byPath.has(rel), `缺少生成目标 ${rel}`);

  const plugin = JSON.parse(byPath.get('plugin/plugin.json').text);
  assert.match(plugin.description, /^173 种代码动画风格/);
  assert.equal(plugin.extensions['com.openai'].onboardingSkill, './skills/setup/SKILL.md');

  const codex = JSON.parse(byPath.get('plugin/.codex-plugin/plugin.json').text);
  assert.equal(codex.skills, './skills/');
  assert.deepEqual(codex.interface.defaultPrompt, plugin.extensions['com.openai'].interface.defaultPrompt);

  const claude = JSON.parse(byPath.get('plugin/.claude-plugin/plugin.json').text);
  assert.match(claude.description, /Claude/);
  assert.match(claude.description, /^173 种/);

  const factoryMarket = JSON.parse(byPath.get('.factory-plugin/marketplace.json').text);
  assert.equal(factoryMarket.metadata.version, plugin.version);
  assert.equal(factoryMarket.plugins[0].source, './plugin');
  assert.match(factoryMarket.plugins[0].description, /^173 种/);

  const antigravity = JSON.parse(byPath.get('.antigravity-plugin/plugin.json').text);
  assert.equal(antigravity.displayName, 'wukong-animation · 代码动画');
  assert.ok(antigravity.skills.includes('plugin/skills/setup'));
  assert.doesNotMatch(antigravity.description, /仅|只支持/);

  const desktop = JSON.parse(byPath.get('.agents/plugins/marketplace.json').text);
  assert.doesNotMatch(desktop.interface.displayName, /七十二变/);
});

test('rendered manifest text is stable and parseable', async () => {
  const { renderManifests } = await import('../../tools/build-manifests.mjs');
  const first = renderManifests(ROOT);
  const second = renderManifests(ROOT);
  assert.deepEqual(first, second);
  for (const file of first) {
    assert.ok(file.text.endsWith('\n'));
    JSON.parse(file.text);
  }
  const count = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin/catalog.json'), 'utf8')).styles.length;
  const plugin = JSON.parse(first.find((f) => f.path === 'plugin/plugin.json').text);
  assert.match(plugin.description, new RegExp(`^${count} 种`));
});

test('canonical metadata is complete and generated files are current', async () => {
  const { checkManifests, renderManifests } = await import('../../tools/build-manifests.mjs');
  assert.deepEqual(checkManifests(ROOT), []);
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'distribution/plugin-meta.json'), 'utf8'));
  for (const key of ['name', 'version', 'description', 'shortDescription', 'longDescription', 'keywords', 'defaultPrompt']) assert.ok(meta[key], `canonical metadata 缺少 ${key}`);
  assert.match(meta.version, /^\d+\.\d+\.\d+$/);
  for (const file of renderManifests(ROOT)) {
    if (file.path === '.agents/plugins/marketplace.json') continue;
    assert.equal(file.data.version ?? file.data.metadata?.version, meta.version, `${file.path} 版本应来自 canonical metadata`);
    if (file.data.plugins?.[0]?.version) assert.equal(file.data.plugins[0].version, meta.version, `${file.path} 插件条目版本应一致`);
  }
});
