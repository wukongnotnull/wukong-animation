// s04 —— 扇形揭开（转场）、放射金线、阶梯高楼、扇贝纹、铭牌、窄高字、边框、高光斜扫
wk.shot({
  render(ctx, t, s) {
    const D = wk.deco, k = wk.seg(t, 0, 1);
    D.bg(ctx, s);
    if (k < 1) wk.film.archway(ctx, s, s.gt);
    D.fanWipe(ctx, s, k, () => { D.bg(ctx, s); wk.film.marquee(ctx, s, s.gt); });
  },
});
