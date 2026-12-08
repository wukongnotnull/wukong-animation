// s02 —— 分屏对峙、斗笠下的眼睛、剑柄上的手、叠化、武侠后期
wk.shot({ render(ctx, t, s) { const F = wk.film; F.closeups(ctx, s, s.gt); wk.wuxia.dissolve(ctx, s, wk.seg(t, 2.9, 3.5, 'sineInOut'), (c) => F.strike(c, s, s.gt)); wk.wuxia.finish(ctx, s); } });
