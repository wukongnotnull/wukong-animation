// 全片一块幕布：片子滑入、挑担人颠步走过、鸡扑腾回头、亭前作揖、灯暗。表演都由全片时间 s.gt 决定。
(function () {
  const Y = wk.piying, seg = wk.seg, lerp = wk.lerp, clamp = wk.clamp;
  /** 挑担人在全片时间 t 的位置与步态 */
  function porter(s, L, t) {
    const W = s.W, S = L.S;
    const k1 = seg(t, 2.6, 7.6, 'sineOut'), k2 = seg(t, 11.6, 13.0, 'sineInOut');
    const x = lerp(-0.12 * W, 0.37 * W, k1) + (0.39 - 0.37) * W * k2;
    const walkK = Math.max(1 - seg(t, 7.1, 7.6), seg(t, 11.6, 11.8) * (1 - seg(t, 12.8, 13.0)));
    return { x, walk: x / (0.56 * S), walkK, S };
  }
  wk.film = {
    porter,
    views(s) {
      const L = Y.layout(s), t = s.gt, p = porter(s, L, t), S = L.S, W = s.W, H = s.H;
      const fit = (cx, z) => clamp(cx, W / (2 * z), W - W / (2 * z));
      return {
        full: { cx: W / 2, cy: H / 2, zoom: 1 },
        mid: { cx: fit(p.x + 0.06 * W, 1.4), cy: L.ground - 0.42 * S, zoom: 1.4 },
        near: { cx: fit(p.x - 0.2 * S, 2.6), cy: L.ground - 0.8 * S, zoom: 2.6 },
      };
    },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const t = s.gt, W = s.W, z = v.zoom;
      ctx.save();
      ctx.translate(W / 2, s.H / 2); ctx.scale(z, z); ctx.translate(-v.cx, -v.cy);
      const L = Y.stage(ctx, s, { title: '赶集' }), S = L.S, G = L.ground, rodY = L.y + L.h + 20 * s.u;
      const press = (o, f) => Y.press(ctx, s, L, { zoom: z, ...o }, f);
      // 景片：祥云、山石、树（滑入并贴上幕布）；第四镜树撤走、亭子压上来
      const kc = seg(t, 0.5, 2.3, 'sineOut'), kr = seg(t, 0.8, 2.5, 'sineOut'), kt = seg(t, 1.1, 2.8, 'sineOut');
      press({ d: 1 - kc }, () => Y.cloud(ctx, { x: lerp(-0.1 * W, 0.24 * W, kc) + 8 * s.u * Math.sin(t * 0.6), y: L.y + 0.16 * s.H, S: 0.22 * s.H }));
      press({ d: 1 - kr }, () => { Y.rock(ctx, { x: lerp(-0.3 * W, 0.15 * W, kr), ground: G + 4 * s.u, S: 0.36 * s.H, seed: 3 }); Y.rock(ctx, { x: lerp(-0.2 * W, 0.27 * W, kr), ground: G + 4 * s.u, S: 0.2 * s.H, seed: 7, color: Y.palette.indigo, flip: true }); });
      const pull = seg(t, 11.5, 12.6, 'sineIn');
      press({ d: Math.max(1 - kt, pull), fade: seg(t, 12.0, 12.7) }, () => Y.tree(ctx, { x: lerp(1.2 * W, 0.8 * W, kt) + 0.05 * W * pull, ground: G + 4 * s.u, S: 0.62 * s.H }));
      const kp = seg(t, 11.9, 13.0, 'sineOut');
      press({ d: 1 - kp, fade: 1 - seg(t, 11.9, 12.4) }, () => Y.pavilion(ctx, { x: lerp(0.97 * W, 0.79 * W, kp), ground: G + 4 * s.u, S: 0.5 * s.H, sign: '集' }));
      press({}, () => Y.floor(ctx, s, L));
      // 卖货老人：随亭子压上来，面朝左
      const ke = seg(t, 12.2, 13.2, 'sineOut');
      const bow = seg(t, s.cueIn('作揖') + s.start, s.cueOut('作揖') + s.start, 'sineInOut');
      const hb = seg(t, 12.9, 13.3, 'sineInOut');
      press({ d: 1 - ke, fade: 1 - seg(t, 12.2, 12.6) }, () => Y.figure(ctx, { kind: 'elder', x: lerp(0.74 * W, 0.6 * W, ke), ground: G, S: 0.98 * S, flip: true, bow: bow * 0.9, hands: Y.mixHands(Y.hands.hang, Y.hands.bow, hb), rodY }));
      // 挑担人
      const p = porter(s, L, t);
      const fl = seg(t, s.cueIn('扑腾') + s.start, s.cueIn('扑腾') + s.start + 0.2) * (1 - seg(t, s.cueOut('扑腾') + s.start - 0.1, s.cueOut('扑腾') + s.start + 0.2));
      const tk = seg(t, 8.9, 9.2) - seg(t, 10.2, 10.5);
      const startle = Math.sin(seg(t, 8.45, 8.75) * Math.PI) * 0.025;
      const hands = Y.mixHands(Y.mixHands(Y.hands.swing(p.walk), Y.hands.pole, 0.7 + 0.3 * (1 - p.walkK)), Y.hands.bow, hb);
      press({}, () => {
        const f = Y.figure(ctx, { kind: 'porter', x: p.x, ground: G, S, walk: p.walkK > 0 ? p.walk : null, walkK: p.walkK, turn: Math.cos(Math.PI * tk), bow, hands, rodY, hop: startle });
        const swing = 0.07 * Math.sin(p.walk * 2 * Math.PI + 0.6) * p.walkK + 0.05 * fl * Math.sin(t * 20);
        const b = Y.carry(ctx, { at: [f.top[0], f.top[1] + 0.025 * S], S, tilt: -0.03 + 0.02 * Math.sin(p.walk * 4 * Math.PI) * p.walkK - 0.06 * bow, swing });
        Y.chicken(ctx, { x: b.rear[0], y: b.rear[1], S: 0.28 * S, flap: fl, t, flip: true });
        Y.feathers(ctx, { x: b.rear[0], y: b.rear[1] - 0.12 * S, S: 0.1 * S, k: seg(t, 8.5, 11.2) });
      });
      // 灯：亮起、油灯起伏、最后暗下
      Y.light(ctx, s, L, seg(t, 0.15, 1.6, 'sineInOut') * (1 - 0.72 * seg(t, 14.0, 15.4, 'sineInOut')), t);
      ctx.restore();
      Y.finish(ctx, s);
    },
  };
})();
