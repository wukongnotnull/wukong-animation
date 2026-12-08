// s03 —— 反应镜头：球球的眼睛一档一档瞪大、惊叹号、汗滴
wk.shot({ render(ctx, t, s) { const g = s.gt - t; wk.film.scene(ctx, s, wk.film.views(s).close, { stare: [g + s.cueIn('瞪一'), g + s.cueIn('瞪二'), g + s.cueIn('瞪三')] }); } });
