// s03 —— 扫屏、全屏图表卡、天气图标、柱状图、滚动条
wk.shot({ render(ctx, t, s) { wk.film.weather(ctx, s, { card: wk.seg(t, 0.3, 1.5), cols: wk.seg(t, 0.7, 2.0), bars: wk.seg(t, s.cueIn('柱状'), s.cueOut('柱状')) }); } });
