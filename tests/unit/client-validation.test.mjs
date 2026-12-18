import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function validMatrix() {
  return {
    schemaVersion: 1,
    updatedAt: '2026-12-18',
    steps: ['discovery', 'environment', 'render', 'mediaOpen'],
    evidence: {
      'ev-1': {
        checkedAt: '2026-12-18',
        platform: 'macOS 27.0 / arm64',
        clientVersion: 'Example CLI 1.0',
        pluginVersion: '0.33.0',
        sourceCommit: 'a'.repeat(40),
        method: 'test probe',
        artifact: 'docs/example.md',
        result: 'passed',
        steps: ['discovery'],
      },
    },
    clients: [{
      surfaceId: 'example-portable',
      familyId: 'codex',
      label: 'Example',
      channel: 'portable',
      tier: 1,
      steps: {
        discovery: { status: 'verified', evidence: 'ev-1' },
        environment: { status: 'untested' },
        render: { status: 'untested' },
        mediaOpen: { status: 'untested' },
      },
    }],
  };
}

test('client validation matrix accepts a consistent matrix', async () => {
  const { validateClientValidation } = await import('../../tools/build-client-matrix.mjs');
  assert.deepEqual(validateClientValidation(validMatrix(), { pluginVersion: '0.33.0' }), []);
});

test('old plugin evidence cannot count as current verified', async () => {
  const { validateClientValidation } = await import('../../tools/build-client-matrix.mjs');
  const matrix = validMatrix();
  matrix.evidence['ev-1'].pluginVersion = '0.15.0';
  const errors = validateClientValidation(matrix, { pluginVersion: '0.33.0' });
  assert.ok(errors.some((e) => /0\.15\.0.*0\.33\.0|旧版本|stale/.test(e)), errors.join('\n'));
});

test('client validation matrix requires evidence and known statuses', async () => {
  const { validateClientValidation } = await import('../../tools/build-client-matrix.mjs');
  const missing = validMatrix();
  missing.clients[0].steps.discovery = { status: 'stale' };
  assert.ok(validateClientValidation(missing, { pluginVersion: '0.33.0' }).some((e) => /evidence/.test(e)));
  const unknown = validMatrix();
  unknown.clients[0].steps.discovery = { status: 'passed' };
  assert.ok(validateClientValidation(unknown, { pluginVersion: '0.33.0' }).some((e) => /status/.test(e)));
  const wrongStep = validMatrix();
  wrongStep.evidence['ev-1'].steps = ['environment'];
  assert.ok(validateClientValidation(wrongStep, { pluginVersion: '0.33.0' }).some((e) => /discovery/.test(e)));
});

test('repository matrix is valid, separates contract support from real verification, and renders current markdown', async () => {
  const { validateClientValidation, renderClientSupport, checkClientSupport } = await import('../../tools/build-client-matrix.mjs');
  const matrix = JSON.parse(fs.readFileSync(path.join(ROOT, 'distribution/client-validation.json'), 'utf8'));
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'distribution/plugin-meta.json'), 'utf8'));
  assert.deepEqual(validateClientValidation(matrix, { pluginVersion: meta.version }), []);
  for (const surface of ['claude-code-native', 'codex-portable', 'devin-native', 'cascade-portable', 'cursor-portable', 'chatgpt-local-native']) {
    assert.ok(matrix.clients.some((c) => c.surfaceId === surface), `缺少 ${surface}`);
  }
  const codex = matrix.clients.find((c) => c.surfaceId === 'codex-portable');
  assert.equal(codex.steps.discovery.status, 'stale', '旧 Codex 证据不能冒充当前版本 verified');
  for (const client of matrix.clients.filter((c) => c.steps.discovery.status === 'verified')) {
    assert.doesNotMatch(client.notes || '', /发现[^。]*未验证/, `${client.surfaceId} 的备注不能一边说 discovery verified 一边说发现未验证`);
    assert.match(client.notes || '', /模型会话/, `${client.surfaceId} 应说明尚未验证模型会话触发`);
  }
  const markdown = renderClientSupport(matrix);
  assert.match(markdown, /安装契约/);
  assert.match(markdown, /真实客户端验证/);
  assert.match(markdown, /stale/);
  assert.deepEqual(checkClientSupport(ROOT), []);
});
