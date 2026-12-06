// s02 —— 大图内的小动作（落日、窗灯）、图注（静止取景）
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, V.photo, { photo: 1, label: 1, head: 1, folio: 1, sun: wk.seg(t, 0, 3.4, 'sineInOut'), lit: 0.15 + 0.85 * wk.seg(t, 0.4, 3.2), cap: wk.seg(t, 1.0, 1.6) }); } });
