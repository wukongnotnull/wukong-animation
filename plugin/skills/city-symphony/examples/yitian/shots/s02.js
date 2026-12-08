// s02 —— 分屏、齿轮、车轮连杆、脚步、传送带冲压、节拍步进、叠印、片门抖动、城市交响曲后期
wk.shot({ render(ctx, t, s) { const F = wk.film, C = wk.citysym; C.weave(ctx, s); F.machines(ctx, s, s.gt, F.gutter(s)); C.superimpose(ctx, s, wk.seg(t, 3.0, 4.0, 'sineInOut'), (c) => F.clock(c, s, s.gt), 'source-over'); ctx.restore(); C.finish(ctx, s); } });
