// s01 —— 点阵纸、标题横幅、手写字、荧光笔色块、小图标、火柴小人、对话气泡
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.title, V.b1, wk.seg(t, 2.15, 3, 'sineInOut')), {
      banner: wk.seg(t, 0.1, 0.9), title: wk.seg(t, 0.6, 1.4), titleFill: wk.seg(t, 1.3, 1.8),
      moon: wk.seg(t, 1.0, 1.6), moonFill: wk.seg(t, 1.6, 1.9),
      man: wk.seg(t, 1.3, 1.9), bubble: wk.seg(t, 1.7, 2.1), say: wk.seg(t, 1.9, 2.3),
      cards: [{ frame: wk.seg(t, 2.45, 3.0) }],
    });
  },
});
