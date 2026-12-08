// s02 —— 淡彩（错位、留白、溢线）、湿接晕边、缓移
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.shop, V.pot, wk.seg(t, 2.1, 4, 'sineInOut')), {
      guide: 1, frame: 1, far: 1, wires: 1, detail: 1, hatch: 1,
      lwall: wk.seg(t, 0.1, 1.0), lshade: wk.seg(t, 0.7, 1.4), awning: wk.seg(t, 0.5, 1.8), ldoor: wk.seg(t, 1.2, 1.9), rwall: wk.seg(t, 2.2, 3.3), rwin: wk.seg(t, 2.8, 3.7),
    });
  },
});
