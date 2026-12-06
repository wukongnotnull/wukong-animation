// 全片一场戏：纸布景升起，邮差一顿一顿地走到一座纸房子前，把信投进信箱。时间量化到每秒 12 格（一拍二）。
(function () {
  const U = wk.puppet, R = wk.rig, seg = wk.seg, lerp = wk.lerp;
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, near: { cx: 0.42 * s.W, cy: 0.6 * s.H, zoom: 1.5 }, mail: { cx: 0.6 * s.W, cy: 0.62 * s.H, zoom: 2.0 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const W = s.W, H = s.H, u = s.u, t = R.stepped(s.gt, 12), Hh = 330 * u, gy = 0.84 * H;
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      U.kraft(ctx, s);
      const scroll = Math.max(0, Math.min(t, 7.8) - 3.2) * 240 * u;
      U.stage(ctx, s, { rise: seg(t, 0.1, 1.8), scroll });
      // 房子从右边滑入
      const hx = lerp(1.3 * W, 0.72 * W, seg(t, 5.6, 7.8, 'sineInOut'));
      const slot = U.house(ctx, hx, gy + 6 * u, 250 * u, seg(t, 10.2, 10.8), u);
      // 邮差
      const x = lerp(-0.1 * W, 0.4 * W, seg(t, 0.9, 3.2)) + lerp(0, 0.085 * W, seg(t, 7.0, 8.2, 'sineInOut'));
      const walking = t < 8.2;
      const reach = seg(t, 8.6, 9.4, 'sineInOut') * (1 - seg(t, 10.0, 10.8, 'sineInOut'));
      const wave = seg(t, 11.6, 12.0, 'sineInOut');
      let pose = walking ? R.walk(t * 1.25, { stride: 0.55, arm: 0.6 }) : R.poses.stand;
      pose = R.mix(pose, { ...R.poses.stand, armR: 1.35, foreR: 0.25 }, reach);
      pose = R.mix(pose, { ...R.poses.wave, foreR: 0.7 + Math.sin(t * 9) * 0.35 }, wave);
      const def = R.humanoid(Hh);
      const J0 = R.solve(def, pose, { x, y: 0 });
      const low = Math.max(J0.footR.y1, J0.footL.y1, J0.shinR.y1, J0.shinL.y1);
      const J = R.solve(def, pose, { x, y: gy + 2 * u - low });
      const r = U.postman(ctx, J, Hh, u);
      // 信：先在手里，再滑进投信口
      if (t > 8.2 && t < 10.0) { const k = seg(t, 9.5, 9.9, 'sineInOut'); ctx.save(); ctx.globalAlpha = 1 - seg(t, 9.8, 10.0); U.letter(ctx, lerp(r.hand[0] + 20 * u, slot[0], k), lerp(r.hand[1] - 10 * u, slot[1], k), 70 * u, lerp(-0.3, 0, k), u); ctx.restore(); }
      U.title(ctx, '信到了', { x: 0.3 * W, y: 0.22 * H, size: 96 * u, k: seg(t, 12.2, 13.0), u });
      ctx.restore();
    },
  };
})();
