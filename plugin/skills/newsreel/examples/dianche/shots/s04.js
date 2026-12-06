// s04 —— 街景、电车、彩旗、人群、新闻片后期
wk.shot({
  render(ctx, t, s) {
    const N = wk.newsreel, [dx, dy] = wk.post.weave(s);
    ctx.save();
    ctx.translate(dx, dy);
    N.street(ctx, s);
    N.bunting(ctx, s, s.gt);
    N.tram(ctx, s, 0.5 * s.W, 0.83 * s.H);
    N.crowd(ctx, s, s.gt);
    ctx.restore();
    N.finish(ctx, s);
  },
});
