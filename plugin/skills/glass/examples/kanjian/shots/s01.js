// s01 —— 渐变底、细网格、大字；透镜从左边滑到字上
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), ln = F.lensAt(s, 3.5); F.scene(ctx, s, F.blend(V.full, { cx: ln.x, cy: ln.y, zoom: 1.9 }, wk.seg(t, 2.2, 3.5, 'sineIn') * 0.3)); } });
