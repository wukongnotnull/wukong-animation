// s03 —— 瓶身、转瓶、如意云头、釉光
wk.shot({
  render(ctx, t, s) {
    const Q = wk.qinghua, v = wk.film.vase(s);
    Q.ground(ctx, s);
    const mid = { cx: v.x, cy: v.top + 0.3 * v.h, zoom: 1.9 };
    const full = { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
    ctx.save();
    Q.view(ctx, s, wk.film.blend(mid, full, wk.seg(t, 2.3, 3.5, 'sineInOut')));
    Q.vase(ctx, s, { ...v, rot: wk.film.rot(s), bands: wk.film.bands(), alpha: wk.seg(t, 0, 0.5, 'sineInOut') });
    ctx.restore();
  },
});
