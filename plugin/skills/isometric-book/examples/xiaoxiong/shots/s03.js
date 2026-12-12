// s03 —— 小熊、翻页：推近小熊，翻过一页，抬头
wk.shot({ render(ctx, t, s) { const F = wk.film; F.draw(ctx, s, F.blend(F.mid, F.near, wk.seg(t, 0, 1.6, 'sineInOut'))); } });
