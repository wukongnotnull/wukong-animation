// 配乐节拍网格、同步点与本地节拍检测（纯计算，不读写文件）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beatGrid, musicCues, detectGrid, validateMusicGrid } from '../../plugin/engine/audio/music-beats.mjs';

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);

test('恒定速度：拍与小节按 BPM、拍号和起拍位置排布，不超过时长', () => {
  const { beats, bars } = beatGrid({ bpm: 120, meter: [4, 4], offset: 0.25, duration: 4 });
  assert.equal(beats.length, 8);
  close(beats[0], 0.25); close(beats[1], 0.75); close(beats.at(-1), 3.75);
  assert.deepEqual(bars.map(b => +b.toFixed(3)), [0.25, 2.25]);
});

test('分段变速：每段从自己的强拍重新起拍，拍号可不同', () => {
  const { beats, bars } = beatGrid({ offset: 0, duration: 6, tempo: [{ from: 0, bpm: 60, meter: [4, 4] }, { from: 4, bpm: 120, meter: [3, 4] }] });
  assert.deepEqual(beats.map(b => +b.toFixed(3)), [0, 1, 2, 3, 4, 4.5, 5, 5.5]);
  assert.deepEqual(bars.map(b => +b.toFixed(3)), [0, 4, 5.5]);
});

test('同步点：拍和小节出点是下一拍/下一小节，段落取起止，重音点入出相同', () => {
  const map = { duration: 4, beats: [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75], bars: [0.25, 2.25],
    sections: [{ name: 'intro', start: 0, end: 2.25 }, { name: 'chorus', start: 2.25, end: 4 }], hits: [{ name: 'drop', at: 2.25 }] };
  const cues = musicCues(map);
  assert.deepEqual(cues['beat:1'], [0.25, 0.75]);
  assert.deepEqual(cues['beat:8'], [3.75, 4]);
  assert.deepEqual(cues['bar:1'], [0.25, 2.25]);
  assert.deepEqual(cues['bar:2'], [2.25, 4]);
  assert.deepEqual(cues['section:chorus'], [2.25, 4]);
  assert.deepEqual(cues['hit:drop'], [2.25, 2.25]);
  assert.equal(Object.keys(cues).filter(k => k.startsWith('beat:')).length, 8);
});

test('校验拒绝越界、非递增和重名的段落与重音点', () => {
  assert.deepEqual(validateMusicGrid({ bpm: 120, meter: [4, 4], offset: 0, sections: [{ name: 'a', start: 0, end: 2 }], hits: [{ name: 'x', at: 1 }] }, 4), []);
  assert.match(validateMusicGrid({ bpm: 0 }, 4).join(), /bpm/);
  assert.match(validateMusicGrid({ bpm: 120, offset: 5 }, 4).join(), /offset/);
  assert.match(validateMusicGrid({ bpm: 120, sections: [{ name: 'a', start: 2, end: 1 }] }, 4).join(), /段落/);
  assert.match(validateMusicGrid({ bpm: 120, hits: [{ name: 'x', at: 1 }, { name: 'x', at: 2 }] }, 4).join(), /重名/);
  assert.match(validateMusicGrid({ bpm: 120, hits: [{ name: 'Bad Name', at: 1 }] }, 4).join(), /名称/);
  assert.match(validateMusicGrid({ tempo: [{ from: 2, bpm: 90 }, { from: 1, bpm: 100 }] }, 4).join(), /速度段/);
});

/** 合成节拍音轨：每拍一个短促的打击，强拍更响。 */
function clickTrack({ bpm, offset, seconds, rate = 11025 }) {
  const out = new Float32Array(Math.round(seconds * rate)), period = 60 / bpm;
  for (let k = 0, t = offset; t < seconds; k++, t = offset + k * period) {
    const start = Math.round(t * rate), amp = k % 4 === 0 ? 1 : 0.55;
    for (let i = 0; i < rate * 0.04 && start + i < out.length; i++) out[start + i] += amp * Math.sin(2 * Math.PI * 900 * i / rate) * Math.exp(-i / (rate * 0.008));
  }
  return out;
}

for (const [bpm, offset] of [[120, 0.25], [96, 0.6], [140, 0.1]]) {
  test(`检测恒定速度的节拍音轨：${bpm} BPM、起拍 ${offset}s`, () => {
    const rate = 11025, grid = detectGrid(clickTrack({ bpm, offset, seconds: 16, rate }), rate);
    assert.ok(Math.abs(grid.bpm - bpm) < 1, `bpm ${grid.bpm}`);
    assert.ok(Math.abs(grid.offset - offset) < 0.03, `首个强拍 ${grid.offset}，应为 ${offset}`);
    assert.deepEqual(grid.meter, [4, 4]);
  });
}

test('静音无法检测节拍时明确报错', () => {
  assert.throws(() => detectGrid(new Float32Array(11025 * 8), 11025), /节拍/);
});
