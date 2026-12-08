// s04 —— 扫描线（转场）、点亮走线、电流脉冲、指示灯、芯片、丝印片名、反光
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 1.0);
    if (k < 1) wk.film.chip(ctx, s, s.gt);
    wk.pcb.scan(ctx, s, k, (g) => wk.film.alive(g, s, s.gt));
  },
});
