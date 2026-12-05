// s04 —— 题款、印章
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, {
      branch: 1, leafLine: 1, flowerLine: 1, flowerColor: 1, leafColor: 1, birdLine: 1, birdColor: 1, head: -0.12,
      text: wk.seg(t, 0.3, 1.9),
      seal: wk.seg(t, s.cueIn('落印'), s.cueOut('落印')),
    });
  },
});
