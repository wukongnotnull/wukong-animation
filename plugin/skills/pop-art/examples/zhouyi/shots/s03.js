// s03 —— 网点铺开（转场与背景）、集中线、形与网点阴影（杯子）、一拍一换（色带）、旁白框、漫画格
wk.shot({
  render(ctx, t, s) {
    const P = wk.popart;
    P.paper(ctx, s);
    const k = wk.seg(t, 0, 1.1);
    if (k < 1) wk.film.slap(ctx, s, s.gt);
    P.dotWipe(ctx, s, k, () => { P.paper(ctx, s); wk.film.coffee(ctx, s, s.gt); }, { x: 0.47, y: 0.5 });
    P.panel(ctx, s);
  },
});
