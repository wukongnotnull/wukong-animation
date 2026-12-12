// s02 —— 天色、台灯：窗外天黑了，台灯亮起
wk.shot({ render(ctx, t, s) { const F = wk.film; F.draw(ctx, s, F.blend(F.full, F.mid, 0.15 + 0.85 * wk.seg(t, 0, 2, 'sineInOut'))); } });
