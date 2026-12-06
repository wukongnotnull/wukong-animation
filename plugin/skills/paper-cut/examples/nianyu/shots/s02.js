// s02 —— 窗纸、鱼、剪开、月牙纹、揭换
wk.shot({
  render(ctx, t, s) {
    const J = wk.jianzhi, L = wk.film.layout(s);
    J.window(ctx, s);
    const on = wk.seg(t, 0, 0.6, 'sineInOut'), off = wk.seg(t, 3.4, 4, 'sineInOut');
    J.fish(ctx, s, { ...L.bigFish, alpha: on * (1 - off), cut: wk.seg(t, 0.7, 2.3, 'sineInOut'), scales: wk.seg(t, 2.4, 3.3), lift: 0.6 + 0.4 * wk.seg(t, 2.3, 2.7) + 1.2 * (1 - on) + 1.2 * off });
  },
});
