// s01 —— 窗纸、团花、展开、揭换
wk.shot({
  render(ctx, t, s) {
    const J = wk.jianzhi, L = wk.film.layout(s);
    J.window(ctx, s);
    const unfold = wk.seg(t, 0.4, 2.6);
    const off = wk.seg(t, 3.3, 4, 'sineInOut');
    J.rosette(ctx, s, { ...L.rosette, unfold, rotate: 0.15 * wk.ease.sineInOut(wk.seg(t, 0.4, 4)), lift: 1.4 - 0.6 * unfold + 1.2 * off, alpha: 1 - off, seed: 8 });
  },
});
