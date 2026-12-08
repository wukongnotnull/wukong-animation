// s02 —— 挥击曲线、白线（鼓槌）、同心圆波纹、波纹换色
wk.shot({
  render(ctx, t, s) {
    const S = wk.silhouette, F = wk.film, P = S.palette, th = S.themes.rose, u = s.u, W = s.W, H = s.H, gt = s.gt;
    const cx = 0.5 * W, cy = 0.66 * H, rx = 0.37 * W, ry = rx * 0.5, [x0, y0] = F.snareAt(s);
    const hitR = [0.575 * W, 0.6 * H], hitL = [0.43 * W, 0.67 * H], pulse = S.pulse(gt, [...F.headR, ...F.headL], 9);
    S.bg(ctx, s, 'rose');
    S.reveal(ctx, s, { x: x0, y: y0, k: F.open(t) }, () => {
      // 鼓面外：每记重拍，浅色的圈从鼓边扩出去
      S.ripples(ctx, { x: cx, y: cy, t: gt, hits: F.headR, speed: 0.42 * W, life: 1.1, width: 30 * u, color: th.tint, squash: 0.5, r0: rx, rings: 2, gap: 0.16 });
      // 鼓：鼓身 + 鼓面（敲到时微微一颤）
      ctx.fillStyle = P.black;
      ctx.fillRect(cx - rx, cy, rx * 2, H);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx * (1 + 0.008 * pulse), ry * (1 + 0.03 * pulse), 0, 0, Math.PI * 2); ctx.fill();
      // 鼓面上：每一槌从落点荡开的波纹
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, cy, rx - 16 * u, ry - 10 * u, 0, 0, Math.PI * 2); ctx.clip();
      S.ripples(ctx, { x: hitR[0], y: hitR[1], t: gt, hits: F.headR, speed: 0.34 * W, life: 0.9, width: 12 * u, color: th.tint, squash: 0.5, rings: 3, gap: 0.09 });
      S.ripples(ctx, { x: hitL[0], y: hitL[1], t: gt, hits: F.headL, speed: 0.26 * W, life: 0.7, width: 8 * u, color: th.tint, squash: 0.5, rings: 2, gap: 0.09 });
      ctx.restore();
      // 两只前臂从上方两角伸进来，鼓槌交替落下（右手重拍、左手弱拍）
      const LEN = 470 * u;
      for (const [hit, hits, sd] of [[hitL, F.headL, -1], [hitR, F.headR, 1]]) {
        const v = S.swing(gt, hits, { rest: 0.3 }), a0 = Math.PI / 2 + sd * 0.6, a = a0 + sd * 0.72 * v;
        const hand = [hit[0] - Math.cos(a0) * LEN + sd * 26 * u * v, hit[1] - Math.sin(a0) * LEN - 96 * u * v];
        const elbow = [hand[0] + sd * (300 - 50 * v) * u, hand[1] - (330 + 40 * v) * u];
        wk.rig.capsule(ctx, { x0: elbow[0], y0: elbow[1], x1: hand[0], y1: hand[1] }, 150 * u, 84 * u, P.black);
        ctx.fillStyle = P.black; ctx.beginPath(); ctx.arc(hand[0], hand[1], 52 * u, 0, Math.PI * 2); ctx.fill();
        S.stick(ctx, hand[0], hand[1], a, LEN, 17 * u);
      }
    });
    S.swap(ctx, s, { theme: 'aqua', x: cx, y: 0.62 * H, k: F.cover(s, 1) });
    F.rings(ctx, s, 0, x0, y0);
    F.rings(ctx, s, 1, cx, 0.62 * H);
  },
});
