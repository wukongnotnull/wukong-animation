// s03 —— 起稿线、方向排线叠色、定形线、图注
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), D = wk.film.done;
    wk.film.scene(ctx, s, wk.film.blend(V.sprout, V.full, wk.seg(t, 2.2, 3.3, 'sineInOut')), {
      ...D.s02,
      b: { seed: 1, color: wk.seg(t, 0, 0.5), root: wk.seg(t, 0.1, 0.9), lat: wk.seg(t, 0.6, 1.2), stem: wk.seg(t, 0.5, 1.7), tip: wk.seg(t, 1.5, 1.9), tint: wk.seg(t, 1.6, 2.2), crumbs: wk.seg(t, 1.3, 1.7) },
      soil: wk.lerp(0.42, 0.7, wk.seg(t, 0.9, 1.9)), cap3: wk.seg(t, 1.9, 2.4), c: { seed: wk.seg(t, 2.6, 3.2) },
    });
  },
});
