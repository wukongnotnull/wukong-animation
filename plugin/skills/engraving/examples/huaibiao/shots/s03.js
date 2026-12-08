// s03 —— 轮廓线（齿轮）、同心雕线与交叉线、转动的轮系与摆轮
wk.shot({
  render(ctx, t, s) {
    wk.film.scene(ctx, s, { ...wk.film.done('dial'), mvOut: wk.seg(t, 0.2, 1.8), mvShade: wk.seg(t, 1.2, 3.4) });
  },
});
