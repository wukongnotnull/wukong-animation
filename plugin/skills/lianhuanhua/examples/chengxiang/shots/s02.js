// s02 —— 翻到第 2 页：画框里推近到船身的记号
wk.shot({ render(ctx, t, s) { const F = wk.film; wk.lhh.turn(ctx, s, wk.seg(t, 0, 0.9), (c) => F.page(c, s, 0, 99, 1), (c) => F.page(c, s, 1, s.gt - F.START[1], wk.seg(t, 1.6, 4, 'sineInOut'))); } });
