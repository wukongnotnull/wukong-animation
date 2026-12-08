// s03 —— 扫描线（转场）、芯片（引脚点亮、刻字）、电流脉冲、点亮走线、焊盘、过孔、贴片元件、丝印
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 1.0);
    if (k < 1) wk.film.keypress(ctx, s, s.gt);
    wk.pcb.scan(ctx, s, k, (g) => wk.film.chip(g, s, s.gt));
  },
});
