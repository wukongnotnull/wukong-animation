// s04 —— 箭头、容器框、小图标（床上的小人）、手写字、荧光笔横条
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), D = wk.film.done;
    const a = s.cueIn('结论'), b = s.cueOut('结论');
    wk.film.scene(ctx, s, wk.film.blend(V.end, V.full, wk.seg(t, 2.1, 3, 'sineInOut')), {
      ...D.s03,
      arrows: wk.seg(t, 0.1, 0.9),
      end: { box: wk.seg(t, 0.6, 1.1), bed: wk.seg(t, 0.85, 1.7), fill: wk.seg(t, 1.6, 1.95), text: wk.seg(t, a, b), hl: wk.seg(t, b - 0.1, b + 0.25), sub: wk.seg(t, b + 0.05, b + 0.45) },
    });
  },
});
