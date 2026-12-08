// s04 —— 傍晚的桥、桥灯、车流、片门抖动、城市交响曲后期
wk.shot({ render(ctx, t, s) { const F = wk.film, C = wk.citysym; C.weave(ctx, s); F.dusk(ctx, s, s.gt); ctx.restore(); C.finish(ctx, s); } });
