// s03 —— 对话框逐字出现
wk.shot({
  render(ctx, t, s) {
    const lines = ['勇者，北边的森林里出现了怪物。', '先带上屋前宝箱里的东西吧。'];
    const buf = wk.film.draw(s, { hx: 220, hy: 84, dir: 'down' });
    const z = 1.6 + 0.2 * wk.ease.sineInOut(wk.seg(t, 0, 3.0));
    wk.px.present(ctx, s, buf, { bg: '#000', view: { cx: 227, cy: wk.lerp(90, 100, wk.seg(t, 0, 1.2, 'sineInOut')), zoom: Math.min(z, 1.6 + 0.2) } });
    wk.px.present(ctx, s, wk.film.ui(s, { dialog: { name: '村长', lines, count: Math.floor(wk.seg(t, 0.7, 3.2) * 30), t: s.gt, rise: wk.seg(t, 0, 0.6) } }), { overlay: true });
  },
});
