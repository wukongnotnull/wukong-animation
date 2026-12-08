// s04 —— 一抹天空、淡彩、点睛、晕映、手写小字
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, {
      guide: 1, frame: 1, far: 1, wires: 1, detail: 1, hatch: 1, lwall: 1, lshade: 1, awning: 1, ldoor: 1, rwall: 1, rwin: 1, pot: 1, leaves: 1, flowers: 1,
      sky: wk.seg(t, 0.0, 1.1), tree: wk.seg(t, 0.4, 1.2), farTint: wk.seg(t, 0.6, 1.4), ground: wk.seg(t, 0.9, 1.6), accents: wk.seg(t, 1.4, 2.2), darks: wk.seg(t, 1.7, 2.4),
      note: wk.seg(t, s.cueIn('落款'), s.cueOut('落款')),
    });
  },
});
