// soundtrack 内容寻址缓存（issue #209）：含 audio.build 的影片，输入未变时第二次
// mixSoundtrack 必须复用而非重混；build 脚本或输入变化时必须重混。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../../plugin/engine/core/state.mjs';
import { hasFfmpeg } from '../../plugin/engine/core/ffmpeg.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const opts = { skip: hasFfmpeg() ? false : '需要 ffmpeg' };

const BUILD = `export default async function ({ synth, duration, outDir }) {
  const bgm = synth.buffer(duration);
  synth.bed(bgm, { gain: 0.5 });
  return [{ file: synth.writeWav(bgm, outDir + '/bgm.wav'), start: 0, gain: -6 }];
}
`;

function makeFilm() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-stcache-'));
  initializeProduction(dir);
  fs.mkdirSync(path.join(dir, 'audio'));
  fs.writeFileSync(path.join(dir, 'audio', 'build.mjs'), BUILD);
  const film = {
    title: 'stcache', style: 'ink-wash', size: [320, 180], fps: 30, seed: 1,
    shots: [{ id: 's01', file: 's01.js', duration: 4 }],
    audio: { build: 'audio/build.mjs', voice_source: 'none', voices: [] },
  };
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
  return dir;
}

const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wka-home-'));
const wka = (h, ...args) => spawnSync(process.execPath, [WKA, ...args], { encoding: 'utf8', env: { ...process.env, WUKONG_ANIMATION_HOME: h, WKA_NO_FONT_DOWNLOAD: '1' } });

test('soundtrack 缓存：输入未变第二次复用，build 脚本改动后重混', opts, () => {
  const dir = makeFilm();
  const h = home();
  const r1 = wka(h, 'soundtrack', dir);
  assert.equal(r1.status, 0, r1.stderr);
  assert.match(r1.stdout, /混音完成/, '首次应实际混音');

  const r2 = wka(h, 'soundtrack', dir);
  assert.equal(r2.status, 0, r2.stderr);
  assert.match(r2.stdout, /复用完成产物/, '输入未变，第二次必须复用而非重混');
  assert.doesNotMatch(r2.stdout, /混音完成（/, '复用时不得重混');

  // build 脚本改动 → 必须重混（内容寻址：脚本本身进签名）
  fs.writeFileSync(path.join(dir, 'audio', 'build.mjs'), BUILD.replace('gain: 0.5', 'gain: 0.4'));
  const r3 = wka(h, 'soundtrack', dir);
  assert.equal(r3.status, 0, r3.stderr);
  assert.match(r3.stdout, /混音完成/, 'build 脚本改动后必须重混');

  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(h, { recursive: true, force: true });
});
