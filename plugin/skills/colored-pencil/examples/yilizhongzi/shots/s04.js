// s04 —— 方向排线叠色（叶、天空）、定形线、引线标注、小标题、试色条
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), D = wk.film.done;
    wk.film.scene(ctx, s, V.full, {
      ...D.s03,
      c: { seed: 1, root: wk.seg(t, 0, 0.7), lat: wk.seg(t, 0.4, 1.1), stem: wk.seg(t, 0.2, 1.0), leaves: wk.seg(t, 0.7, 1.4), tint: wk.seg(t, 1.2, 1.8), color: wk.seg(t, 1.2, 2.3) },
      soil: wk.lerp(0.7, 1, wk.seg(t, 0.6, 1.5)), sky: wk.seg(t, 1.8, 2.6), sun: wk.seg(t, 2.0, 3.0), cap4: wk.seg(t, 2.3, 2.8),
      labels: wk.seg(t, 2.3, 3.2), title: wk.seg(t, s.cueIn('题目'), s.cueOut('题目')), swatch: wk.seg(t, 3.3, 3.9),
    });
  },
});
