// s03 —— 窗纸、鱼、揭换、缓推
wk.shot({
  render(ctx, t, s) {
    const J = wk.jianzhi;
    J.window(ctx, s);
    const full = { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
    const mid = { cx: s.W / 2, cy: 0.5 * s.H, zoom: 1.35 };
    const out = wk.seg(t, 2.4, 3.5);
    ctx.save();
    J.view(ctx, s, wk.film.blend(mid, full, wk.ease.sineInOut(out)));
    wk.film.pairFish(ctx, s, wk.seg(t, 0.2, 2.0), s.gt, out);
    ctx.restore();
  },
});
