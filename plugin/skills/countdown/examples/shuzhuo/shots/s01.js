// s01 —— 分屏版式、超大数字、粗描边插画（理线）、文字格、总进度
wk.shot({ render(ctx, t, s) { wk.film.scene(ctx, s, { i: 0, k: wk.seg(t, 0.1, 1.5), txt: wk.seg(t, 1.0, 1.9), dots: wk.seg(t, 1.0, 1.5), a: wk.seg(t, s.cueIn('理线'), s.cueOut('理线')) }); } });
