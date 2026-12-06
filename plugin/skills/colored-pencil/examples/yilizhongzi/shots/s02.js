// s02 —— 起稿线、方向排线叠色（土壤留白）、图注
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), D = wk.film.done;
    wk.film.scene(ctx, s, wk.film.blend(V.root, V.sprout, wk.seg(t, 2.1, 3.2, 'sineInOut')), {
      ...D.s01,
      a: { seed: 1, color: wk.seg(t, 0, 0.7), root: wk.seg(t, 0.3, 1.4), hairs: wk.seg(t, 1.0, 1.6), tint: wk.seg(t, 1.6, 2.2) },
      water: wk.seg(t, 0.1, 1.0), soil: 0.42 * wk.seg(t, 0.9, 2.3), cap2: wk.seg(t, 2.3, 2.9), b: { seed: wk.seg(t, 2.5, 3.1) },
    });
  },
});
