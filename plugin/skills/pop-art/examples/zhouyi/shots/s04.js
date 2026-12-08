// s04 —— 网点铺开（转场）、放射线、形与网点阴影（太阳、窗帘、人）、一拍一换（窗帘）、对话气泡、旁白框、定格、漫画格
wk.shot({
  render(ctx, t, s) {
    const P = wk.popart;
    P.paper(ctx, s);
    const k = wk.seg(t, 0, 1.1);
    if (k < 1) wk.film.coffee(ctx, s, s.gt);
    P.dotWipe(ctx, s, k, () => { P.paper(ctx, s); wk.film.window(ctx, s, s.gt); }, { x: 0, y: 1 });
    P.panel(ctx, s);
  },
});
