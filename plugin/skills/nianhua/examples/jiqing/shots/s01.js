// s01 —— 粗纸、刷印、木纹、边框、娃娃、鲤鱼、祥云、荷、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.full, V.face, wk.seg(t, 2.8, 4, 'sineInOut'));
    wk.film.scene(ctx, s, view, { ink: wk.seg(t, 0.3, 1.6), red: wk.seg(t, 1.7, 2.7) });
  },
});
