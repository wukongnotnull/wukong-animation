// s01 —— 屏幕、打字输出、光标、终端后期
wk.shot({
  render(ctx, t, s) {
    const T = wk.term, u = s.u;
    T.screen(ctx, s);
    T.print(ctx, s, ['WUKONG-72 SYSTEM  v1.0', '(C) 1984 WUKONG LABS', '', 'MEMORY TEST ........ 640K OK', 'DISPLAY ............ CRT 80x25', 'LOADING SHELL ...'], { x: 110 * u, y: 110 * u, size: 40 * u, progress: wk.seg(t, 0.2, 3.4) });
    T.finish(ctx, s);
  },
});
