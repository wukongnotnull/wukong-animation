// s04 —— 传送带重排、数字翻牌、粗描边插画（书桌）、放大收尾
wk.shot({
  render(ctx, t, s) {
    const e = s.cueIn('放大');
    wk.film.scene(ctx, s, { i: 3, k: wk.seg(t, 0, 1.4), txt: wk.seg(t, 0.9, 1.8), a: wk.seg(t, s.cueIn('擦桌'), s.cueOut('擦桌')), end: wk.seg(t, e, s.cueOut('放大')), fin: wk.seg(t, e + 1.0, e + 1.9) });
  },
});
