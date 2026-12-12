// s03 —— 跟拍、标注：推近跟着小车，过桥时弹出标注
wk.shot({ render(ctx, t, s) {
  const F = wk.film, I = wk.iso, lerp = wk.lerp, seg = wk.seg, car = F.carAt(s.gt);
  const near = { target: [lerp(-1.2, 1.2, seg(t, 0, 4, 'sineInOut')), 0.4, 1.2], viewHeight: 7, azimuth: lerp(45, 38, seg(t, 0, 4, 'sineInOut')) };
  const v = F.blend(F.views.mid, near, seg(t, 0, 1.4, 'sineInOut'));
  const st = F.draw(ctx, s, v);
  I.callout(ctx, s, st.cam, [0.1, 0.15, 3.4], '小河', { alpha: seg(t, 0.9, 1.3) * (1 - seg(t, 3.2, 3.6)), side: -1, rise: 60 });
  I.callout(ctx, s, st.cam, [car[0], 0.9, car[2]], '早班车', { alpha: seg(t, 1.6, 2.0) * (1 - seg(t, 3.4, 3.8)), side: 1, rise: 110 });
} });
