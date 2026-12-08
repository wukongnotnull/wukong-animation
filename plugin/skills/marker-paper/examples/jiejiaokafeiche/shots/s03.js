// s03 —— 马克笔平涂（吧台、纸杯、小黑板）、针管笔线稿（热气）、白色高光笔
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const v = t < 2 ? wk.film.blend(V.mid, V.cup, wk.seg(t, 0, 1.4, 'sineInOut')) : wk.film.blend(V.cup, V.mid, wk.seg(t, 2.75, 4, 'sineInOut'));
    wk.film.scene(ctx, s, v, {
      guide: 1, line: 1, lettering: 1, awning: 1, sign: 1, body: 1, side: 1, inside: 1,
      counter: wk.seg(t, 0.8, 1.3), cups: wk.seg(t, 1.1, 1.8), menu: wk.seg(t, 1.4, 2.3), steam: wk.seg(t, 1.8, 2.3), gel1: wk.seg(t, 2.2, 2.65),
    });
  },
});
