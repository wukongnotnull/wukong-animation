// s03 —— 灯闪、跟踪噪声：头顶一盏灯闪了几下，画面出现跟踪噪声
wk.shot({ render(ctx, t, s) {
  const ph = Math.floor(t * 15), flick = t > 1.0 && t < 2.4 ? [1, 0.2, 1, 1, 0.1, 0.1, 1, 0.3, 1, 1, 1, 0.2][ph % 12] : 1;
  wk.film.draw(ctx, s, { flick, tracking: t > 1.4 && t < 2.2 ? 0.8 : 0 });
} });
