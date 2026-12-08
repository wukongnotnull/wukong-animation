// s04 —— 喷泡泡、定格、片尾卡
wk.shot({ render(ctx, t, s) { const g = s.gt - t; wk.film.scene(ctx, s, wk.film.views(s).full, { burst: g + s.cueIn('喷') }, { card: g + s.cueIn('定格') + 0.25 }); } });
