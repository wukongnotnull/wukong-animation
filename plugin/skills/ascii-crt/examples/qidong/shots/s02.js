// s02 —— 字符画（旋转星球）、终端后期
wk.shot({
  render(ctx, t, s) {
    const T = wk.term, u = s.u, n = wk.noise(4), rot = s.gt * 0.5;
    T.screen(ctx, s);
    T.print(ctx, s, ['> RUN PLANET.BAS'], { x: 110 * u, y: 110 * u, size: 40 * u, cursor: false });
    const f = (nx, ny) => {
      const x = (nx - 0.5) * 2 * 1.4, y = (ny - 0.5) * 2 * 1.08;
      const r2 = x * x + y * y;
      if (r2 > 1) return Math.abs(Math.sqrt(r2) - 1.35) < 0.04 && Math.abs(y) < 0.35 ? 0.5 : 0;
      const z = Math.sqrt(1 - r2), lon = Math.atan2(x, z) + rot;
      const land = n.fbm2(Math.cos(lon) * 1.5 + 5, y * 1.5, 3) > 0.05 ? 0.25 : 0;
      return wk.clamp((x * -0.5 + y * -0.4 + z * 0.8) * 0.75 + land + 0.1);
    };
    T.art(ctx, { x: 0.5 * s.W - 70 * 22 * 0.6 * u / 2, y: 180 * u, cols: 70, rows: 32, size: 22 * u, f, reveal: wk.seg(t, 0.2, 1.6) });
    T.finish(ctx, s);
  },
});
