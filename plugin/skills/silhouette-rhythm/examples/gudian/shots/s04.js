// s04 —— 剪影人形、挥击曲线、白线（鼓槌）、色块脉动、同心圆波纹、波纹换色、小标题
wk.shot({
  render(ctx, t, s) {
    const S = wk.silhouette, F = wk.film, u = s.u, crash = s.cueIn('收槌') + s.start;
    const tt = Math.min(s.gt, crash + 0.5); // 收槌半秒后定格：之后每一帧都相同
    S.bg(ctx, s, 'sun');
    S.reveal(ctx, s, { x: 0.5 * s.W, y: 0.885 * s.H, k: F.open(t) }, () => F.drummer(ctx, s, tt, { theme: S.themes.sun, view: { cx: 900 * u, cy: 455 * u, zoom: 1.3 } }));
    F.rings(ctx, s, 2, 0.5 * s.W, 0.885 * s.H);
    if (s.gt >= crash) {
      S.title(ctx, '鼓点', 0.06 * s.W, 0.87 * s.H, 132 * u);
      S.line(ctx, [[0.06 * s.W, 0.9 * s.H], [0.06 * s.W + 264 * u, 0.9 * s.H]], { width: 10 * u });
    }
  },
});
