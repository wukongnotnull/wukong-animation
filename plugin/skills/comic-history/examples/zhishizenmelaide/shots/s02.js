// s02 —— 嗖、Q 版小人、石臼与纸浆槽、标注、旁白字幕框、年代标签
wk.shot({ render(ctx, t, s) { const g = s.gt - t; wk.film.paper(ctx, s, s.gt, { zip: g + s.cueIn('嗖一'), hit: [g + s.cueIn('咚一'), g + s.cueIn('咚二'), g + s.cueIn('咚三')], dip: g + s.cueIn('捞'), lift: g + s.cueOut('捞') }); } });
