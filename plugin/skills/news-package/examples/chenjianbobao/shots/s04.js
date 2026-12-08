// s04 —— 扫屏、演播室底、斜向条带、定版、滚动条
wk.shot({ render(ctx, t, s) { wk.film.slate(ctx, s, { bands: wk.seg(t, 0.3, 2.0), title: wk.seg(t, 0.5, 2.3), en: 'SEE YOU TOMORROW', sub: '明早 07:30 再见', ticker: 1 }); } });
