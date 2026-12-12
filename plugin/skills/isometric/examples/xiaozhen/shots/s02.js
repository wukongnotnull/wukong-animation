// s02 —— 弹出：房子一栋栋长出来，树冒出来
wk.shot({ render(ctx, t, s) { const F = wk.film; F.draw(ctx, s, F.blend(F.views.full, F.views.mid, 0.15 + 0.85 * wk.seg(t, 0, 2.2, 'sineInOut'))); } });
