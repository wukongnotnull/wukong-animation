// s01 —— 砸字、节拍：黑场，大字踩着节拍砸进来：更轻、更久、更安静
wk.shot({ render(ctx, t, s) {
  const L = wk.pl, T = s.gt, u = s.u, words = ['更轻', '更久', '更安静'], b = (n) => L.beat(n);
  L.stage(ctx, s, { glow: 0 });
  // 每两拍换一个词；最后一个词停到镜头结束并淡出
  words.forEach((w, i) => {
    const t0 = b(i * 2), t1 = i < 2 ? b(i * 2 + 2) : 3.5;
    if (T < t0 || T >= t1 + (i < 2 ? 0.15 : 0)) return;
    // 下一个词砸入后的 0.15 秒里，这个词还留着淡出，避免节拍点上出现空画面
    const k = (T - t0) / (60 / 120 * 0.6), out = (i === 2 ? 1 - wk.seg(T, 3.0, 3.5) : 1) * (1 - wk.seg(T, t1, t1 + 0.15));
    ctx.save(); ctx.globalAlpha = out; L.slam(ctx, s, w, k, { x: s.W / 2, y: s.H / 2, size: s.orientation === 'portrait' ? 180 : 240, gradient: i === 2 }); ctx.restore();
  });
  ctx.fillStyle = `rgba(255,255,255,${0.06 * L.pulse(T)})`; ctx.fillRect(0, 0, s.W, s.H);
} });
