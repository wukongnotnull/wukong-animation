// s01 —— 字幕卡、默片后期、圈入圈出
wk.shot({
  render(ctx, t, s) {
    wk.silent.card(ctx, s, ['第一幕', '起风了'], { progress: wk.seg(t, 0.2, 1.0), size: 110 });
    wk.silent.finish(ctx, s);
    wk.silent.iris(ctx, s, 1 - 0.92 * wk.seg(t, 2.6, 3.5));
  },
});
