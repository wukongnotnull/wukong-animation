// s03 —— 绕到桥侧，测出跨度与拱高
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams(s.gt), a = F.blend(C.bridge, C.side, 0.25); F.scene(ctx, s, F.blend(a, C.side, wk.seg(t, 0, 2.0, 'sineOut')), { measure: [wk.seg(t, 1.2, 2.0, 'sineInOut'), wk.seg(t, 1.9, 2.6, 'sineInOut')] }); } });
