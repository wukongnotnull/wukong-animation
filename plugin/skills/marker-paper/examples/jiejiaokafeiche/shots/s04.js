// s04 —— 马克笔平涂（地面投影、车轮、立牌）、树冠、大笔触（天空）、白色高光笔、落款
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.mid, V.full, wk.seg(t, 0, 1.2, 'sineInOut')), {
      guide: 1, line: 1, lettering: 1, awning: 1, sign: 1, body: 1, side: 1, inside: 1, counter: 1, cups: 1, menu: 1, steam: 1, gel1: 1,
      shadow: wk.seg(t, 0.3, 1.2), wheels: wk.seg(t, 0.7, 1.3), board: wk.seg(t, 1.0, 1.5),
      tree: wk.seg(t, 1.1, 2.0), treeLine: wk.seg(t, 1.7, 2.3), sky: wk.seg(t, 1.9, 2.6),
      gel2: wk.seg(t, 2.4, 2.9), caption: wk.seg(t, s.cueIn('落款'), s.cueOut('落款')),
    });
  },
});
