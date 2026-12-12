// s04 —— 打字片名：一条看不到头的走廊，片名一个字一个字打出来
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s);
  wk.br.title(ctx, s, 'LEVEL 0', '第零层 · 后室录像带', { x: (s.orientation === 'portrait' ? 0.1 : 0.08) * s.W, y: 0.42 * s.H, k: wk.seg(t, 0.8, 2.0) });
} });
