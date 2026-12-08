// s02 —— 推到窗前：准星移到猫身上读出体温
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.full, V.win, 0.25); F.scene(ctx, s, t < 3 ? F.blend(a, V.win, wk.seg(t, 0, 1.8, 'sineOut')) : F.blend(V.win, V.mid, wk.seg(t, 3, 4, 'sineIn') * 0.25), { aim: 'cat', aimK: wk.seg(t, 1.4, 2.4, 'sineInOut') * (1 - wk.seg(t, 3.3, 4, 'sineInOut')) }); } });
