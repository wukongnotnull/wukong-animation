// s02 —— 前景划过（转场）、屋里、灯、层层显现、纸层（投影、亮边、纤维）、远山、近山、屋与亮窗、拱桥、水纹、柳、草叶、纸框
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 1.6);
    if (k < 1) wk.film.dark(ctx, s, s.gt);
    wk.lantern.sweep(ctx, s, k, (g) => wk.film.lightup(g, s, s.gt));
  },
});
