// s03 —— 三张磨砂卡片升起，卡片上的字浮在玻璃表面
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), l0 = F.lensAt(s, 7.5), a = F.blend({ cx: l0.x, cy: l0.y, zoom: 1.9 }, V.mid, 0.3); F.scene(ctx, s, F.blend(a, V.mid, wk.seg(t, 0, 1.6, 'sineOut'))); } });
