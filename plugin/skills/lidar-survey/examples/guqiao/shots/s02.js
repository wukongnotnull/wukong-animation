// s02 —— 推到古桥：拱券、桥面、栏板浮现
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams(s.gt), a = F.blend(C.wide, C.bridge, 0.25); F.scene(ctx, s, t < 3 ? F.blend(a, C.bridge, wk.seg(t, 0, 2.2, 'sineOut')) : F.blend(C.bridge, C.side, wk.seg(t, 3, 4, 'sineIn') * 0.25)); } });
