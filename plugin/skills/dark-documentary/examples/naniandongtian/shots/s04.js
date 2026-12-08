// s04 —— 墙面、窗、体积光、浮尘、字幕、收尾
wk.shot({
  render(ctx, t, s) {
    wk.film.render(ctx, s, 3);
    // 窗光慢慢暗下去，片名在窗右侧的暗墙上淡入
    const k = wk.seg(t, s.cueIn('片名'), s.cueOut('片名'), 'sineInOut');
    wk.darkdoc.caption(ctx, '那年冬天', { x: 0.66 * s.W, y: 0.36 * s.H, size: 66 * s.u, alpha: k, tracking: 0.62, align: 'center', weight: '300' });
    wk.darkdoc.caption(ctx, '一部虚构的短片', { x: 0.66 * s.W, y: 0.44 * s.H, size: 24 * s.u, alpha: k * 0.8, tracking: 0.8, align: 'center' });
    wk.darkdoc.finish(ctx, s);
  },
});
