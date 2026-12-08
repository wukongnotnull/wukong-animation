// s01 —— 清晨的街、卷帘、片名、分格、片门抖动、城市交响曲后期
wk.shot({ render(ctx, t, s) { const F = wk.film, C = wk.citysym; C.weave(ctx, s); F.dawn(ctx, s, s.gt); const k = wk.seg(t, 3.0, 4.0, 'sineInOut'); C.superimpose(ctx, s, k, (c) => F.machines(c, s, s.gt, F.gutter(s) * k), 'source-over'); ctx.restore(); C.finish(ctx, s); } });
