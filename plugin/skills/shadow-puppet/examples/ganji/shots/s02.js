// s02 —— 影人颠步、操纵杆、扁担与筐
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.mid, V.near, wk.seg(t, 2.4, 4, 'sineInOut'))); } });
