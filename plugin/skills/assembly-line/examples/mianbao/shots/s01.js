// s01 —— 背景、传送带、工位、标题
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.press, wk.seg(t, 3.0, 4, 'sineInOut')), { belt: wk.seg(t, 0.1, 1.2), stations: wk.seg(t, 0.8, 2.4), title: wk.seg(t, 1.6, 2.6) });
  },
});
