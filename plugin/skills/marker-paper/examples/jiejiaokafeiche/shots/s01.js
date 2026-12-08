// s01 —— 纸、辅助线、针管笔线稿、手写字
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.mid, wk.seg(t, 3.0, 4, 'sineInOut')), {
      guide: wk.seg(t, 0.1, 0.8), line: wk.seg(t, 0.5, 3.1), lettering: wk.seg(t, 2.6, 3.3),
    });
  },
});
