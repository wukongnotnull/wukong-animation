// s03 —— 前景划过（转场）、屋里、灯、纸层、视差横移、小船（轨道）、拱桥、水纹、屋与亮窗、柳
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 1.6);
    if (k < 1) wk.film.lightup(ctx, s, s.gt);
    wk.lantern.sweep(ctx, s, k, (g) => wk.film.pan(g, s, s.gt));
  },
});
