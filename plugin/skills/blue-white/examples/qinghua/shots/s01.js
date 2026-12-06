// s01 —— 釉白、瓶身、转瓶、回纹、如意云头、缠枝莲、海水、釉光
wk.shot({
  render(ctx, t, s) {
    const Q = wk.qinghua;
    Q.ground(ctx, s);
    const p = [wk.seg(t, 0.3, 1.2), wk.seg(t, 0.8, 2.2), wk.seg(t, 1.4, 3.4), wk.seg(t, 2.4, 3.6)];
    Q.vase(ctx, s, { ...wk.film.vase(s), rot: wk.film.rot(s), bands: wk.film.bands(p), alpha: 1 - wk.seg(t, 3.9, 4.5, 'sineInOut') });
  },
});
