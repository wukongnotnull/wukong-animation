// s03 —— 胶片条、放大镜、负片翻正
wk.shot({
  render(ctx, t, s) {
    // 镜下的负片沿竖轴翻过来，镜像的负片变成正着的正片；之后放大镜挪开，镜头开始退回
    const flip17 = wk.seg(t, 0.7, 2.0, 'sineInOut');
    wk.film.scene(ctx, s, wk.film.camera(s, s.gt), { flip17, ...wk.film.loupeAway(s, s.gt) });
    wk.lighttable.finish(ctx, s);
  },
});
