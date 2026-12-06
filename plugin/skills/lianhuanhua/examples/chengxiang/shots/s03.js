// s03 —— 翻到第 3 页：石头一块块垒上去，船沉到记号
wk.shot({ render(ctx, t, s) { const F = wk.film; wk.lhh.turn(ctx, s, wk.seg(t, 0, 0.9), (c) => F.page(c, s, 1, 99, 1), (c) => F.page(c, s, 2, s.gt - F.START[2], wk.seg(t, 1.0, 3.3, 'sineInOut'))); } });
