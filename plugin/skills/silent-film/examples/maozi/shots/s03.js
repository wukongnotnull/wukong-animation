// s03 —— 礼帽、水洼、默片后期、圈入圈出
wk.shot({
  render(ctx, t, s) {
    const u = s.u, S = wk.silent, P = S.palette, [dx, dy] = wk.post.weave(s);
    ctx.save();
    ctx.translate(dx, dy);
    S.cobbles(ctx, s);
    const cx = 0.5 * s.W, cy = 0.62 * s.H;
    S.puddle(ctx, cx, cy, 300 * u, 74 * u, u);
    const land = wk.seg(t, 0.4, 1.4, 'quadIn');
    const sp = wk.seg(t, 1.4, 2.6);
    if (sp > 0) {
      ctx.strokeStyle = P.white;
      ctx.lineWidth = 4 * u;
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - sp; ctx.beginPath(); ctx.ellipse(cx, cy, (120 + i * 70) * u * sp, (30 + i * 16) * u * sp, 0, 0, Math.PI * 2); ctx.stroke(); }
      // 溅起的水珠
      ctx.fillStyle = P.white;
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * (0.12 + 0.095 * i), v = (260 + (i % 3) * 70) * u, q = Math.min(1, sp * 1.6);
        ctx.globalAlpha = 1 - q;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * v * q, cy - 20 * u + Math.sin(a) * v * q + 320 * u * q * q, (9 - (i % 3) * 2) * u, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    S.hat(ctx, cx + (1 - land) * 200 * u, wk.lerp(-0.1 * s.H, cy - 10 * u, land) + Math.sin(sp * Math.PI * 3) * 6 * u * (1 - sp), 110 * u, (1 - land) * 3 - 0.12 * land);
    ctx.restore();
    S.finish(ctx, s);
    S.iris(ctx, s, 0.15 + 0.3 * wk.seg(t, 0, 0.8) * (1 - wk.seg(t, 2.6, 3.5)), [cx, cy - 40 * u]);
  },
});
