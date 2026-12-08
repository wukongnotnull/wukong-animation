// s02 —— 挠头、符号、后退、下蹲（镜头跟着人）
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), a = wk.film.actor(s, s.gt); const near = { ...V.near, cx: a.x - 0.04 * s.W }; wk.film.scene(ctx, s, wk.film.blend(near, V.mid, wk.seg(t, 2.6, 4, 'sineInOut'))); } });
