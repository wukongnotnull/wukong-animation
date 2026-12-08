// s02 —— 换高倍（短暂失焦再对上），标出细胞核与胞膜
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.low, V.high, wk.seg(t, 0.1, 0.9, 'sineInOut')), { labels: [wk.seg(t, 1.4, 2.2) * (1 - wk.seg(t, 3.4, 3.9)), wk.seg(t, 1.9, 2.7) * (1 - wk.seg(t, 3.4, 3.9))] }); } });
