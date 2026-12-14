export default async function ({ synth, out, duration }) {
  const music = synth.buffer(duration);
  synth.bed(music);
  synth.writeWav(music, out);
  return { grid: { bpm: 96, meter: [4, 4], offset: 0, sections: [
    { name: '铺底', start: 0, end: 10 }, { name: '鼓点进入', start: 10, end: duration },
  ], hits: [{ name: '风格矩阵', at: 10.625 }] } };
}
