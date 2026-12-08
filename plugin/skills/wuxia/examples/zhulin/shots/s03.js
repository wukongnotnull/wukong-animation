// s03 —— 慢动作、侠客剪影、剑光弧线、速度线、切叶悬停、失焦前景、叠化、武侠后期
wk.shot({ render(ctx, t, s) { const F = wk.film; F.strike(ctx, s, s.gt); wk.wuxia.dissolve(ctx, s, wk.seg(t, 3.4, 4.0, 'sineInOut'), (c) => F.land(c, s, s.gt)); wk.wuxia.finish(ctx, s); } });
