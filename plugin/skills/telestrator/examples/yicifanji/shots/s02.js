// s02 —— 定格压暗、手绘圈、聚光圆环、人名小牌、传球虚线、跑位实线、区域高亮、距离标注
wk.shot({ render(ctx, t, s) { wk.film.play(ctx, s, { ring: wk.seg(t, s.cueIn('圈出'), s.cueOut('圈出')), pass: wk.seg(t, s.cueIn('传球线'), s.cueOut('传球线')), runs: wk.seg(t, s.cueIn('跑位线'), s.cueOut('跑位线')), gap: wk.seg(t, s.cueIn('空当'), s.cueOut('空当')) }); } });
