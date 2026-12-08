// s01 —— 雾中竹林、远山红日、侠客剪影、飘叶、前景竹、片名、叠化、武侠后期
wk.shot({ render(ctx, t, s) { const F = wk.film; F.wide(ctx, s, s.gt); wk.wuxia.dissolve(ctx, s, wk.seg(t, 3.7, 4.5, 'sineInOut'), (c) => F.closeups(c, s, s.gt)); wk.wuxia.finish(ctx, s); } });
