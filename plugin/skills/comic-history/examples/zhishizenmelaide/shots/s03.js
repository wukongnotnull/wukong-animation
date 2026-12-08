// s03 —— 迎光的纸、卡通太阳、闪光、标注、旁白字幕框
wk.shot({ render(ctx, t, s) { const g = s.gt - t; wk.film.sheet(ctx, s, s.gt, { ding: g + s.cueIn('叮') }); } });
