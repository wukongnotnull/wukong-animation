// s04 —— 卷动到旗杆、降旗、STAGE CLEAR
wk.shot({
  render(ctx, t, s) {
    const X = wk.px, F = wk.film, L = F.level, P = wk.eightbit.palette;
    const scroll = Math.min(4.2 * F.SPEED + 0.6 * F.SPEED + t * F.SPEED * 1.4, L.flag - 160);
    const heroX = Math.min(60 + scroll + t * 30, L.flag - 10);
    const at = heroX >= L.flag - 10;
    const clear = s.cueIn('过关');
    const pose = at ? 'jump' : X.frame(['run1', 'run2'], s.gt, 10);
    const buf = F.world(s, { scroll, heroX, heroY: at ? 96 - 60 * (1 - wk.seg(t, clear - 0.6, clear)) : 96, pose, got: 4, coins: 5, points: 900 + (t > clear ? 5000 : 0), flag: wk.seg(t, clear - 0.6, clear) });
    if (t > clear) X.text(buf.canvas.getContext('2d'), 'STAGE CLEAR!', 128, 54, { color: P.white, scale: 2, align: 'center', shadow: P.black, count: Math.ceil(12 * wk.seg(t, clear, clear + 0.8)) });
    X.present(ctx, s, buf, { bg: '#000' });
  },
});
