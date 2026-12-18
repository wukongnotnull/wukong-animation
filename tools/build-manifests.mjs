#!/usr/bin/env node
// 从 distribution/plugin-meta.json 生成各宿主插件清单，避免同一事实手写多份。
// 用法：node tools/build-manifests.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function formatJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function fillTemplates(value, vars) {
  if (typeof value === 'string') return value.replaceAll('{styleCount}', String(vars.styleCount));
  if (Array.isArray(value)) return value.map((x) => fillTemplates(x, vars));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, x]) => [k, fillTemplates(x, vars)]));
  return value;
}

function readJson(root, rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

export function renderManifests(root = ROOT, options = {}) {
  const source = readJson(root, 'distribution/plugin-meta.json');
  if (source.schemaVersion !== 1) throw new Error('distribution/plugin-meta.json: schemaVersion 必须是 1');
  const styleCount = options.styleCount ?? readJson(root, 'plugin/catalog.json').styles.length;
  const meta = fillTemplates(source, { styleCount });
  const interfaceInfo = {
    displayName: meta.displayName,
    shortDescription: meta.shortDescription,
    longDescription: meta.longDescription,
    developerName: meta.developerName,
    category: meta.category,
    defaultPrompt: meta.defaultPrompt,
  };
  const plugin = {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
    name: meta.name,
    version: meta.version,
    description: meta.description,
    author: meta.author,
    homepage: meta.homepage,
    repository: meta.repository,
    license: meta.license,
    keywords: meta.keywords,
    extensions: {
      'com.openai': {
        onboardingSkill: meta.onboardingSkill,
        interface: interfaceInfo,
      },
    },
  };
  const codex = {
    name: meta.name,
    version: meta.version,
    description: meta.description,
    author: meta.author,
    license: meta.license,
    skills: './skills/',
    interface: interfaceInfo,
    extensions: {
      'com.openai': {
        onboardingSkill: meta.onboardingSkill,
      },
    },
  };
  const claude = {
    name: meta.name,
    version: meta.version,
    description: meta.claudeDescription,
    author: meta.author,
    license: meta.license,
    keywords: meta.keywords,
  };
  const native = {
    name: meta.name,
    version: meta.version,
    description: meta.description,
    author: meta.author,
    homepage: meta.homepage,
    repository: meta.repository,
    license: meta.license,
    keywords: meta.keywords,
  };
  const claudeMarket = {
    name: meta.name,
    owner: meta.author,
    metadata: {
      description: meta.marketplaceDescription,
      version: meta.version,
    },
    plugins: [{
      name: meta.name,
      source: './plugin',
      description: meta.claudeMarketplaceDescription,
      version: meta.version,
      category: 'creative',
      keywords: meta.keywords,
    }],
  };
  const factoryMarket = {
    name: meta.name,
    description: meta.marketplaceDescription,
    owner: meta.author,
    metadata: { version: meta.version },
    plugins: [{
      name: meta.name,
      source: './plugin',
      description: meta.description,
      version: meta.version,
      category: 'creative',
      keywords: meta.keywords,
    }],
  };
  const antigravity = {
    $schema: meta.antigravity.schema,
    name: meta.name,
    displayName: meta.displayName,
    version: meta.version,
    description: meta.description,
    skills: meta.antigravity.skills,
    suggestedPrompts: meta.antigravity.suggestedPrompts,
    author: {
      name: meta.author.name,
      url: meta.homepage,
    },
    homepage: meta.homepage,
    repository: meta.repository,
    license: meta.license,
    keywords: meta.keywords,
  };
  const desktopMarket = {
    name: meta.name,
    interface: { displayName: meta.displayName },
    plugins: [{
      name: meta.name,
      source: {
        source: 'local',
        path: './plugin',
      },
      policy: {
        installation: 'AVAILABLE',
        authentication: 'ON_INSTALL',
      },
      category: meta.category,
    }],
  };
  return [
    ['plugin/plugin.json', plugin],
    ['plugin/.codex-plugin/plugin.json', codex],
    ['plugin/.claude-plugin/plugin.json', claude],
    ['plugin/.devin-plugin/plugin.json', native],
    ['plugin/.factory-plugin/plugin.json', native],
    ['.claude-plugin/marketplace.json', claudeMarket],
    ['.factory-plugin/marketplace.json', factoryMarket],
    ['.antigravity-plugin/plugin.json', antigravity],
    ['.agents/plugins/marketplace.json', desktopMarket],
  ].map(([rel, data]) => ({ path: rel, data, text: formatJson(data) }));
}

export function checkManifests(root = ROOT) {
  const stale = [];
  for (const file of renderManifests(root)) {
    const target = path.join(root, file.path);
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== file.text) stale.push(file.path);
  }
  return stale;
}

export function writeManifests(root = ROOT) {
  for (const file of renderManifests(root)) {
    const target = path.join(root, file.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file.text);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  if (process.argv.includes('--check')) {
    const stale = checkManifests(ROOT);
    if (stale.length) {
      console.error(`插件清单不是最新：\n${stale.map((x) => `- ${x}`).join('\n')}\n运行 node tools/build-manifests.mjs 重新生成`);
      process.exit(1);
    }
    console.log('✓ 插件清单与 canonical metadata 一致');
  } else {
    writeManifests(ROOT);
    console.log('✓ 已生成插件清单');
  }
}
