// s04 —— 窗纸、斗方、鱼、剪纸字、洒金
wk.shot({
  render(ctx, t, s) {
    const J = wk.jianzhi, L = wk.film.layout(s);
    J.window(ctx, s);
    J.goldFlecks(ctx, s, { alpha: 0.7 * wk.seg(t, 2.0, 3.0) });
    wk.film.pairFish(ctx, s, 1, s.gt);
    J.doufang(ctx, s, { ...L.fu, text: '福', reveal: wk.seg(t, s.cueIn('福'), s.cueOut('福'), 'sineInOut'), lift: 1 });
    J.title(ctx, s, '年年有余', { ...L.title, progress: wk.seg(t, 1.5, 2.6) });
  },
});
