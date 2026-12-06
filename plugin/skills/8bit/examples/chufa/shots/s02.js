// s02 —— 卷动、跑步帧、跳跃、吃宝石
wk.shot({
  render(ctx, t, s) {
    const X = wk.px, F = wk.film;
    const jt = wk.seg(t, 2.6, 3.4), jump = Math.sin(Math.PI * jt) * 34;
    const got = F.level.gems.filter((x) => F.heroX(s.gt) + 6 >= x + 3).length;
    X.present(ctx, s, F.world(s, { jump, got, gems: got, points: got * 200 }), { bg: '#000' });
  },
});
