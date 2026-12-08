// s03 —— 爆炸、分数跳动、推近、街机后期
wk.shot({
  render(ctx, t, s) {
    const A = wk.arcade, X = wk.px, P = A.palette;
    const buf = X.buffer(A.W, A.H, P.black), g = buf.ctx;
    const hit = s.cueIn('命中');
    A.stars(g, s.gt);
    const pos = A.formation(g, { t: s.gt, dead: (i, j) => i === 3 && j === 1 && t > hit });
    const target = pos.find((p) => p.i === 3 && p.j === 1);
    const sx = 160 + Math.sin((4.5 + t) * 1.3) * 70;
    A.bullet(g, target.x, 150, target.y, wk.seg(t, hit - 0.6, hit));
    A.boom(g, target.x, target.y + 4, wk.seg(t, hit, hit + 0.9), 14);
    // 分数跳在被击落的那一格里，不压到上一排的敌机
    if (t > hit + 0.3 && t < hit + 1.7) X.text(g, '400', target.x + 1, target.y + 2 - Math.round((t - hit - 0.3) * 3), { color: P.white, align: 'center' });
    A.ship(g, sx, 152);
    A.hud(g, 1200 + (t > hit ? 400 : 0), 50000, s.gt);
    A.lives(g, 2);
    const z = 1 + 0.8 * wk.ease.sineInOut(wk.seg(t, 0, 1.2)) * (1 - wk.ease.sineInOut(wk.seg(t, 2.0, 3.5)));
    const k = (z - 1) / 0.8;
    X.present(ctx, s, buf, { view: { cx: wk.lerp(160, target.x, k), cy: wk.lerp(90, target.y + 10, k), zoom: z } });
    A.finish(ctx, s);
  },
});
