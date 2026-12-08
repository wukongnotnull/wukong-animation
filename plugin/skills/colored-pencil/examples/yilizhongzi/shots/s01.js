// s01 —— 画纸、起稿线、方向排线叠色、定形线、引线标注
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.seed, V.root, wk.seg(t, 2.9, 4, 'sineInOut')), {
      seedLine: wk.seg(t, 0.1, 1.05), seedColor: wk.seg(t, 0.9, 2.2), seedFirm: wk.seg(t, 1.9, 2.4), seedLabels: wk.seg(t, 2.0, 2.8),
      cap1: wk.seg(t, 2.9, 3.5), ground: wk.seg(t, 2.9, 3.8), a: { seed: wk.seg(t, 3.3, 3.9) },
    });
  },
});
