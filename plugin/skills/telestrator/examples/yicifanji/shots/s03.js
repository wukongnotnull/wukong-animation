// s03 —— 按线播放、传球虚线、跑位实线、机位跟球
wk.shot({ render(ctx, t, s) { wk.film.play(ctx, s, { ring: 1, pass: 1, runs: 1, gap: 1, cone: wk.seg(t, 3.4, 3.9) }); } });
