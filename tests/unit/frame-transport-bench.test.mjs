import { test } from 'node:test';
import assert from 'node:assert/strict';

const sample = {
  schemaVersion: 1,
  shots: [{
    shotId: 's01',
    frames: 10,
    wallMs: 200,
    frameBytes: [1000, 1100, 1200, 1000, 1000, 1000, 1000, 1000, 1000, 1000],
    totals: {
      evaluateMs: 100,
      renderMs: 40,
      grabMs: 25,
      transportMs: 35,
      decodeMs: 10,
      ffmpegWriteMs: 30,
      ffmpegEndMs: 60,
    },
  }],
};

test('frame transport benchmark summarizes per-frame cost and shares', async () => {
  const { summarizeFrameProfile } = await import('../../tools/bench-frame-transport.mjs');
  const summary = summarizeFrameProfile(sample);
  assert.equal(summary.frames, 10);
  assert.equal(summary.bytes, 10300);
  assert.equal(summary.totals.renderMs, 40);
  assert.equal(summary.perFrameMs.renderMs, 4);
  assert.equal(summary.perFrameMs.transportMs, 3.5);
  assert.equal(Math.round(summary.shares.renderMs * 1000) / 1000, 0.286);
  assert.equal(Math.round(summary.shares.grabMs * 1000) / 1000, 0.179);
  assert.equal(Math.round(summary.shares.transportMs * 1000) / 1000, 0.25);
  assert.equal(Math.round(summary.shares.decodeMs * 1000) / 1000, 0.071);
  assert.equal(Math.round(summary.shares.ffmpegWriteMs * 1000) / 1000, 0.214);
  assert.ok(Math.abs(Object.values(summary.shares).reduce((a, b) => a + b, 0) - 1) < 0.001);
});

test('frame transport benchmark rejects empty or malformed profiles', async () => {
  const { summarizeFrameProfile } = await import('../../tools/bench-frame-transport.mjs');
  assert.throws(() => summarizeFrameProfile({ schemaVersion: 1, shots: [] }), /没有测量样本/);
  assert.throws(() => summarizeFrameProfile({ schemaVersion: 1, shots: [{ shotId: 'x', frames: 0, totals: {} }] }), /frames/);
});
