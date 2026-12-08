// s03 —— 信封、邮票、邮戳、窗格光斑、焦点转移、字幕、收尾
wk.shot({
  render(ctx, t, s) {
    wk.film.render(ctx, s, 2);
    // 字幕放在左下的暗部：淡入、停住、在叠化前淡出
    const a = wk.seg(t, 1.1, 1.9, 'sineInOut') * (1 - wk.seg(t, 3.5, 4.1, 'sineInOut'));
    wk.darkdoc.caption(ctx, '1987 · 冬', { x: 0.08 * s.W, y: 0.84 * s.H, size: 46 * s.u, alpha: a, tracking: 0.5 });
    wk.darkdoc.finish(ctx, s);
  },
});
