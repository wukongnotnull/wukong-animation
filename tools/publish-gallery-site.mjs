#!/usr/bin/env node
// 把 dist/gallery-site/（node tools/build-gallery-site.mjs 生成）提交到 gh-pages 分支并推送。
// gh-pages 是生成分支，只由本工具写入；普通推送，不强推。
// 用法：node tools/publish-gallery-site.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { siteFiles, siteProblems } from './gallery-site.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist/gallery-site');
const BRANCH = 'gh-pages';

const files = fs.existsSync(SITE) ? siteFiles(SITE) : [];
const problems = files.some((f) => f.name.endsWith('.mp4')) ? siteProblems(files) : ['dist/gallery-site 里没有视频，先运行 node tools/build-gallery-site.mjs'];
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
const url = git(ROOT, 'remote', 'get-url', 'origin');
const source = git(ROOT, 'rev-parse', '--short', 'origin/main');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gallery-site-'));
if (spawnSync('git', ['ls-remote', '--exit-code', '--heads', url, BRANCH]).status === 0) {
  git(ROOT, 'clone', '--quiet', '--depth', '1', '--branch', BRANCH, url, tmp);
} else {
  git(tmp, 'init', '--quiet', `--initial-branch=${BRANCH}`);
  git(tmp, 'remote', 'add', 'origin', url);
}
for (const f of fs.readdirSync(tmp)) if (f !== '.git') fs.rmSync(path.join(tmp, f), { recursive: true });
fs.cpSync(SITE, tmp, { recursive: true });
git(tmp, 'add', '-A');
if (!git(tmp, 'status', '--porcelain')) {
  console.log('画廊页没有变化，不用发布');
} else {
  git(tmp, 'commit', '--quiet', '-m', `示范片画廊页（main ${source}）`);
  execFileSync('git', ['-c', 'http.postBuffer=1073741824', 'push', 'origin', BRANCH], { cwd: tmp, stdio: 'inherit' });
  console.log(`已发布 ${files.filter((f) => f.name.endsWith('.mp4')).length} 支视频到 ${BRANCH}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
