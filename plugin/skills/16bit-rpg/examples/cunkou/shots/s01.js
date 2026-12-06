// s01 —— 地图、图块、房子、树、地名牌
wk.shot({
  render(ctx, t, s) {
    const buf = wk.film.draw(s, { hx: 132, hy: 172, dir: 'up', sign: wk.seg(t, 0.6, 1.6) });
    wk.px.present(ctx, s, buf, { bg: '#000' });
  },
});
