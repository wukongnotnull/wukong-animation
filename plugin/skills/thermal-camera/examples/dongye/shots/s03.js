// s03 —— 有人端着咖啡走过，准星跟着杯子，脚印渐凉
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.win, V.mid, 0.25); F.scene(ctx, s, F.blend(a, V.mid, wk.seg(t, 0, 1.8, 'sineOut')), { aim: 'cup', aimK: wk.seg(t, 0.6, 1.4, 'sineInOut') }); } });
