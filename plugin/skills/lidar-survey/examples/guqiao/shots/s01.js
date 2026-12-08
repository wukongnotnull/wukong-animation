// s01 —— 扫描仪启动，点云一圈圈扫出河岸
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams(s.gt); F.scene(ctx, s, F.blend(C.wide, C.bridge, wk.seg(t, 2.4, 3.5, 'sineIn') * 0.25)); } });
