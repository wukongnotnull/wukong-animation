// s02 —— 扫屏、台标角标、下三分之一字幕条、滚动条
wk.shot({ render(ctx, t, s) { wk.film.main(ctx, s, { bug: wk.seg(t, 0.3, 0.8), ticker: wk.seg(t, 0.3, 0.9), lower: wk.seg(t, s.cueIn('字幕条'), s.cueOut('字幕条')), out: wk.seg(t, 4.0, 4.5) }); } });
