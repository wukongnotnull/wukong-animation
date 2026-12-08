// s03 —— 街景、电车、彩旗、人群涌入、新闻片后期
wk.shot({
  render(ctx, t, s) {
    const N = wk.newsreel, [dx, dy] = wk.post.weave(s);
    ctx.save();
    ctx.translate(dx, dy);
    N.street(ctx, s);
    N.bunting(ctx, s, s.gt);
    N.tram(ctx, s, wk.lerp(-0.25, 0.5, wk.seg(t, 0, 3.4, 'sineOut')) * s.W, 0.83 * s.H);
    const k = wk.seg(t, 2.4, 4.0, 'sineOut');
    if (k > 0) N.crowd(ctx, s, s.gt, { y: s.H + (1 - k) * 420 * s.u });
    ctx.restore();
    N.finish(ctx, s);
  },
});
