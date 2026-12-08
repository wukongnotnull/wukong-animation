// s02 —— 网点铺开（转场）、形与网点阴影（手与肤色网点）、速度线、集中线、爆炸框、拟声大字、漫画格
wk.shot({
  render(ctx, t, s) {
    const P = wk.popart;
    P.paper(ctx, s);
    const k = wk.seg(t, 0, 1.1);
    if (k < 1) wk.film.alarm(ctx, s, s.gt);
    P.dotWipe(ctx, s, k, () => { P.paper(ctx, s); wk.film.slap(ctx, s, s.gt); }, { x: 1, y: 0 });
    P.panel(ctx, s);
  },
});
