// s02 —— 卷动、跑步帧、跳跃、吃金币
wk.shot({
  render(ctx, t, s) {
    const X = wk.px, F = wk.film;
    const scroll = Math.max(0, (t - 0.3) * F.SPEED);
    const heroX = 60 + scroll;
    const jt = wk.seg(t, 2.6, 3.4), jump = Math.sin(Math.PI * jt) * 34;
    const pose = jt > 0 && jt < 1 ? 'jump' : X.frame(['run1', 'run2'], s.gt, 10);
    const got = Math.max(0, Math.min(4, Math.floor((heroX - 208) / 20) + 1));
    const buf = F.world(s, { scroll, heroX, heroY: 96 - jump, pose, got, coins: got, points: got * 200 });
    X.present(ctx, s, buf, { bg: '#000', view: { cx: 128, cy: 72, zoom: 1 } });
  },
});
