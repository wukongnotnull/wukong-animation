// 全片同一幅年画：各版的形与"刷到哪一版"。
(function () {
  const N = wk.nianhua;
  function parts(s) {
    const W = s.W, H = s.H, u = s.u;
    const child = N.childWithCarp({ x: 0.47 * W, y: 0.33 * H, S: 122 * u });
    const lotus = [N.lotus({ x: 0.37 * W, y: 0.84 * H, S: 150 * u, flip: true }), N.lotus({ x: 0.64 * W, y: 0.86 * H, S: 130 * u })];
    const clouds = [N.cloud({ x: 0.2 * W, y: 0.36 * H, S: 95 * u }), N.cloud({ x: 0.8 * W, y: 0.42 * H, S: 100 * u, flip: true }), N.cloud({ x: 0.18 * W, y: 0.62 * H, S: 70 * u })];
    const banner = N.banner({ x: 0.5 * W, y: 0.135 * H, w: 0.4 * W, h: 110 * u, text: '吉慶有餘' });
    const frame = N.frame({ x: 0.06 * W, y: 0.05 * H, w: 0.88 * W, h: 0.9 * H, u });
    return { child, clouds, banner, frame, lotus };
  }
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        face: { cx: 0.47 * s.W, cy: 0.33 * s.H + 20 * s.u, zoom: 2.2 },
        carp: { cx: 0.5 * s.W, cy: 0.56 * s.H, zoom: 1.6 },
      };
    },
    blend(a, b, k) {
      return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
    },
    /** p = { ink, red, yellow, green, peach, purple, text }：每版的刷印进度 */
    scene(ctx, s, v, p) {
      const { child, clouds, banner, frame, lotus } = parts(s);
      const view = N.view(s, v), off = N.offsets(s.u);
      N.paper(ctx, s);
      const plates = [
        { key: 'red', color: N.palette.red, draw: (g) => { child.red(g); banner.red(g); } },
        { key: 'yellow', color: N.palette.yellow, draw: (g) => child.yellow(g) },
        { key: 'green', color: N.palette.green, draw: (g) => { lotus.forEach((l) => l.green(g)); child.green(g); } },
        { key: 'peach', color: N.palette.peach, draw: (g) => { lotus.forEach((l) => l.peach(g)); child.peach(g); } },
        { key: 'purple', color: N.palette.purple, draw: (g) => { child.purple(g); clouds.forEach((c) => c.fill(g)); } },
        { key: 'ink', color: N.palette.ink, draw: (g) => { frame(g); lotus.forEach((l) => l.ink(g)); child.ink(g); clouds.forEach((c) => c.ink(g)); g.lineWidth = 6 * s.u; g.strokeRect(0.3 * s.W, 0.135 * s.H - 55 * s.u, 0.4 * s.W, 110 * s.u); } },
        { key: 'text', color: N.palette.ink, draw: (g) => banner.ink(g), grainSeed: 9 },
      ];
      plates.forEach((pl, i) => N.print(ctx, s, { ...pl, progress: p[pl.key] ?? 0, offset: off[pl.key] || [0, 0], grainSeed: pl.grainSeed ?? 3 + i }, view));
    },
  };
})();
