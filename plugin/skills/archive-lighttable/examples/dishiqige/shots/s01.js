// s01 —— 灯箱、胶片条、幻灯片框、印样、胶带标签、放大镜
wk.shot({
  render(ctx, t, s) {
    const slide = [0, 1, 2].map((i) => wk.seg(t, 0.2 + i * 0.45, 1.5 + i * 0.45));
    wk.film.scene(ctx, s, wk.film.camera(s, s.gt), { slide, lx: 0.86 * s.W, ly: 0.83 * s.H });
    wk.lighttable.finish(ctx, s);
  },
});
