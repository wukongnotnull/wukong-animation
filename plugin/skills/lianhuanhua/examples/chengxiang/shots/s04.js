// s04 —— 翻到第 4 页：称石头
wk.shot({ render(ctx, t, s) { const F = wk.film; wk.lhh.turn(ctx, s, wk.seg(t, 0, 0.9), (c) => F.page(c, s, 2, 99, 1), (c) => F.page(c, s, 3, s.gt - F.START[3], wk.seg(t, 0.5, 4, 'sineInOut'))); } });
