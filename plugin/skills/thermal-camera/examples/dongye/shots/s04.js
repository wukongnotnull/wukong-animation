// s04 —— 拉回全景，切到白热模式，片名
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.mid, V.full, wk.seg(t, 0, 1.6, 'sineInOut')), { aim: 'cup', aimK: 1 - wk.seg(t, 0, 1.2, 'sineInOut'), white: wk.seg(t, 0.6, 0.8) }); wk.thermal.title(ctx, '看见温度', { x: s.W / 2, y: 0.09 * s.H, size: 72 * s.u, alpha: wk.seg(t, 1.8, 2.6), tracking: 0.12 }); } });
