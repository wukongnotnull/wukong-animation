// s03 —— 街景、电车、人群涌入、新闻片后期
wk.shot({
  render(ctx, t, s) {
    const N = wk.newsreel, [dx, dy] = wk.post.weave(s);
    ctx.save();
    ctx.translate(dx, dy);
    N.street(ctx, s);
    N.tram(ctx, s, wk.lerp(-0.25, 1.25, t / 4) * s.W, 0.83 * s.H);
    const k = wk.seg(t, 2.6, 4.0, 'sineOut');
    if (k > 0) N.crowd(ctx, s, s.gt, { y: s.H - 80 * s.u + (1 - k) * 520 * s.u });
    ctx.restore();
    N.finish(ctx, s);
  },
});
