// s04 —— 前景划过（转场）、屋里、灯、纸层、月亮变亮、归鸟、底座片名
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 1.6);
    if (k < 1) wk.film.pan(ctx, s, s.gt);
    wk.lantern.sweep(ctx, s, k, (g) => wk.film.moonrise(g, s, s.gt));
  },
});
