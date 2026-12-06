// s04 —— 缓拉回、天色渐亮、灯塔熄灯、船驶近
wk.shot({
  render(ctx, t, s) {
    const beam = Math.PI * 0.95 + (s.gt - 4.4) * 0.5;
    const d = wk.seg(t, 0.4, 3.4, 'sineInOut'), k = wk.ease.sineInOut(wk.seg(t, 0, 3.0));
    wk.onebit.present(ctx, s, wk.film.draw(s, { beam, beamOn: 1 - d, dawn: d, boatX: 103.2 + t * 8, lantern: 1 - d, view: { cx: wk.lerp(104, 160, k), cy: wk.lerp(122, 90, k), zoom: 1.8 - 0.8 * k } }));
  },
});
