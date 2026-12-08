// s01 —— 浅底、人像影调、叠印、漏光、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.head, wk.seg(t, 2.0, 3.5, 'sineInOut')), { portrait: wk.seg(t, 0.1, 1.8, 'sineInOut'), forest: wk.seg(t, 2.0, 3.5) * 0.3, leak: wk.seg(t, 0, 1.5) });
  },
});
