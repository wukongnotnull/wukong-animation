// s03 —— 顶块、金币弹出、分数
wk.shot({
  render(ctx, t, s) {
    const X = wk.px, F = wk.film, L = F.level;
    const scroll0 = 4.2 * F.SPEED;
    const walk = Math.min(t, 0.6) * F.SPEED, scroll = scroll0 + walk;
    const heroX = Math.min(60 + scroll, L.block[0] + 2);
    const hit = s.cueIn('顶块');
    const jt = wk.seg(t, hit - 0.35, hit + 0.35), jump = Math.sin(Math.PI * jt) * 30;
    const pose = jt > 0 && jt < 1 ? 'jump' : X.frame(['run1', 'run2'], s.gt, 10);
    const buf = F.world(s, { scroll, heroX, heroY: 96 - jump, pose, got: 4, coins: 4 + (t > hit + 0.3 ? 1 : 0), points: 800 + (t > hit + 0.6 ? 100 : 0), bump: wk.seg(t, hit, hit + 0.25), coin: wk.seg(t, hit, hit + 0.7), score: wk.seg(t, hit + 0.5, hit + 1.4) });
    const z = 1 + 0.7 * wk.ease.sineInOut(wk.seg(t, 0, 1.4)) * (1 - wk.ease.sineInOut(wk.seg(t, 2.0, 3.5)));
    X.present(ctx, s, buf, { bg: '#000', view: { cx: wk.lerp(128, L.block[0] - scroll + 8, z - 1 > 0 ? (z - 1) / 0.7 : 0), cy: wk.lerp(72, 80, (z - 1) / 0.7), zoom: z } });
  },
});
