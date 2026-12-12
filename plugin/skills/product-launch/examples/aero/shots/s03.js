// s03 —— 打开、参数：盖子打开，指示灯亮，三个参数依次滚出来
wk.shot({ render(ctx, t, s) {
  const F = wk.film, L = wk.pl, seg = wk.seg, p = s.orientation === 'portrait'; F.draw(ctx, s, F.cam(s.gt));
  const xs = p ? [0.5, 0.5, 0.5] : [0.14, 0.14, 0.14], ys = p ? [0.68, 0.78, 0.88] : [0.3, 0.55, 0.8], align = p ? 'center' : 'left';
  [[36, '小时', '总续航'], [4.6, '克', '单只重量'], [48, 'dB', '降噪深度']].forEach(([v, un, lb], i) => {
    const b0 = L.beat(16 + i * 2) - 7.5;
    L.spec(ctx, s, v, un, lb, seg(t, b0, b0 + 1.0), { x: xs[i] * s.W, y: ys[i] * s.H, decimals: v % 1 ? 1 : 0, align });
  });
  L.disclaimer(ctx, s);
} });
