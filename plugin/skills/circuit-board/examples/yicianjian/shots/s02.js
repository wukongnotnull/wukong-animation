// s02 —— 扫描线（转场）、阻焊板、铜箔走线、按键（按下）、电流脉冲、点亮走线、丝印、贴片元件
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 1.0);
    if (k < 1) wk.film.routing(ctx, s, s.gt);
    wk.pcb.scan(ctx, s, k, (g) => wk.film.keypress(g, s, s.gt));
  },
});
