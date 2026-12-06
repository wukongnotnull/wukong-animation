// s04 —— 街景、绅士、礼帽、片尾字、默片后期、圈入圈出
wk.shot({
  render(ctx, t, s) {
    const u = s.u, S = wk.silent, P = S.palette, [dx, dy] = wk.post.weave(s);
    const gx = 0.47 * s.W, gy = 0.86 * s.H, Hh = 420 * u;
    ctx.save();
    ctx.translate(dx, dy);
    S.street(ctx, s);
    S.puddle(ctx, gx + 250 * u, gy + 40 * u, 150 * u, 30 * u, u);
    // 捡回帽子：先拎在手里滴水，再戴回头上，肩膀一沉
    const on = wk.seg(t, 1.3, 1.8, 'sineInOut');
    S.gent(ctx, { x: gx, y: gy, h: Hh, hat: false, lean: -0.05 * wk.seg(t, 1.8, 2.2), reach: 0.25 + 0.6 * Math.sin(on * Math.PI), u });
    const hx = wk.lerp(gx + 0.24 * Hh, gx + 0.01 * Hh, on), hy = wk.lerp(gy - 0.6 * Hh, gy - 0.962 * Hh, on);
    S.hat(ctx, hx, hy, 0.125 * Hh, 0.5 * (1 - on));
    ctx.fillStyle = P.white;
    for (let i = 0; i < 5; i++) {
      const q = (t * 1.3 + i * 0.23) % 1;
      ctx.globalAlpha = 0.85 * (1 - q);
      ctx.beginPath(); ctx.ellipse(hx + (i - 2) * 0.045 * Hh, hy + 0.03 * Hh + q * q * 0.5 * Hh, 3 * u, 8 * u, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    S.finish(ctx, s);
    S.iris(ctx, s, 0.15 + 0.85 * wk.seg(t, 0, 1.5) - 0.65 * wk.seg(t, 2.1, 2.9), [gx + 0.02 * Hh, gy - 0.72 * Hh]);
    S.endTitle(ctx, s, '完', { x: 0.81 * s.W, y: 0.5 * s.H, progress: wk.seg(t, 2.5, 3.2), size: 150 });
  },
});
