// s01 —— 剪影人形、挥击曲线、白线（鼓槌）、色块脉动、同心圆波纹、波纹换色
wk.shot({
  render(ctx, t, s) {
    const S = wk.silhouette, F = wk.film, [x, y] = F.snareAt(s);
    S.bg(ctx, s, 'amber');
    S.reveal(ctx, s, { x, y, k: F.open(t) }, () => F.drummer(ctx, s, s.gt, { theme: S.themes.amber }));
    S.swap(ctx, s, { theme: 'rose', x, y, k: F.cover(s, 0) });
    F.rings(ctx, s, 0, x, y);
  },
});
