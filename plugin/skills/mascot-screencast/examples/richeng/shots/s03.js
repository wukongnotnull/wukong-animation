// s03 —— 对话框输入、光标、推近
wk.shot({
  render(ctx, t, s) {
    const L = wk.film.layout(s), V = wk.film.views(s);
    const save = s.cueIn('保存');
    const k = wk.ease.sineInOut(wk.seg(t, 0, 1.6));
    const typed = Math.floor(wk.seg(t, 1.3, 2.9) * 10);
    wk.film.scene(ctx, s, wk.mascot.blend(V.btn, V.input, k), {
      bot: { x: L.dlg.x - 50 * s.u, y: L.dlg.y + L.dlg.h, pose: t < save - 0.3 ? 'idle' : 'point' },
      bubble: { text: '第二步：写下来', k: wk.seg(t, 0.1, 0.3) * (1 - wk.seg(t, 1.1, 1.3)), count: wk.seg(t, 0.2, 0.8) },
      dlg: { k: 1, typed, focus: 1, okPress: wk.seg(t, save, save + 0.1) * (1 - wk.seg(t, save + 0.2, save + 0.35)) },
    });
  },
});
