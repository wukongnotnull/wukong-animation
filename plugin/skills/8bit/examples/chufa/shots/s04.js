// s04 —— 跑到烽火台、点火、STAGE CLEAR
wk.shot({
  render(ctx, t, s) {
    const X = wk.px, F = wk.film, P = wk.eightbit.palette;
    const clear = s.cueIn('过关');
    const leap = Math.sin(Math.PI * wk.seg(t, clear - 0.15, clear + 0.25)) * 14;
    const cheer = t > clear + 1 ? Math.abs(Math.sin((t - clear - 1) * Math.PI * 2.5)) * 6 : 0;
    const bonus = Math.floor(wk.seg(t, clear + 0.9, clear + 1.9) * 10) * 500;
    const buf = F.world(s, { jump: leap + cheer, got: 4, gems: 5, points: 900 + bonus, lit: wk.seg(t, clear, clear + 0.5) });
    if (t > clear + 0.1) {
      X.box(buf.ctx, 36, 26, 168, 24, { bg: P.navy, border: P.black, inner: P.stoneLight });
      X.text(buf.ctx, 'STAGE CLEAR!', 120, 32, { color: P.white, scale: 2, align: 'center', shadow: P.black, count: Math.ceil(12 * wk.seg(t, clear + 0.1, clear + 0.9)) });
      if (t > clear + 1 && Math.floor(s.gt * 4) % 2 === 0) { X.text(buf.ctx, '★', 41, 35, { color: P.gold }); X.text(buf.ctx, '★', 194, 35, { color: P.gold }); }
    }
    X.present(ctx, s, buf, { bg: '#000' });
  },
});
