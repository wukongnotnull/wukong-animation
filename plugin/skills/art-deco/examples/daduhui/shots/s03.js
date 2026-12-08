// s03 —— 扇形揭开（转场）、拱门、喷泉、扇贝纹、细密金线、放射金线、人字纹（柱）、高光斜扫
wk.shot({
  render(ctx, t, s) {
    const D = wk.deco, k = wk.seg(t, 0, 1);
    D.bg(ctx, s);
    if (k < 1) wk.film.skyline(ctx, s, s.gt);
    D.fanWipe(ctx, s, k, () => { D.bg(ctx, s); wk.film.archway(ctx, s, s.gt); });
  },
});
