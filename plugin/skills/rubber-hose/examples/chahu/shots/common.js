// 全片一场戏：茶壶先生走进来、踩拍子、掀壶盖、吹口哨、跳舞。表演与节拍都由全片时间决定。
(function () {
  const H = wk.rubber, seg = wk.seg, lerp = wk.lerp, BPM = 132, BEAT = 60 / BPM;
  const mixp = (a, b, k) => a.map((p, i) => [lerp(p[0], b[i][0], k), lerp(p[1], b[i][1], k)]);
  function act(s, t) {
    const W = s.W, S = 120 * s.u, leg = 0.9 * S, by = -(leg + 0.85 * S), p = (t / BEAT) * Math.PI;
    const walking = 1 - seg(t, 2.8, 3.3);
    const x = lerp(-0.12 * W, 0.5 * W, seg(t, 0, 3.2, 'sineOut')) + Math.sin((t - 11) * 1.6) * 0.07 * W * seg(t, 11, 11.6);
    const step = (q) => [0.5 * S * Math.sin(q) * walking, -Math.max(0, Math.cos(q)) * 0.35 * S * walking - Math.max(0, Math.sin(q)) * 0.1 * S * (1 - walking)];
    const fR = step(p), fL = step(p + Math.PI);
    const feet = [[-0.4 * S + fL[0], fL[1]], [0.4 * S + fR[0], fR[1]]];
    const walkH = [[-0.8 * S + 0.35 * S * Math.sin(p), by + 0.75 * S], [0.8 * S - 0.35 * S * Math.sin(p), by + 0.75 * S]];
    const hip = [[-0.95 * S, by + 0.55 * S], [0.95 * S, by + 0.55 * S]];
    const lidK = seg(t, 5.0, 5.4, 'sineInOut') * (1 - seg(t, 6.4, 6.8, 'sineInOut'));
    const tip = [[-0.95 * S, by + 0.55 * S], [0.1 * S, by - 1.15 * S - lidK * 0.45 * S]];
    const dance = [[-1.3 * S, by - 0.3 * S - 0.5 * S * Math.sin(p)], [1.3 * S, by - 0.3 * S + 0.5 * S * Math.sin(p)]];
    let hands = mixp(walkH, hip, seg(t, 3.0, 3.6, 'sineInOut'));
    hands = mixp(hands, tip, seg(t, 4.5, 5.0, 'sineInOut') * (1 - seg(t, 6.8, 7.3, 'sineInOut')));
    hands = mixp(hands, dance, seg(t, 10.6, 11.4, 'sineInOut'));
    const lift = Math.sin(seg(t, 5.0, 6.8) * Math.PI) > 0 ? lidK : 0;
    const blink = Math.max(seg(t, 8.1, 8.2) * (1 - seg(t, 8.25, 8.4)), seg(t, 13.6, 13.7) * (1 - seg(t, 13.8, 13.95)));
    const whistle = seg(t, 8.6, 8.8) * (1 - seg(t, 10.6, 10.8));
    return { x, S, feet, hands, lid: lift, blink, mouth: whistle > 0.5 ? 'o' : 'smile', whistle, squash: H.beat(t, BPM).squash, scroll: lerp(0, 0.5 * W, seg(t, 0, 3.2, 'sineOut')) };
  }
  wk.film = {
    BPM,
    views(s) { const S = 120 * s.u; return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, near: { cx: 0.5 * s.W, cy: 0.56 * s.H, zoom: 1.5 }, face: { cx: 0.53 * s.W, cy: 0.8 * s.H - 1.9 * S, zoom: 2.4 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v, st = {}) {
      const t = s.gt, u = s.u, a = act(s, t);
      ctx.save();
      ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      H.stage(ctx, s, t, BPM, a.scroll);
      const r = H.teapot(ctx, { x: a.x, ground: 0.8 * s.H + 4 * u, S: a.S, squash: a.squash, feet: a.feet, hands: a.hands, lid: a.lid, blink: a.blink, mouth: a.mouth, u });
      H.notes(ctx, r.spout, t, { k: a.whistle, u });
      if (a.lid > 0.3) H.notes(ctx, [r.body[0], r.body[1] - 1.3 * a.S], t + 0.3, { k: a.lid * 0.7, u });
      H.title(ctx, '茶壶圆舞', { x: 0.3 * s.W, y: 0.2 * s.H, size: 120 * u, k: seg(t, 0.6, 1.2) * (1 - seg(t, 2.9, 3.3)) });
      ctx.restore();
      H.finish(ctx, s);
      if (st.iris !== undefined && st.iris < 1) {
        H.iris(ctx, s, st.iris, [a.x, 0.8 * s.H - 1.7 * a.S]);
        H.title(ctx, '完', { x: 0.84 * s.W, y: 0.82 * s.H, size: 130 * u, rot: 0.06, k: seg(st.iris, 0.4, 0.26) });
      }
    },
  };
})();
