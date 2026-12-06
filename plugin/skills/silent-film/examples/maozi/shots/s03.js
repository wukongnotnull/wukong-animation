// s03 —— 礼帽、水洼、默片后期、圈入圈出
wk.shot({
  render(ctx, t, s) {
    const u = s.u, S = wk.silent, P = S.palette;
    ctx.fillStyle = P.dark;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3 * u;
    for (let y = 0.3 * s.H; y < s.H; y += 60 * u) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s.W, y); ctx.stroke(); }
    const cx = 0.5 * s.W, cy = 0.62 * s.H;
    ctx.fillStyle = P.mid;
    ctx.beginPath(); ctx.ellipse(cx, cy, 300 * u, 70 * u, 0, 0, Math.PI * 2); ctx.fill();
    const land = wk.seg(t, 0.4, 1.4, 'quadIn');
    const y = wk.lerp(-0.1 * s.H, cy - 10 * u, land);
    S.hat(ctx, cx + (1 - land) * 200 * u, y, 110 * u, (1 - land) * 3);
    const sp = wk.seg(t, 1.4, 2.6);
    if (sp > 0) {
      ctx.strokeStyle = P.white;
      ctx.lineWidth = 3 * u;
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - sp; ctx.beginPath(); ctx.ellipse(cx, cy, (120 + i * 70) * u * sp, (30 + i * 16) * u * sp, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    S.finish(ctx, s);
    S.iris(ctx, s, 0.15 + 0.3 * wk.seg(t, 0, 0.8) * (1 - wk.seg(t, 2.6, 3.5)), [cx, cy - 40 * u]);
  },
});
