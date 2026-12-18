#!/usr/bin/env node
// 校验真实客户端验证矩阵并生成 docs/client-support.md。
// 用法：node tools/build-client-matrix.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATUSES = new Set(['verified', 'stale', 'failed', 'untested', 'unsupported']);
const RESULTS = new Set(['passed', 'failed']);
const REQUIRED_STEPS = ['discovery', 'environment', 'render', 'mediaOpen'];
const STEP_LABELS = {
  discovery: '发现 skill',
  environment: '环境检查',
  render: '最小渲染',
  mediaOpen: '媒体打开',
};

const readJson = (root, rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const esc = (value) => String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', '<br>');

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateClientValidation(matrix, { pluginVersion } = {}) {
  const errors = [];
  if (matrix?.schemaVersion !== 1) errors.push('schemaVersion 必须是 1');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matrix?.updatedAt || '')) errors.push('updatedAt 必须是 YYYY-MM-DD');
  if (JSON.stringify(matrix?.steps) !== JSON.stringify(REQUIRED_STEPS)) errors.push(`steps 必须依次为 ${REQUIRED_STEPS.join(', ')}`);
  const evidence = matrix?.evidence;
  if (!evidence || typeof evidence !== 'object' || Array.isArray(evidence)) errors.push('evidence 必须是对象');
  for (const [id, item] of Object.entries(evidence || {})) {
    for (const key of ['checkedAt', 'platform', 'clientVersion', 'pluginVersion', 'sourceCommit', 'method', 'artifact', 'result']) {
      if (!nonEmpty(item?.[key])) errors.push(`evidence ${id}: 缺少 ${key}`);
    }
    if (item?.pluginVersion && !/^\d+\.\d+\.\d+$/.test(item.pluginVersion)) errors.push(`evidence ${id}: pluginVersion 格式无效`);
    if (item?.sourceCommit && !/^[0-9a-f]{40}$/.test(item.sourceCommit)) errors.push(`evidence ${id}: sourceCommit 必须是完整 commit hash`);
    if (!RESULTS.has(item?.result)) errors.push(`evidence ${id}: result 必须是 passed/failed`);
    if (!Array.isArray(item?.steps) || !item.steps.length) errors.push(`evidence ${id}: steps 必须非空`);
    for (const step of item?.steps || []) if (!REQUIRED_STEPS.includes(step)) errors.push(`evidence ${id}: 未知步骤 ${step}`);
  }
  if (!Array.isArray(matrix?.clients) || !matrix.clients.length) errors.push('clients 必须非空');
  const surfaces = new Set();
  for (const client of matrix?.clients || []) {
    const label = client?.surfaceId || '(缺少 surfaceId)';
    for (const key of ['surfaceId', 'familyId', 'label', 'channel']) if (!nonEmpty(client?.[key])) errors.push(`${label}: 缺少 ${key}`);
    if (surfaces.has(client?.surfaceId)) errors.push(`${label}: surfaceId 重复`);
    surfaces.add(client?.surfaceId);
    if (!['native', 'portable'].includes(client?.channel)) errors.push(`${label}: channel 必须是 native/portable`);
    if (!Number.isInteger(client?.tier) || client.tier < 1) errors.push(`${label}: tier 必须是正整数`);
    for (const step of REQUIRED_STEPS) {
      const state = client?.steps?.[step];
      const where = `${label}.${step}`;
      if (!state || typeof state !== 'object') {
        errors.push(`${where}: 缺少状态`);
        continue;
      }
      if (!STATUSES.has(state.status)) {
        errors.push(`${where}: status 必须是 ${[...STATUSES].join('/')}`);
        continue;
      }
      if (['untested', 'unsupported'].includes(state.status)) {
        if (state.evidence) errors.push(`${where}: ${state.status} 不应引用 evidence`);
        if (state.status === 'unsupported' && !nonEmpty(state.reason)) errors.push(`${where}: unsupported 需要 reason`);
        continue;
      }
      if (!nonEmpty(state.evidence)) {
        errors.push(`${where}: ${state.status} 需要 evidence`);
        continue;
      }
      const item = evidence?.[state.evidence];
      if (!item) {
        errors.push(`${where}: evidence ${state.evidence} 不存在`);
        continue;
      }
      if (!item.steps?.includes(step)) errors.push(`${where}: evidence ${state.evidence} 不覆盖 ${step}`);
      if (state.status === 'failed' && item.result !== 'failed') errors.push(`${where}: failed 状态必须引用 failed evidence`);
      if (['verified', 'stale'].includes(state.status) && item.result !== 'passed') errors.push(`${where}: ${state.status} 状态必须引用 passed evidence`);
      if (state.status === 'verified' && pluginVersion && item.pluginVersion !== pluginVersion) {
        errors.push(`${where}: evidence 插件版本 ${item.pluginVersion} 不是当前版本 ${pluginVersion}，应记为 stale`);
      }
    }
  }
  return errors;
}

