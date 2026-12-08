// s02 —— 容器框、编号圆点、手写字、小图标（闹钟、手机）、荧光笔横条、荧光笔色块
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), D = wk.film.done;
    const v = t < 3 ? wk.film.blend(V.b1, V.b2, wk.seg(t, 1.7, 2.5, 'sineInOut')) : wk.film.blend(V.b2, V.b3, wk.seg(t, 3.55, 4.4, 'sineInOut'));
    wk.film.scene(ctx, s, v, {
      ...D.s01,
      cards: [
        { frame: 1, bullet: wk.seg(t, 0, 0.3), head: wk.seg(t, 0.15, 0.6), icon: wk.seg(t, 0.35, 1.1), hl: wk.seg(t, 0.9, 1.2), fill: wk.seg(t, 1.0, 1.35), note: wk.seg(t, 0.95, 1.4) },
        { frame: wk.seg(t, 1.7, 2.15), bullet: wk.seg(t, 2.1, 2.4), head: wk.seg(t, 2.2, 2.65), icon: wk.seg(t, 2.35, 3.0), hl: wk.seg(t, 2.85, 3.1), fill: wk.seg(t, 2.9, 3.2), note: wk.seg(t, 2.85, 3.25) },
        { frame: wk.seg(t, 3.8, 4.35) },
      ],
    });
  },
});
