// s02 —— 推近看内容：电脑与电池、钥匙、雨伞（工具栏切到"增强"）
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.full, V.near, 0.25); F.scene(ctx, s, t < 3 ? F.blend(a, V.near, wk.seg(t, 0, 1.8, 'sineOut')) : F.blend(V.near, V.bottle, wk.seg(t, 3, 4, 'sineIn') * 0.25), { status: 'BAG 0127 · ANALYZING', tool: t > 1.6 ? 3 : 0 }); } });
