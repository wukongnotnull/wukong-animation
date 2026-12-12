// s03 —— 点缀色、配景、图注：入口的橙色雨棚落下，小人与树，标注
wk.shot({ render(ctx, t, s) {
  const F = wk.film, { st } = F.draw(ctx, s, F.cam(s.gt)), seg = wk.seg;
  wk.wm.note(ctx, s, wk.three.project(st.cam, [0.6, F.TOP + 0.95, 3.4], s), '入口雨棚', 'ENTRANCE CANOPY', { alpha: seg(t, 1.4, 1.9), dx: 140, dy: -110 });
  wk.wm.note(ctx, s, wk.three.project(st.cam, [-2.6, F.TOP + 3.4, -1.0], s), '观景塔', 'VIEWING TOWER · 3F', { alpha: seg(t, 1.9, 2.4), dx: -140, dy: -50 });
} });
