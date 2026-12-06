// s04 —— 对话框关闭、日程出现、小机器人跳起
wk.shot({
  render(ctx, t, s) {
    const L = wk.film.layout(s), V = wk.film.views(s);
    const k = wk.ease.sineInOut(wk.seg(t, 0, 1.0));
    const jump = Math.abs(Math.sin(Math.PI * wk.seg(t, 1.2, 2.6) * 2));
    wk.film.scene(ctx, s, wk.mascot.blend(V.input, V.full, k), {
      bot: { x: L.dlg.x - 50 * s.u, y: wk.lerp(L.dlg.y + L.dlg.h, L.floor + 300 * s.u, wk.seg(t, 0, 0.6)), pose: jump > 0.05 ? 'jump' : 'idle', jump },
      bubble: { text: '第三步：搞定！', k: wk.seg(t, 1.2, 1.4), count: wk.seg(t, 1.3, 1.9) },
      dlg: { k: 1 - wk.seg(t, 0, 0.4), typed: 10, focus: 0 },
      event: wk.seg(t, 0.5, 1.0),
    });
  },
});
