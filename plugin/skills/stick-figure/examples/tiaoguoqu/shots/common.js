// 全片一场戏：火柴人在一页笔记本上走到沟前、想办法、助跑、跳过去。表演是全片时间的纯函数。
(function () {
  const S = wk.stick, R = wk.rig, V = wk.vg || null, P = wk.stick.palette;
  const seg = wk.seg, lerp = wk.lerp;
  function actor(s, t) {
    const W = s.W, u = s.u, st = R.poses;
    if (t < 3.0) return { x: lerp(0.08 * W, 0.46 * W, seg(t, 0, 3.0)), pose: R.walk(t * 1.6) };
    if (t < 5.2) return { x: 0.46 * W, pose: R.mix(R.mix(st.stand, st.think, seg(t, 3.0, 3.6, 'sineInOut')), st.stand, seg(t, 4.7, 5.2, 'sineInOut')), face: t > 4.4 ? 'o' : 'smile' };
    if (t < 6.6) return { x: lerp(0.46 * W, 0.3 * W, seg(t, 5.2, 6.6, 'sineInOut')), pose: R.walk(-(t - 5.2) * 1.5, { stride: 0.35 }) };
    if (t < 7.4) return { x: 0.3 * W, pose: R.mix(st.stand, st.crouch, seg(t, 6.6, 7.0, 'sineInOut')) };
    if (t < 8.8) return { x: lerp(0.3 * W, 0.5 * W, seg(t, 7.4, 8.8, 'quadIn')), pose: R.mix(st.crouch, R.run((t - 7.4) * 2.6), seg(t, 7.4, 7.7)) };
    if (t < 10.0) { const k = seg(t, 8.8, 10.0); return { x: lerp(0.5 * W, 0.72 * W, k), lift: Math.sin(Math.PI * k) * 170 * u, pose: R.mix(R.run(3.64), st.leap, seg(t, 8.8, 9.05)), face: 'o' }; }
    if (t < 10.6) return { x: 0.72 * W, pose: R.mix(st.crouch, st.stand, seg(t, 10.1, 10.6, 'sineInOut')) };
    if (t < 12.8) return { x: lerp(0.72 * W, 0.83 * W, seg(t, 10.6, 12.8, 'sineInOut')), pose: R.walk((t - 10.6) * 1.6) };
    return { x: 0.83 * W, lift: Math.abs(Math.sin((t - 12.8) * 5)) * 34 * u, pose: R.mix(st.stand, st.cheer, seg(t, 12.8, 13.1)) };
  }
  wk.film = {
    actor,
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, near: { cx: 0.42 * s.W, cy: 0.6 * s.H, zoom: 1.8 }, mid: { cx: 0.58 * s.W, cy: 0.56 * s.H, zoom: 1.35 } }; },
    scene(ctx, s, v) {
      const W = s.W, H = s.H, u = s.u, t = s.gt, gy = 0.76 * H, hh = 230 * u;
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      S.paper(ctx, s);
      // 地面：左岸、沟、右岸
      S.line(ctx, [[0, gy], [0.52 * W, gy], [0.53 * W, gy + 200 * u]], { width: 7 * u, k: seg(t, 0, 0.9) });
      S.line(ctx, [[0.65 * W, gy + 200 * u], [0.66 * W, gy], [W, gy]], { width: 7 * u, k: seg(t, 0.5, 1.4) });
      S.flag(ctx, 0.9 * W, gy, 170 * u, t, { width: 7 * u, k: seg(t, 1.2, 1.8) });
      // 跳跃的虚线轨迹
      if (t > 8.8) { const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push([lerp(0.5 * W, 0.72 * W, k), gy - hh * 0.55 - Math.sin(Math.PI * k) * 170 * u]); } S.line(ctx, pts, { width: 4 * u, dash: [10 * u, 14 * u], color: P.accent, k: seg(t, 8.8, 10.0) }); }
      const a = actor(s, t);
      const def = R.humanoid(hh);
      // 先在原点解一次，找到最低的脚，再整体平移让脚踩在地面线上（跳起时加 lift）
      const J0 = R.solve(def, a.pose, { x: a.x, y: 0 });
      const low = Math.max(J0.footR.y1, J0.footL.y1, J0.shinR.y1, J0.shinL.y1);
      const J = R.solve(def, a.pose, { x: a.x, y: gy - 4 * u - low - (a.lift ?? 0) });
      S.figure(ctx, J, { width: 7 * u, head: hh * 0.095, face: a.face || 'smile' });
      const hx = J.head.x1, hy = J.head.y1;
      S.mark(ctx, '?', { x: hx + 60 * u, y: hy - 70 * u, size: 110 * u, k: seg(t, 3.5, 3.8) * (1 - seg(t, 4.3, 4.5)) });
      S.mark(ctx, '!', { x: hx + 50 * u, y: hy - 80 * u, size: 120 * u, k: seg(t, 4.5, 4.8) * (1 - seg(t, 5.3, 5.5)) });
      S.mark(ctx, '耶！', { x: hx - 20 * u, y: hy - 130 * u, size: 110 * u, k: seg(t, 13.0, 13.3) });
      ctx.restore();
      S.mark(ctx, '跳过去', { x: 0.2 * W, y: 0.14 * H, size: 90 * u, color: P.ink, rot: -0.04, k: seg(t, 0.8, 1.2) });
    },
  };
  void V;
})();
