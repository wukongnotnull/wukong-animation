// s03 —— 敲铃、宝石弹出、分数
wk.shot({
  render(ctx, t, s) {
    const B = wk.eightbit, X = wk.px, F = wk.film, L = F.level;
    const hit = s.cueIn('敲铃');
    const jump = Math.sin(Math.PI * wk.seg(t, hit - 0.35, hit + 0.35)) * (B.BELL_H - 16);
    const ring = wk.seg(t, hit, hit + 1.2), swing = ring > 0 && ring < 1 ? Math.sin(ring * Math.PI * 5) * (1 - ring) : 0;
    const buf = F.world(s, { jump, got: 4, gems: 4 + (t > hit + 0.7 ? 1 : 0), points: 800 + (t > hit + 0.7 ? 100 : 0), swing, pop: wk.seg(t, hit, hit + 0.7), plus: wk.seg(t, hit + 0.5, hit + 1.4) });
    const k = wk.ease.sineInOut(wk.seg(t, 0, 1.4)) * (1 - wk.ease.sineInOut(wk.seg(t, 2.0, 3.5)));
    X.present(ctx, s, buf, { bg: '#000', view: F.view(wk.lerp(B.W / 2, L.bell - F.scroll(s.gt) + 6, k), wk.lerp(B.H / 2, 82, k), 1 + 0.7 * k) });
  },
});
