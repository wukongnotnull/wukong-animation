// s04 —— 区域高亮、比分牌、定格压暗、手绘圈、聚光圆环、人名小牌
wk.shot({ render(ctx, t, s) { wk.film.play(ctx, s, { cone: 1, goal: wk.seg(t, s.cueIn('进球'), s.cueOut('进球')), hero: wk.seg(t, 1.8, 2.6) }); } });
