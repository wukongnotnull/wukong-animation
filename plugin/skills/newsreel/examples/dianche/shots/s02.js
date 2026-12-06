// s02 —— 旋转报纸、叠化、新闻片后期
wk.shot({
  render(ctx, t, s) {
    const N = wk.newsreel;
    ctx.fillStyle = N.palette.dark;
    ctx.fillRect(0, 0, s.W, s.H);
    N.paper(ctx, s, { masthead: '城 市 日 报', headline: '城里通电车了', progress: wk.seg(t, 0, s.cueIn('头条'), 'sineOut') });
    const x = wk.seg(t, 3.0, 4.0, 'sineInOut');
    if (x > 0) { ctx.save(); ctx.globalAlpha = x; N.street(ctx, s); N.tram(ctx, s, -0.25 * s.W, 0.83 * s.H); ctx.restore(); }
    N.finish(ctx, s);
  },
});
