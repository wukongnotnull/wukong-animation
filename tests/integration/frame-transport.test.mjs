import { initializeProduction } from '../../plugin/engine/core/state.mjs';
// 需要 playwright 的 Chromium + ffmpeg（wka setup）；缺依赖时整组跳过。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check } from '../../plugin/engine/pipelines/browser/index.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const ready = (await check()).ok;
const opts = { skip: ready ? false : 'browser 管线依赖未安装（运行 wka setup）', timeout: 120_000 };

function fixture() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-frame-home-'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-frame-film-'));
  fs.mkdirSync(path.join(home, 'styles', 'frame-profile-test'), { recursive: true });
  fs.writeFileSync(path.join(home, 'styles', 'frame-profile-test', 'style.json'), JSON.stringify({
    id: 'frame-profile-test', name: '帧测量', category: 'xinxi', order: 999, engine: '>=0.1.0',
    pipeline: 'browser', kits: {}, fps: 30, keywords: ['test'],
  }));
  initializeProduction(dir);
  fs.mkdirSync(path.join(dir, 'shots'));
  fs.writeFileSync(path.join(dir, 'shots/s01.js'), `wk.shot({render(ctx,t,s){
    ctx.fillStyle='#111827';ctx.fillRect(0,0,s.W,s.H);
    ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W,20,20,20);
  }});`);
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({
    title: 'frame-profile', style: 'frame-profile-test', size: [320, 180], fps: 10, seed: 1,
    audio: { voice_source: 'none' },
    shots: [{ id: 's01', file: 'shots/s01.js', duration: 0.4 }],
  }));
  return { home, dir };
}

function segmentBytes(dir) {
  const root = path.join(dir, '.cache', '16x9', 'segments');
  return fs.readdirSync(root).filter((f) => f.endsWith('.mp4')).sort().map((f) => fs.readFileSync(path.join(root, f)));
}

test('browser 管线默认关闭帧测量，开启后写出分解指标', opts, async t => {
  const measured = fixture();
  const normalFixture = fixture();
  t.after(() => {
    for (const dir of [measured.home, measured.dir, normalFixture.home, normalFixture.dir]) fs.rmSync(dir, { recursive: true, force: true });
  });
  const run = ({ home, dir }, env) => spawnSync(process.execPath, [WKA, 'render', dir, '--proxy'], {
    encoding: 'utf8',
    env: { ...process.env, WUKONG_ANIMATION_HOME: home, WKA_NO_FONT_DOWNLOAD: '1', WKA_WORKERS: '1', WKA_WEBCODECS: '0', ...env },
  });

  const profile = path.join(measured.dir, 'frame-profile.json');
  const withProfile = run(measured, { WKA_FRAME_PROFILE: profile });
  assert.equal(withProfile.status, 0, withProfile.stderr);
  assert.equal(fs.existsSync(profile), true, '设置 WKA_FRAME_PROFILE 后应写出 profile');
  const data = JSON.parse(fs.readFileSync(profile, 'utf8'));
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.shots.length, 1);
  assert.equal(data.shots[0].shotId, 's01');
  assert.equal(data.shots[0].frames, 4);
  for (const key of ['evaluateMs', 'renderMs', 'grabMs', 'transportMs', 'decodeMs', 'ffmpegWriteMs', 'ffmpegEndMs']) {
    assert.ok(Number.isFinite(data.shots[0].totals[key]), `缺少 ${key}`);
    assert.ok(data.shots[0].totals[key] >= 0, `${key} 不能为负`);
  }
  assert.ok(data.shots[0].totals.evaluateMs >= data.shots[0].totals.renderMs, 'evaluate 总耗时应覆盖浏览器内绘制');
  assert.ok(data.shots[0].wallMs >= data.shots[0].totals.ffmpegWriteMs, 'wallMs 应覆盖逐帧写入');
  assert.equal(data.shots[0].frameBytes.length, 4);
  assert.ok(data.shots[0].frameBytes.every((n) => n > 0));
  assert.ok(fs.existsSync(path.join(measured.dir, '.cache', '16x9', 'segments')), '渲染仍应成功');

  const normalProfile = path.join(normalFixture.dir, 'frame-profile.json');
  const normal = run(normalFixture, {});
  assert.equal(normal.status, 0, normal.stderr);
  assert.equal(fs.existsSync(normalProfile), false, '默认不应写出 profile');
  assert.deepEqual(segmentBytes(normalFixture.dir), segmentBytes(measured.dir), 'profiling 不应改变输出字节');
});
