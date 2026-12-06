// s02 —— 刻痕圆、染色、节拍、直刻后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.scratch, P = K.palette, p = K.pulse(s.gt, 120, 3.5, 5);
    K.leader(ctx, s);
    K.sprockets(ctx, s, s.gt * 220 * s.u);
    const r = (180 + 90 * p) * s.u;
    K.dye(ctx, s, K.circlePts(s.W / 2, s.H / 2, r * 0.95, 24), { color: [P.red, P.yellow, P.blue, P.magenta][Math.floor((s.gt - 3.5) * 2) % 4], alpha: 0.6, seed: 2 });
    K.line(ctx, s, K.circlePts(s.W / 2, s.H / 2, r), { closed: true, width: 6, seed: 4, progress: wk.seg(t, 0, 0.6) });
    K.line(ctx, s, K.circlePts(s.W / 2, s.H / 2, r * 0.5), { closed: true, width: 3, seed: 5, progress: wk.seg(t, 0.4, 1.0) });
    K.finish(ctx, s);
  },
});
