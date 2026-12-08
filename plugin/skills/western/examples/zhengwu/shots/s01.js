// s01 —— 荒漠大远景、骑手、仙人掌、热浪、尘土、片名、叠化、西部后期
wk.shot({ render(ctx, t, s) { const F = wk.film; F.desert(ctx, s, s.gt); wk.western.dissolve(ctx, s, wk.seg(t, 3.5, 4.5, 'sineInOut'), (c) => F.street(c, s, s.gt)); wk.western.finish(ctx, s); } });
