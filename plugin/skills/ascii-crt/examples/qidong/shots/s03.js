// s03 —— 打字输出、进度条、终端后期
wk.shot({
  render(ctx, t, s) {
    const T = wk.term, u = s.u;
    T.screen(ctx, s);
    T.print(ctx, s, ['> LOAD UNIVERSE.DAT', '  STARS     ..', '  PLANETS   ..', '  PEOPLE    ..'], { x: 160 * u, y: 260 * u, size: 46 * u, progress: wk.seg(t, 0, 1.0), cursor: false });
    ['STARS', 'PLANETS', 'PEOPLE'].forEach((nm, i) => T.bar(ctx, s, { x: 560 * u, y: 260 * u + (i + 1) * 46 * u * 1.25, size: 46 * u, k: wk.seg(t, 0.8 + i * 0.5, 2.2 + i * 0.4), cells: 24 }));
    T.finish(ctx, s);
  },
});
