// s04 —— 日照、标题：太阳从早到晚扫过，影子转动；片名
wk.shot({ render(ctx, t, s) {
  const F = wk.film, { sunH } = F.draw(ctx, s, F.cam(s.gt)), seg = wk.seg, u = s.u, portrait = s.orientation === 'portrait';
  wk.wm.title(ctx, s, '一座馆', 'WHITE MODEL · 白模', { x: (portrait ? 0.1 : 0.07) * s.W, y: (portrait ? 0.12 : 0.17) * s.H, alpha: seg(t, 1.2, 1.9) });
  const hh = Math.floor(sunH), mm = Math.floor((sunH - hh) * 60);
  ctx.save(); ctx.globalAlpha = seg(t, 0.2, 0.6); ctx.fillStyle = wk.wm.palette.ink; ctx.font = wk.font('Inter', 30 * u, '600'); ctx.textAlign = 'right'; ctx.letterSpacing = `${3 * u}px`;
  ctx.fillText(`日照 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, (portrait ? 0.9 : 0.93) * s.W, (portrait ? 0.9 : 0.9) * s.H); ctx.restore();
} });
