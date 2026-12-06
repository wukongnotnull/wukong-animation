// s04 —— 缓拉回、天色渐亮、灯塔熄灯、船驶近
wk.shot({
  render(ctx, t, s) {
    const beam = Math.PI * 0.95 + (s.gt - 4.4) * 0.5;
    const d = wk.seg(t, 0.4, 3.4, 'sineInOut'), k = wk.ease.sineInOut(wk.seg(t, 0, 3.0));
    wk.onebit.present(ctx, s, wk.film.draw(s, { beam, beamOn: 1 - d, dawn: d, boatX: 129 + t * 10, lantern: 1 - d , view: { cx: wk.lerp(130, 200, k), cy: wk.lerp(150, 112, k), zoom: 1.8 - 0.8 * k } }));
  },
});
