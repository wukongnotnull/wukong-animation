// s04 —— 沿线出刀（坡顶的草）、灯色、星与月（灯光的光芒）、题字
wk.shot({
  render(ctx, t, s) {
    wk.film.take(ctx, s, { lamps: wk.seg(t, s.cueIn('亮灯'), s.cueOut('亮灯')), title: wk.seg(t, s.cueIn('题字'), s.cueOut('题字')) });
  },
});
