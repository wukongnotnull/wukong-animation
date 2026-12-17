import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDraftPlan } from '../../plugin/engine/exporters/jianying/plan.mjs';

const timeline = (over = {}) => ({
  title: '测试片',
  size: [1920, 1080],
  fps: 30,
  duration: 5,
  shots: [
    { id: 's01', start: 0, duration: 2, file: '/c/s01.mp4' },
    { id: 's02', start: 2, duration: 3, file: '/c/s02.mp4' },
  ],
  tracks: [],
  voices: [],
  ...over,
});

test('maps canvas, fps and draft name from the timeline', () => {
  const p = buildDraftPlan(timeline());
  assert.deepEqual([p.name, p.width, p.height, p.fps], ['测试片', 1920, 1080, 30]);
});

test('lays shots end to end in microseconds, named by shot id', () => {
  assert.deepEqual(buildDraftPlan(timeline()).video, [
    { name: 's01', file: '/c/s01.mp4', start: 0, duration: 2_000_000 },
    { name: 's02', file: '/c/s02.mp4', start: 2_000_000, duration: 3_000_000 },
  ]);
});

test('shared frame boundaries stay contiguous after microsecond quantization, including 107 shots', () => {
  for (const count of [3, 107]) {
    let frame = 0;
    const shots = Array.from({ length: count }, (_, i) => {
      const frames = count === 3 ? 2 : 2 + i % 5;
      const shot = { id: `s${i}`, file: `/c/s${i}.mp4`, start: frame / 30, duration: frames / 30 };
      frame += frames;
      return shot;
    });
    const p = buildDraftPlan(timeline({ shots, duration: frame / 30 }));
    for (let i = 1; i < count; i++) assert.equal(p.video[i - 1].start + p.video[i - 1].duration, p.video[i].start, `cut ${i}`);
    assert.equal(p.video.at(-1).start + p.video.at(-1).duration, Math.round(frame / 30 * 1e6));
  }
});

test('rejects genuine overlaps, gaps, zero length, off-frame timing and wrong final duration', () => {
  for (const patch of [{ start: 1.9 }, { start: 2.1 }, { duration: 0 }, { duration: 2.99 }]) {
    const t = timeline(); t.shots[1] = { ...t.shots[1], ...patch };
    assert.throws(() => buildDraftPlan(t), /s02/);
  }
  assert.throws(() => buildDraftPlan(timeline({ duration: 6 })), /时间轴|终点/);
});

test('puts non-overlapping voices on a single 人声 track, each as long as its audio', () => {
  const p = buildDraftPlan(timeline({
    tracks: [
      { role: 'voice', file: '/a/vo1.wav', start: 0.5, duration: 1.2, gain: 2 },
      { role: 'voice', file: '/a/vo2.wav', start: 3, duration: 1, gain: 2 },
    ],
  }));
  assert.equal(p.audioTracks.length, 1);
  assert.equal(p.audioTracks[0].name, '人声');
  assert.deepEqual(p.audioTracks[0].segments.map((s) => [s.file, s.start, s.maxDuration]), [['/a/vo1.wav', 500_000, 1_200_000], ['/a/vo2.wav', 3_000_000, 1_000_000]]);
});

test('moves an overlapping voice to a second 人声 track and reuses the first when free', () => {
  const p = buildDraftPlan(timeline({
    tracks: [
      { role: 'voice', file: '/a/vo1.wav', start: 0, duration: 2, gain: 2 },
      { role: 'voice', file: '/a/vo2.wav', start: 1.5, duration: 1, gain: 2 },
      { role: 'voice', file: '/a/vo3.wav', start: 2, duration: 1, gain: 2 },
    ],
  }));
  assert.deepEqual(p.audioTracks.map((t) => [t.name, t.segments.map((s) => s.file)]), [
    ['人声', ['/a/vo1.wav', '/a/vo3.wav']],
    ['人声 2', ['/a/vo2.wav']],
  ]);
});

test('gives each build and user track its own track named after the file', () => {
  const p = buildDraftPlan(timeline({
    tracks: [
      { role: 'build', file: '/g/score.wav', start: 0, gain: 0 },
      { role: 'track', file: '/f/bgm.mp3', start: 1, gain: -6 },
    ],
  }));
  assert.deepEqual(p.audioTracks.map((t) => t.name), ['score.wav', 'bgm.mp3']);
});

test('disambiguates tracks whose files share a name', () => {
  const p = buildDraftPlan(timeline({
    tracks: [
      { role: 'build', file: '/g/a/score.wav', start: 0, gain: 0 },
      { role: 'track', file: '/g/b/score.wav', start: 0, gain: 0 },
    ],
  }));
  assert.deepEqual(p.audioTracks.map((t) => t.name), ['score.wav', 'score.wav (2)']);
});

test('converts dB gain to linear volume, defaulting to unity', () => {
  const p = buildDraftPlan(timeline({
    tracks: [
      { role: 'track', file: '/f/a.wav', start: 0, gain: -6 },
      { role: 'track', file: '/f/b.wav', start: 0 },
    ],
  }));
  const [a, b] = p.audioTracks.map((t) => t.segments[0].volume);
  assert.ok(Math.abs(a - 0.501187) < 1e-5, `got ${a}`);
  assert.equal(b, 1);
});

