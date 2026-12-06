// s04 —— 粉笔字、圈重点
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, {
      title: 1, sun: 1, white: 1, air: 1, scatter: 1, red: 1, eye: 1, toEye: 1, end: wk.seg(t, s.cueIn('结论') - 0.2, s.cueOut('结论') + 0.6),
    });
  },
});
