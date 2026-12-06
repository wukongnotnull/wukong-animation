// s04 —— 字幕卡、默片后期
wk.shot({
  render(ctx, t, s) {
    wk.silent.card(ctx, s, ['完'], { progress: 0.35 + 0.65 * wk.seg(t, 0, 1.0), size: 140 });
    wk.silent.finish(ctx, s);
  },
});