function statusText(state) {
  if (!state) return 'untested';
  return state.evidence ? `${state.status} (${state.evidence})` : state.status;
}

export function renderClientSupport(matrix) {
  const lines = [
    '# 客户端支持矩阵',
    '',
    '> 本文件由 `tools/build-client-matrix.mjs` 从 `distribution/client-validation.json` 生成，请勿手改。',
    '',
    `更新日期：${matrix.updatedAt}`,
    '',
    '这张表区分**安装契约**和**真实客户端验证**。安装契约只证明文件能按约定复制、升级、卸载；真实客户端验证要求证据覆盖发现 skill、环境检查、最小渲染和媒体打开。`stale` 表示曾经通过，但证据属于旧插件版本或旧源码，不能当作当前版本已通过。',
    '',
    '| 状态 | 含义 |',
    '| --- | --- |',
    '| verified | 当前插件版本已有通过证据 |',
    '| stale | 旧插件版本或旧源码有通过证据，当前版本需重验 |',
    '| failed | 有明确失败证据 |',
    '| untested | 未验证 |',
    '| unsupported | 该表面/步骤明确不适用或不可用 |',
    '',
    '| 表面 | 渠道 | 优先级 | 发现 skill | 环境检查 | 最小渲染 | 媒体打开 | 备注 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  const clients = [...matrix.clients].sort((a, b) => a.tier - b.tier || a.surfaceId.localeCompare(b.surfaceId));
  for (const client of clients) {
    lines.push(`| ${esc(client.label)} | ${esc(client.channel)} | ${client.tier} | ${esc(statusText(client.steps.discovery))} | ${esc(statusText(client.steps.environment))} | ${esc(statusText(client.steps.render))} | ${esc(statusText(client.steps.mediaOpen))} | ${esc(client.notes || '')} |`);
  }
  lines.push('', '## 证据', '', '| ID | 日期 | 客户端 | 插件版本 | commit | 方法 | 材料 |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const [id, item] of Object.entries(matrix.evidence)) {
    lines.push(`| ${esc(id)} | ${esc(item.checkedAt)} | ${esc(item.clientVersion)} | ${esc(item.pluginVersion)} | \`${esc(item.sourceCommit.slice(0, 7))}\` | ${esc(item.method)} | ${esc(item.artifact)} |`);
  }
  lines.push('', '## 验证协议', '', '新增证据时，先记录客户端版本、平台、插件版本、源码 commit、操作方法和 artifact/report 路径，再把对应步骤改为 verified/stale/failed。不得把目录安装契约、模型口头声明或旧版本结果写成当前版本 verified。媒体打开必须实际打开视频或剪映草稿；只生成文件不算通过。', '');
  return lines.join('\n');
}

export function loadMatrix(root = ROOT) {
  return readJson(root, 'distribution/client-validation.json');
}

export function clientSupportText(root = ROOT) {
  const matrix = loadMatrix(root);
  const pluginVersion = readJson(root, 'distribution/plugin-meta.json').version;
  const errors = validateClientValidation(matrix, { pluginVersion });
  if (errors.length) throw new Error(`客户端验证矩阵无效：\n${errors.map((e) => `- ${e}`).join('\n')}`);
  return renderClientSupport(matrix);
}

export function checkClientSupport(root = ROOT) {
  const target = path.join(root, 'docs/client-support.md');
  const expected = clientSupportText(root);
  return !fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== expected ? ['docs/client-support.md'] : [];
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  try {
    const text = clientSupportText(ROOT);
    const target = path.join(ROOT, 'docs/client-support.md');
    if (process.argv.includes('--check')) {
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== text) {
        console.error('docs/client-support.md 不是最新，请运行 node tools/build-client-matrix.mjs');
        process.exit(1);
      }
      console.log('✓ 客户端支持矩阵是最新');
    } else {
      fs.writeFileSync(target, text);
      console.log('✓ 已生成 docs/client-support.md');
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
