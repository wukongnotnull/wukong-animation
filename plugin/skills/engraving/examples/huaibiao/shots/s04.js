// s04 —— 图版边框、引线标注、图号与图注
wk.shot({
  render(ctx, t, s) {
    wk.film.scene(ctx, s, {
      ...wk.film.done('all'),
      frame: wk.seg(t, 0.8, 2.2), labels: wk.seg(t, 1.6, 2.8), caption: wk.seg(t, s.cueIn('图注'), s.cueOut('图注')),
    });
  },
});
