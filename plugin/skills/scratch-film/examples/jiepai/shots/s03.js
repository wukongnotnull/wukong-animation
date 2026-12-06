// s03 —— 刻痕波浪线、染色刻痕、节拍、直刻后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.scratch, P = K.palette, p = K.pulse(s.gt, 120, 3.5, 4);
    K.leader(ctx, s);
    K.sprockets(ctx, s, s.gt * 220 * s.u);
    const colors = [P.scratch, P.yellow, P.blue, P.red];
    for (let j = 0; j < 4; j++) {
      const y0 = (0.3 + j * 0.13) * s.H, pts = [];
      for (let i = 0; i <= 60; i++) { const x = 0.12 * s.W + (i / 60) * 0.76 * s.W; pts.push([x, y0 + Math.sin(i * 0.25 + s.gt * 4 + j) * (30 + 50 * p) * s.u]); }
      K.line(ctx, s, pts, { color: colors[j], width: j ? 4 : 6, seed: 10 + j, progress: wk.seg(t, j * 0.3, j * 0.3 + 1.0) });
    }
    K.finish(ctx, s);
  },
});
