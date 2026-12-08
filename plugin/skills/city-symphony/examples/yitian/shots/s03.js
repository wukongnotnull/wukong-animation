// s03 —— 钟面、烟囱、叠印、片门抖动、城市交响曲后期
wk.shot({ render(ctx, t, s) { const F = wk.film, C = wk.citysym; C.weave(ctx, s); F.clock(ctx, s, s.gt); C.superimpose(ctx, s, wk.seg(t, 2.5, 3.5, 'sineInOut'), (c) => F.dusk(c, s, s.gt), 'source-over'); ctx.restore(); C.finish(ctx, s); } });
