// s02 —— 主街、风滚草、热浪、尘土、叠化、西部后期
wk.shot({ render(ctx, t, s) { const F = wk.film; F.street(ctx, s, s.gt); wk.western.dissolve(ctx, s, wk.seg(t, 2.5, 3.5, 'sineInOut'), (c) => F.eyes(c, s, s.gt)); wk.western.finish(ctx, s); } });
