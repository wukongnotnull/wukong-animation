// s03 —— 圈出那瓶水
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.near, V.bottle, 0.25); F.scene(ctx, s, F.blend(a, V.bottle, wk.seg(t, 0, 1.6, 'sineOut')), { status: '⚠ 发现液体', alert: wk.seg(t, 0.5, 0.9), tool: 3 }); } });
