// s02 —— 翻牌数字（静止取景）
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, V.num, { grid: 1, title: 1, sub: 1, num: wk.seg(t, s.cueIn('翻牌'), s.cueOut('翻牌')) }); } });
