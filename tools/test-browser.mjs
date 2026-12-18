#!/usr/bin/env node
// 工作台浏览器验证入口：启动隔离夹具，运行 tests/browser/ 下的真实浏览器断言。
// 用法：npm run test:browser
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BROWSER_TESTS = path.join(ROOT, 'tests/browser');
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-browser-tests-'));
const children = new Set();
let failed = false;

function waitExit(child, label) {
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      children.delete(child);
      if (code === 0) resolve();
      else reject(new Error(`${label} 退出失败：code=${code} signal=${signal || 'none'}`));
    });
  });
}

function run(script, args, label) {
  const child = spawn(process.execPath, [path.join(BROWSER_TESTS, script), ...args], {
    cwd: ROOT,
    env: { ...process.env },
    stdio: 'inherit',
  });
  children.add(child);
  return waitExit(child, label);
}

async function startSearchFixture() {
  const child = spawn(process.execPath, [path.join(BROWSER_TESTS, 'workbench-search-server.mjs'), '0'], {
    cwd: ROOT,
    env: { ...process.env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.add(child);
  let stdout = '';
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const url = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`工作台搜索夹具启动超时${stderr ? `：${stderr.trim()}` : ''}`)), 15000);
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      const match = stdout.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (match) {
        clearTimeout(timeout);
        resolve(match[0]);
      }
    });
    child.once('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`工作台搜索夹具提前退出：code=${code}${stderr ? `：${stderr.trim()}` : ''}`));
    });
  });
  return { child, url, stderr: () => stderr };
}

async function stopFixture(child) {
  if (!children.has(child)) return;
  const done = new Promise((resolve) => child.once('exit', () => {
    children.delete(child);
    resolve();
  }));
  child.kill('SIGTERM');
  const timeout = new Promise((resolve) => setTimeout(resolve, 5000));
  await Promise.race([done, timeout]);
  if (children.has(child)) {
    child.kill('SIGKILL');
    await done;
  }
}

let fixture = null;
try {
  fixture = await startSearchFixture();
  await run('workbench-search.mjs', [fixture.url, path.join(output, 'search')], '工作台搜索浏览器验证');
  await stopFixture(fixture.child);
  fixture = null;

  // 搜索验证会留下自己的界面状态；全屏验证使用一份新的夹具，保持各项测试相互独立。
  fixture = await startSearchFixture();
  await run('workbench-fullscreen.mjs', [fixture.url, path.join(output, 'fullscreen')], '工作台全屏浏览器验证');
  await stopFixture(fixture.child);
  fixture = null;

  await run('workbench-preview-width.mjs', [path.join(output, 'preview-width.png')], '工作台预览宽度浏览器验证');
  console.log('✓ 浏览器工作台验证通过：搜索、全屏、预览宽度');
} catch (error) {
  failed = true;
  console.error(`✗ ${error.message}`);
  process.exitCode = 1;
} finally {
  if (fixture) await stopFixture(fixture.child);
  for (const child of [...children]) child.kill('SIGKILL');
  if (failed) console.error(`浏览器验证输出保留在 ${output}`);
  else fs.rmSync(output, { recursive: true, force: true });
}
