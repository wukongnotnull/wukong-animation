// s04 —— 化、落款、印章
wk.shot({
  render(ctx, t, s) {
    const F = wk.film, V = F.views(s), st = { sign: wk.seg(t, s.cueIn('落款'), s.cueOut('落款')), seal: wk.seg(t, s.cueIn('印章'), s.cueOut('印章')) };
    wk.shufa.dissolve(ctx, s, wk.seg(t, 0, 1.2, 'sineInOut'), (c) => F.scene(c, s, V.tail, t, st), (c) => F.scene(c, s, V.full, t, st));
  },
});
