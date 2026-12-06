// s01 —— 界面、小机器人跳出、像素气泡
wk.shot({
  render(ctx, t, s) {
    const L = wk.film.layout(s), V = wk.film.views(s);
    const pop = wk.seg(t, 0.6, 1.1);
    wk.film.scene(ctx, s, V.full, { bot: { x: L.win.x + 520 * s.u, pose: pop < 1 ? 'jump' : 'idle', jump: Math.sin(Math.PI * pop) }, bubble: { text: '嗨，三步建个日程！', k: wk.seg(t, 1.2, 1.5), count: wk.seg(t, 1.3, 2.4) } });
  },
});
