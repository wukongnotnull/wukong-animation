// s04 —— 宝箱、道具获得提示
wk.shot({
  render(ctx, t, s) {
    const q = wk.seg(t, 0, 1.6);
    const hx = wk.lerp(220, 49, q), hy = wk.lerp(84, 86, q);
    const open = wk.seg(t, s.cueIn('开箱'), s.cueOut('开箱'));
    const buf = wk.film.draw(s, { hx, hy, dir: q < 1 ? 'down' : 'up', step: q < 1 ? Math.floor(s.gt * 6) : 0, chest: open });
    const z = 1.8 - 0.8 * wk.ease.sineInOut(wk.seg(t, 0, 1.6));
    wk.px.present(ctx, s, buf, { bg: '#000', view: { cx: wk.lerp(227, 160, (1.8 - z) / 0.8), cy: wk.lerp(100, 90, (1.8 - z) / 0.8), zoom: z } });
    wk.px.present(ctx, s, wk.film.ui(s, { banner: { text: '获得了 木剑！', k: wk.seg(t, s.cueIn('开箱') + 0.2, s.cueIn('开箱') + 0.7) } }), { overlay: true });
  },
});
