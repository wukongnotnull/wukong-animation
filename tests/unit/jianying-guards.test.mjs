import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { freeDraftName, jianyingProcesses, jianyingRunning, quitJianying, reopenJianying } from '../../plugin/engine/exporters/jianying/guards.mjs';

const root = (...taken) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-jyname-'));
  for (const n of taken) fs.mkdirSync(path.join(dir, n));
  return dir;
};

test('a free name is used as it is', () => {
  assert.equal(freeDraftName(root(), '春晓'), '春晓');
});

test('a taken name gets _v2, then _v3', () => {
  assert.equal(freeDraftName(root('春晓'), '春晓'), '春晓_v2');
  assert.equal(freeDraftName(root('春晓', '春晓_v2'), '春晓'), '春晓_v3');
});

test('the first free version is used, even when a later one exists', () => {
  assert.equal(freeDraftName(root('春晓', '春晓_v3'), '春晓'), '春晓_v2');
});

test('every version up to _v99 taken is an error', () => {
  const dir = root('春晓', ...Array.from({ length: 98 }, (_, i) => `春晓_v${i + 2}`));
  assert.throws(() => freeDraftName(dir, '春晓'), /99 份《春晓》/);
});

test('jianyingRunning follows WKA_JIANYING_PROCESS', () => {
  const old = process.env.WKA_JIANYING_PROCESS;
  try {
    process.env.WKA_JIANYING_PROCESS = path.basename(process.execPath);
    assert.equal(jianyingRunning(), ['darwin', 'linux'].includes(process.platform));
    process.env.WKA_JIANYING_PROCESS = 'wka-no-such-process';
    assert.equal(jianyingRunning(), false);
  } finally {
    if (old === undefined) delete process.env.WKA_JIANYING_PROCESS;
    else process.env.WKA_JIANYING_PROCESS = old;
  }
});

test('an explicit process override also exercises the real Linux process guard', {skip: !['darwin', 'linux'].includes(process.platform) ? '需要 POSIX pgrep' : false}, () => {
  const platform = Object.getOwnPropertyDescriptor(process, 'platform'), old = process.env.WKA_JIANYING_PROCESS;
  try {
    Object.defineProperty(process, 'platform', { ...platform, value: 'linux' });
    delete process.env.WKA_JIANYING_PROCESS;
    assert.equal(jianyingRunning(), false, 'Linux does not assume a default desktop editor');
    process.env.WKA_JIANYING_PROCESS = path.basename(process.execPath);
    assert.equal(jianyingRunning(), true, 'explicit name is checked through real pgrep');
  } finally {
    Object.defineProperty(process, 'platform', platform);
    if (old === undefined) delete process.env.WKA_JIANYING_PROCESS;
    else process.env.WKA_JIANYING_PROCESS = old;
  }
});

test('jianyingProcesses lists exact main-process PIDs only', () => {
  const old = process.env.WKA_JIANYING_PROCESS;
  try {
    process.env.WKA_JIANYING_PROCESS = path.basename(process.execPath);
    if (['darwin', 'linux'].includes(process.platform)) assert.ok(jianyingProcesses().every(Number.isInteger) && jianyingProcesses().length > 0);
    process.env.WKA_JIANYING_PROCESS = path.basename(process.execPath).slice(0, -1);
    assert.deepEqual(jianyingProcesses(), []);
  } finally { if (old === undefined) delete process.env.WKA_JIANYING_PROCESS; else process.env.WKA_JIANYING_PROCESS = old; }
});

function fakeMac(t, env = {}) {
  const platform = Object.getOwnPropertyDescriptor(process, 'platform'), saved = {};
  for (const key of ['WKA_JIANYING_PROCESS', 'WKA_JIANYING_AUTO_QUIT']) { saved[key] = process.env[key]; delete process.env[key]; }
  Object.assign(process.env, env);
  Object.defineProperty(process, 'platform', { value: 'darwin' });
  t.after(() => {
    Object.defineProperty(process, 'platform', platform);
    for (const [key, value] of Object.entries(saved)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  });
}

test('quitJianying returns once 剪映 exits after the normal quit request', t => {
  fakeMac(t);
  const calls = [], killed = [], states = [[11, 12], [12], []];
  const quit = quitJianying({ run: (cmd, args) => { calls.push([cmd, ...args]); return { status: 0 }; }, processes: () => states.shift() ?? [], kill: pid => killed.push(pid), sleep: () => {} });
  assert.equal(quit, true);
  assert.deepEqual(calls, [['osascript', '-e', 'tell application id "com.lemon.lvpro" to quit']]);
  assert.deepEqual(killed, []);
});

test('quitJianying sends SIGTERM when 剪映 ignores the quit request', t => {
  fakeMac(t);
  const killed = [];
  let alive = [11, 12];
  const quit = quitJianying({ run: () => ({ status: 0 }), processes: () => alive, kill: pid => { killed.push(pid); alive = []; }, sleep: () => {} });
  assert.equal(quit, true);
  assert.deepEqual(killed, [11, 12]);
});

test('quitJianying gives up when 剪映 survives SIGTERM', t => {
  fakeMac(t);
  const killed = [];
  const quit = quitJianying({ run: () => ({ status: 0 }), processes: () => [11], kill: pid => killed.push(pid), sleep: () => {}, timeoutMs: 1500 });
  assert.equal(quit, false);
  assert.deepEqual(killed, [11], '只发一次 SIGTERM，不升级');
});

test('quitJianying does nothing when disabled, when the process name is overridden, or off macOS', t => {
  const run = () => { throw new Error('不应调用'); };
  fakeMac(t, { WKA_JIANYING_AUTO_QUIT: '0' });
  assert.equal(quitJianying({ run, processes: () => [11], sleep: () => {} }), false);
  delete process.env.WKA_JIANYING_AUTO_QUIT;
  process.env.WKA_JIANYING_PROCESS = 'something-else';
  assert.equal(quitJianying({ run, processes: () => [11], sleep: () => {} }), false);
  delete process.env.WKA_JIANYING_PROCESS;
  Object.defineProperty(process, 'platform', { value: 'linux' });
  assert.equal(quitJianying({ run, processes: () => [11], sleep: () => {} }), false);
});

test('reopenJianying opens the app by bundle id', () => {
  const calls = [];
  reopenJianying({ run: (cmd, args) => { calls.push([cmd, ...args]); return { status: 0 }; } });
  assert.deepEqual(calls, [['open', '-b', 'com.lemon.lvpro']]);
});
