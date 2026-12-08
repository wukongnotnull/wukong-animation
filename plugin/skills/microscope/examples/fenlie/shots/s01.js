// s01 —— 目镜视野、从模糊对焦到清晰、读数
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, V.low); } });
