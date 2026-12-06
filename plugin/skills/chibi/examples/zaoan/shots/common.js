// 全片一场戏：团子蹦进来、挥手、接吐司、咬一口、跳起来加油。
(function () {
  const C = wk.chibi, R = wk.rig, seg = wk.seg, lerp = wk.lerp;
  const POSE = {
    stand: { armR: 0.25, armL: -0.25, foreR: 0.15, foreL: -0.15 },
    wave: { armR: 2.0, foreR: 0.5, armL: -0.25, foreL: -0.15 },
    hold: { armR: 0.2, foreR: -1.9, armL: -0.2, foreL: 1.9 },
    cheer: { armR: 2.1, foreR: 0.25, armL: -2.1, foreL: -0.25 },
  };
  function act(s, t) {
    const hop = (a, b, n, amp) => (t > a && t < b ? Math.abs(Math.sin(((t - a) / (b - a)) * Math.PI * n)) * amp : 0);
    let pose = R.mix(POSE.stand, POSE.wave, seg(t, 1.5, 1.9, 'sineInOut') * (1 - seg(t, 3.2, 3.6, 'sineInOut')));
    if (t > 1.9 && t < 3.2) pose = { ...pose, foreR: 0.5 + Math.sin((t - 1.9) * 12) * 0.35 };
    pose = R.mix(pose, POSE.hold, seg(t, 5.0, 5.5, 'sineInOut') * (1 - seg(t, 10.8, 11.3, 'sineInOut')));
    pose = R.mix(pose, POSE.cheer, seg(t, 11.6, 12.0, 'sineInOut'));
    const eyes = t < 1.5 ? 'open' : t < 3.3 ? 'happy' : t < 4.4 ? 'open' : t < 8.3 ? 'sparkle' : t < 10.6 ? 'happy' : t < 11.6 ? 'open' : 'happy';
    const mouth = t > 1.6 && t < 3.2 ? 'open' : t > 8.5 && t < 10.6 ? 'munch' : t > 11.8 ? 'open' : 'smile';
    return {
      x: lerp(0.3 * s.W, 0.5 * s.W, seg(t, 0, 1.4, 'sineInOut')),
      lift: hop(0, 1.4, 3, 46 * s.u) + hop(11.8, 14.2, 3, 70 * s.u),
      squash: Math.sin(t * 6) * 0.25 + (t > 8.5 && t < 10.6 ? Math.sin(t * 16) * 0.5 : 0),
      tilt: Math.sin(t * 1.6) * 0.05 + (t > 8.5 && t < 10.6 ? Math.sin(t * 16) * 0.03 : 0),
      pose, eyes, mouth, blush: t > 4.4 ? 0.9 : 0.6,
    };
  }
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, near: { cx: 0.5 * s.W, cy: 0.52 * s.H, zoom: 1.45 }, face: { cx: 0.5 * s.W, cy: 0.56 * s.H, zoom: 1.9 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const t = s.gt, u = s.u, a = act(s, t), Hh = 560 * u, ground = 0.88 * s.H;
      ctx.save();
      ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      C.bg(ctx, s, t);
      ctx.fillStyle = 'rgba(120,80,90,0.12)'; ctx.beginPath(); ctx.ellipse(a.x, ground + 6 * u, 150 * u * (1 - a.lift / (400 * u)), 22 * u, 0, 0, Math.PI * 2); ctx.fill();
      const g = C.girl(ctx, { x: a.x, ground, H: Hh, pose: a.pose, eyes: a.eyes, mouth: a.mouth, blush: a.blush, tilt: a.tilt, squash: a.squash, lift: a.lift, u });
      // 吐司：从右上飞来，落到两手之间；咬过之后缺一角
      const fly = seg(t, 4.0, 5.4, 'sineInOut');
      if (fly > 0 && t < 10.9) {
        const hx = (g.handR[0] + g.handL[0]) / 2, hy = (g.handR[1] + g.handL[1]) / 2 + 10 * u;
        const tx = lerp(1.1 * s.W, hx, fly), ty = lerp(0.1 * s.H, hy, fly) - Math.sin(fly * Math.PI) * 120 * u;
        ctx.save(); ctx.globalAlpha = 1 - seg(t, 10.5, 10.9); ctx.translate(tx, ty); ctx.rotate((1 - fly) * 4); C.toast(ctx, 0, 0, 110 * u, seg(t, 8.3, 8.5), u); ctx.restore();
      }
      for (let i = 0; i < 4; i++) C.sparkle(ctx, g.head[0] + [-260, 250, -200, 220][i] * u, g.head[1] + [-120, -160, 90, 60][i] * u, 34 * u, seg(t, 4.5 + i * 0.15, 5.0 + i * 0.15) * (1 - seg(t, 7.6, 8.0)));
      for (let i = 0; i < 3; i++) C.heart(ctx, g.head[0] + (i - 1) * 150 * u, g.head[1] - 150 * u, 26 * u, seg(t, 8.8 + i * 0.35, 10.4 + i * 0.35));
      for (let i = 0; i < 6; i++) C.sparkle(ctx, a.x + Math.cos(i * 1.05) * 420 * u, 0.42 * s.H + Math.sin(i * 1.05) * 260 * u, 40 * u, seg(t, 12.0 + i * 0.1, 12.5 + i * 0.1));
      C.bubble(ctx, '早安！', { x: g.head[0] + 330 * u, y: g.head[1] - 150 * u, size: 54 * u, k: seg(t, 1.7, 2.1) * (1 - seg(t, 3.1, 3.4)), u });
      C.bubble(ctx, '今天也加油！', { x: 0.5 * s.W, y: 0.13 * s.H, size: 60 * u, k: seg(t, 12.2, 12.7), u });
      ctx.restore();
    },
  };
})();
