// s04 —— 字符大字、光标、终端后期
wk.shot({
  render(ctx, t, s) {
    const T = wk.term, u = s.u;
    T.screen(ctx, s);
    T.banner(ctx, 'HELLO', { x: 0.5 * s.W - 90 * 22 * 0.6 * u / 2, y: 260 * u, cols: 90, rows: 20, size: 22 * u, reveal: wk.seg(t, 0.1, 1.4) });
    T.print(ctx, s, ['> 你好，世界_'.replace('_', '')], { x: 110 * u, y: 0.8 * s.H, size: 44 * u, progress: wk.seg(t, 1.4, 2.4) });
    T.finish(ctx, s);
  },
});
