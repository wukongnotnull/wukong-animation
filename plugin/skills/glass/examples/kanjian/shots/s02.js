// s02 —— 镜头跟着透镜：放大、彩边、亮边
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), l0 = F.lensAt(s, 3.5), ln = F.lensAt(s, s.gt), near = { cx: ln.x, cy: ln.y, zoom: 1.9 }; const a = F.blend(V.full, { cx: l0.x, cy: l0.y, zoom: 1.9 }, 0.3); F.scene(ctx, s, t < 3 ? F.blend(a, near, wk.seg(t, 0, 1.6, 'sineOut')) : F.blend(near, V.mid, wk.seg(t, 3, 4, 'sineIn') * 0.3)); } });
