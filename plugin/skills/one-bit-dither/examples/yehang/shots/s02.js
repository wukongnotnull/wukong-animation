// s02 —— 灯塔光束扫过、缓推向小船
wk.shot({
  render(ctx, t, s) {
    const on = wk.seg(t, s.cueIn('亮灯'), s.cueOut('亮灯'));
    const beam = Math.PI * 0.95 + (s.gt - 4.4) * 0.5;
    const k = wk.ease.sineInOut(wk.seg(t, 0, 4));
    wk.onebit.present(ctx, s, wk.film.draw(s, { beam, beamOn: on, boatX: 84 + t * 6 , view: { cx: wk.lerp(200, 130, k), cy: wk.lerp(112, 150, k), zoom: 1 + 0.8 * k } }));
  },
});
