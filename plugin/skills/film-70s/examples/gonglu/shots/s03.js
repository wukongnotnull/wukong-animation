// s03 —— 变焦推拉、旅行车、扬尘、光斑、70 年代后期
wk.shot({
  render(ctx, t, s) {
    const S = wk.seventies, H = s.H, hz = 0.5 * H;
    const q = wk.seg(t, 0, 3.5);
    const y = wk.lerp(hz + 0.18 * H, hz + 0.12 * H, q), w = wk.lerp(150, 110, q) * s.u;
    // 70 年代的变焦镜头：推到车尾，停一下，再拉回
    const z = 1 + 1.6 * wk.ease.sineInOut(wk.seg(t, 0, 1.6)) * (1 - wk.ease.sineInOut(wk.seg(t, 2.3, 3.5)));
    ctx.save();
    ctx.translate(s.W / 2, y - w * 0.3);
    ctx.scale(z, z);
    ctx.translate(-s.W / 2, -(y - w * 0.3));
    S.road(ctx, s, { sun: 0.3 - 0.02 * t, dash: 2.4 + t * 0.6 });
    S.dust(ctx, s.W / 2, y - w * 0.1, w * 0.6, s.gt);
    S.car(ctx, { x: s.W / 2, y, w, plate: '1974', u: s.u });
    ctx.restore();
    S.flare(ctx, s, 0.62 * s.W, 0.36 * s.H, 0.5 + 0.3 * Math.sin(t));
    S.finish(ctx, s);
  },
});
