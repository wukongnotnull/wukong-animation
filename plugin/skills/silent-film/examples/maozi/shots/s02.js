// s02 —— 街景、绅士、礼帽、风、默片后期、圈入圈出
wk.shot({
  render(ctx, t, s) {
    const u = s.u, S = wk.silent, [dx, dy] = wk.post.weave(s);
    ctx.save();
    ctx.translate(dx, dy);
    S.street(ctx, s);
    const blow = s.cueIn('吹走'), chase = t > blow + 0.6;
    const gx = 0.16 * s.W + Math.min(t, blow) * 70 * u + Math.max(0, t - blow - 0.6) * 260 * u;
    S.gent(ctx, { x: gx, y: 0.86 * s.H, h: 420 * u, walk: chase ? t * 3 : Math.min(t, blow) * 1.6, hat: t < blow, lean: chase ? 0.14 : 0, reach: wk.seg(t, blow + 0.1, blow + 0.5), u });
    if (t >= blow) {
      const k = (t - blow) / 2.2;
      S.hat(ctx, gx + 4 * u + k * 0.75 * s.W, 0.86 * s.H - 404 * u - Math.sin(Math.min(1, k) * Math.PI) * 120 * u + k * k * 300 * u, 52 * u, k * 9);
    }
    S.wind(ctx, s, s.gt, wk.seg(t, blow - 0.8, blow));
    ctx.restore();
    S.finish(ctx, s);
    S.iris(ctx, s, 0.08 + 0.92 * wk.seg(t, 0, 1.4) * (1 - wk.seg(t, 3.4, 4.5)), [0.62 * s.W, 0.6 * s.H]);
  },
});
