// s03 —— 帽檐下的眼睛、分屏对峙、叠化、西部后期
wk.shot({ render(ctx, t, s) { const F = wk.film; F.eyes(ctx, s, s.gt); wk.western.dissolve(ctx, s, wk.seg(t, 2.0, 3.0, 'sineInOut'), (c) => F.duel(c, s, s.gt)); wk.western.finish(ctx, s); } });
