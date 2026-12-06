// s01 —— 白底、灰线稿、标题
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.ring, wk.seg(t, 3.0, 4, 'sineInOut')), { draw: wk.seg(t, 0.2, 2.4), title: wk.seg(t, 1.6, 2.8) });
  },
});