test('caps audio at the end of the film and drops segments starting after it', () => {
  const p = buildDraftPlan(timeline({
    tracks: [
      { role: 'track', file: '/f/a.wav', start: 1.5, gain: 0 },
      { role: 'track', file: '/f/late.wav', start: 5, gain: 0 },
    ],
  }));
  assert.deepEqual(p.audioTracks.map((t) => t.name), ['a.wav']);
  assert.equal(p.audioTracks[0].segments[0].maxDuration, 3_500_000);
});

test('splits a track into one segment per sound range, pointing into the same file', () => {
  const p = buildDraftPlan(timeline({
    tracks: [{ role: 'build', file: '/g/sfx.wav', start: 0, gain: 0, ranges: [{ start: 0.4, end: 1.1 }, { start: 3, end: 3.5 }] }],
  }));
  assert.deepEqual(p.audioTracks[0].segments.map(({ file, start, sourceStart, maxDuration }) => ({ file, start, sourceStart, maxDuration })), [
    { file: '/g/sfx.wav', start: 400_000, sourceStart: 400_000, maxDuration: 700_000 },
    { file: '/g/sfx.wav', start: 3_000_000, sourceStart: 3_000_000, maxDuration: 500_000 },
  ]);
});

test('offsets sound ranges by the track start and caps them at the film end', () => {
  const p = buildDraftPlan(timeline({
    tracks: [{ role: 'track', file: '/f/a.wav', start: 1, gain: 0, ranges: [{ start: 0, end: 1 }, { start: 3.5, end: 6 }, { start: 4.5, end: 5 }] }],
  }));
  assert.deepEqual(p.audioTracks[0].segments.map(({ start, sourceStart, maxDuration }) => [start, sourceStart, maxDuration]), [
    [1_000_000, 0, 1_000_000],
    [4_500_000, 3_500_000, 500_000],
  ]);
});

test('drops a track whose file has no sound at all', () => {
  const p = buildDraftPlan(timeline({ tracks: [{ role: 'build', file: '/g/empty.wav', start: 0, gain: 0, ranges: [] }] }));
  assert.deepEqual(p.audioTracks, []);
});

test('has no audio tracks when there is no audio', () => {
  assert.deepEqual(buildDraftPlan(timeline()).audioTracks, []);
});

test('keeps SRT timestamps within the frame timeline and joins cue text into one line', () => {
  const plan = buildDraftPlan(timeline({
    fps: 24,
    duration: 47 / 24,
    shots: [{ id: 's01', start: 0, duration: 47 / 24, file: '/c/s01.mp4' }],
    tracks: [{ role: 'track', file: '/f/字幕', start: 0 }],
    captions: [
      { text: '片外', start: 2, end: 2.1 },
      { text: '末句\r\n\r\n第二行', start: 1.8006, end: 1.9586 },
    ],
  }));
  assert.deepEqual(plan.subtitle, { name: '字幕', srt: '1\n00:00:01,801 --> 00:00:01,958\n末句 第二行\n' });
  assert.equal(plan.audioTracks[0].name, '字幕 (2)');
});

test('bilingual captions give a Chinese and an English track with the same timestamps and one line per cue', () => {
  const plan = buildDraftPlan(timeline({
    captions: [
      { text: '第一句。', en: "Don't stop,\n  keep going.", start: 0.2, end: 0.7 },
      { text: '第二句', en: 'Second line', start: 0.5, end: 0.9 },
    ],
  }));
  assert.deepEqual(plan.subtitle, { name: '中文字幕', srt: [
    '1\n00:00:00,200 --> 00:00:00,500\n第一句\n',
    '2\n00:00:00,500 --> 00:00:00,700\n第一句 第二句\n',
    '3\n00:00:00,700 --> 00:00:00,900\n第二句\n',
  ].join('\n') });
  assert.deepEqual(plan.subtitleEn, { name: '英文字幕', srt: [
    "1\n00:00:00,200 --> 00:00:00,500\nDon't stop, keep going.\n",
    "2\n00:00:00,500 --> 00:00:00,700\nDon't stop, keep going. Second line\n",
    '3\n00:00:00,700 --> 00:00:00,900\nSecond line\n',
  ].join('\n') });
});

test('captions without translations keep the single 字幕 track', () => {
  const plan = buildDraftPlan(timeline({ captions: [{ text: '第一句', start: 0.2, end: 0.7 }] }));
  assert.equal(plan.subtitle.name, '字幕');
  assert.equal(plan.subtitleEn, null);
});

test('punctuation inside numbers and product names stays in the Chinese SRT', () => {
  const plan = buildDraftPlan(timeline({ captions: [{ text: '由 GPT-6.3 制作，花了 1,000 元。', start: 0.2, end: 0.7 }] }));
  assert.equal(plan.subtitle.srt, '1\n00:00:00,200 --> 00:00:00,700\n由 GPT-6.3 制作花了 1,000 元\n');
});
