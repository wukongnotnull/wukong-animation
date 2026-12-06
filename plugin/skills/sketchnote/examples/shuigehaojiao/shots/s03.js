// s03 —— 编号圆点、手写字、小图标（夜晚的窗）、荧光笔色块、荧光笔横条
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), D = wk.film.done, F = wk.film.full;
    wk.film.scene(ctx, s, wk.film.blend(V.b3, V.end, wk.seg(t, 2.0, 3, 'sineInOut')), {
      ...D.s02,
      cards: [F, F, { frame: 1, bullet: wk.seg(t, 0, 0.3), head: wk.seg(t, 0.1, 0.55), icon: wk.seg(t, 0.3, 1.25), fill: wk.seg(t, 1.1, 1.6), hl: wk.seg(t, 1.0, 1.3), note: wk.seg(t, 1.2, 1.65) }],
    });
  },
});
