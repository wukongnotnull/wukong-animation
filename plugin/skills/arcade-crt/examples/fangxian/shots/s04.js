// s04 —— 排行榜、输入名字、街机后期
wk.shot({
  render(ctx, t, s) {
    const A = wk.arcade, X = wk.px, P = A.palette;
    const buf = X.buffer(A.W, A.H, P.black), g = buf.ctx;
    A.stars(g, s.gt);
    X.text(g, 'HIGH SCORES', 160, 24, { color: P.red, scale: 2, align: 'center' });
    const rows = [['1ST', '50000', 'AKM'], ['2ND', '32100', 'ZEN'], ['3RD', '1600', null], ['4TH', '1500', 'BOB'], ['5TH', '900', 'JOY']];
    const name = 'WKG', typed = Math.min(3, Math.floor(wk.seg(t, 0.6, 2.4) * 3.99));
    rows.forEach(([r, sc, nm], i) => {
      const y = 56 + i * 20, k = wk.seg(t, i * 0.12, i * 0.12 + 0.3);
      if (k <= 0) return;
      const color = [P.yellow, P.cyan, P.white, P.green, P.magenta][i];
      X.text(g, r, 80, y, { color });
      X.text(g, sc.padStart(6, ' '), 150, y, { color });
      const shown = nm ?? (name.slice(0, typed) + (typed < 3 && Math.floor(s.gt * 4) % 2 === 0 ? '_' : ''));
      X.text(g, shown, 236, y, { color });
    });
    if (t > 2.6) X.text(g, 'GAME OVER', 160, 160, { color: P.white, align: 'center' });
    X.present(ctx, s, buf);
    A.finish(ctx, s);
  },
});
