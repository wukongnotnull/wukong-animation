// s04 —— 公式、高亮框：写出公式 S = πr²，框起来；片名
wk.shot({ render(ctx, t, s) {
  const { box } = wk.film.draw(ctx, s), E = wk.ex, P = E.palette, seg = wk.seg, u = s.u, p = s.orientation === 'portrait';
  E.measure(ctx, s, [box.left, box.bottom], [box.right, box.bottom], 'πr', { offset: 50 });
  E.measure(ctx, s, [box.left, box.bottom], [box.left, box.top], 'r', { offset: -50, color: P.red });
  const fy = (p ? 0.68 : 0.84) * s.H;
  const w = E.formula(ctx, s, [['S', P.chalk, true], ['=', P.chalk], ['π', P.yellow, true], ['r', P.yellow, true], ['×', P.chalk], ['r', P.red, true], ['=', P.chalk], ['πr²', P.blue, true]], { x: s.W / 2, y: fy, size: p ? 72 : 88, k: seg(t, 0.2, 1.6) });
  E.box(ctx, s, s.W / 2 - w / 2 - 30 * u, fy - 100 * u, w + 60 * u, 130 * u, seg(t, 1.6, 2.4));
  ctx.save(); ctx.globalAlpha = seg(t, 2.2, 2.8); ctx.fillStyle = P.chalk; ctx.font = wk.font('Noto Sans SC', 56 * u, '900'); ctx.textAlign = 'left'; ctx.fillText('圆的面积', 70 * u, 110 * u);
  ctx.fillStyle = P.mute; ctx.font = wk.font('Inter', 22 * u, '700'); ctx.letterSpacing = `${5 * u}px`; ctx.fillText('SCIENCE EXPLAINER · 科普讲解', 74 * u, 152 * u); ctx.restore();
} });
