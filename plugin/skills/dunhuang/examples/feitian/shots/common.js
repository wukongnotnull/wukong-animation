// 全片同一面壁：墙、边饰、两身飞天、卷云、散花、岁月层；飞行与飘带用全片时间。
(function () {
  const D = wk.dunhuang;
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        near: { cx: 0.3 * s.W, cy: 0.36 * s.H, zoom: 1.9 },
        mid: { cx: 0.64 * s.W, cy: 0.62 * s.H, zoom: 1.45 },
      };
    },
    blend(a, b, k) {
      return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
    },
    scene(ctx, s, view, o = {}) {
      const u = s.u, gt = s.gt;
      ctx.save();
      D.view(ctx, s, view);
      D.wall(ctx, s);
      D.border(ctx, { x: 0, y: 0.03 * s.H, w: s.W, h: 56 * u, u });
      D.border(ctx, { x: 0, y: 0.92 * s.H, w: s.W, h: 56 * u, u });
      D.cloud(ctx, { x: 0.2 * s.W, y: 0.74 * s.H, S: 95 * u, drift: Math.sin(gt * 0.4) * 6 * u, u });
      D.cloud(ctx, { x: 0.86 * s.W, y: 0.26 * s.H, S: 85 * u, flip: true, drift: Math.sin(gt * 0.4 + 1) * 6 * u, u });
      D.cloud(ctx, { x: 0.5 * s.W, y: 0.82 * s.H, S: 60 * u, drift: Math.sin(gt * 0.4 + 2) * 6 * u, u });
      D.apsara(ctx, { x: 0.74 * s.W + gt * 2.5 * u, y: 0.7 * s.H - gt * 1 * u, S: 185 * u, angle: -0.22, flip: true, t: gt + 1.3, ribbonA: P2().lapis, ribbonB: P2().green, skirt: P2().red, wrap: P2().lapis, u });
      D.apsara(ctx, { x: 0.36 * s.W - gt * 3 * u, y: 0.42 * s.H - gt * 1.2 * u, S: 220 * u, angle: -0.3, t: gt, u });
      D.petals(ctx, { x: 0.05 * s.W, y: 0.1 * s.H, w: 0.9 * s.W, h: 0.8 * s.H, n: 22, t: gt, u });
      D.age(ctx, s);
      if (o.lamp !== undefined) D.lamp(ctx, s, { x: wk.lerp(0.22, 0.45, wk.ease.sineInOut(wk.clamp(o.lampMove ?? 1))) * s.W, y: 0.48 * s.H, r: 380 * u, open: o.lamp });
      ctx.restore();
    },
  };
  function P2() { return D.palette; }
})();
