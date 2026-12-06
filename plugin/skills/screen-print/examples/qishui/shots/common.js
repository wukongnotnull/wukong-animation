// 全片同一张海报：四版墨依次印上。
(function () {
  const K = wk.screenprint, P = wk.screenprint.palette;
  function bottle(g, s, cx, cy, S) {
    g.beginPath();
    g.moveTo(cx - S * 0.12, cy - S * 1.0);
    g.lineTo(cx + S * 0.12, cy - S * 1.0);
    g.lineTo(cx + S * 0.12, cy - S * 0.62);
    g.bezierCurveTo(cx + S * 0.4, cy - S * 0.45, cx + S * 0.38, cy - S * 0.2, cx + S * 0.36, cy + S * 0.9);
    g.lineTo(cx - S * 0.36, cy + S * 0.9);
    g.bezierCurveTo(cx - S * 0.38, cy - S * 0.2, cx - S * 0.4, cy - S * 0.45, cx - S * 0.12, cy - S * 0.62);
    g.closePath();
  }
  function waves(g, s, y0, amp, phase) {
    g.beginPath();
    g.moveTo(0, s.H);
    for (let x = 0; x <= s.W; x += 20 * s.u) g.lineTo(x, y0 + Math.sin(x / (90 * s.u) + phase) * amp);
    g.lineTo(s.W, s.H);
    g.closePath();
  }
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, bottle: { cx: 0.5 * s.W, cy: 0.5 * s.H, zoom: 1.5 }, sea: { cx: 0.5 * s.W, cy: 0.62 * s.H, zoom: 1.25 } }; },
    blend(a, b, k) { return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    /** st: { sun, bottle, sea, key, sq（当前刮板进度）} */
    scene(ctx, s, v, st) {
      const u = s.u, cx = 0.5 * s.W, cy = 0.55 * s.H, S = 0.36 * s.H;
      ctx.save();
      ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      K.paper(ctx, s);
      K.ink(ctx, s, (g) => {
        g.beginPath(); g.arc(cx, 0.42 * s.H, 0.36 * s.H, 0, Math.PI * 2); g.fill();
      }, { color: P.yellow, progress: st.sun ?? 0, seed: 1 });
      K.ink(ctx, s, (g) => {
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 0.4 * s.H, 0.42 * s.H + Math.sin(a) * 0.4 * s.H); g.lineTo(cx + Math.cos(a + 0.12) * 1.2 * s.W, 0.42 * s.H + Math.sin(a + 0.12) * 1.2 * s.W); g.lineTo(cx + Math.cos(a - 0.12) * 1.2 * s.W, 0.42 * s.H + Math.sin(a - 0.12) * 1.2 * s.W); g.closePath(); g.fill(); }
      }, { color: P.orange, progress: st.sun ?? 0, offset: [3, -2], seed: 2 });
      K.ink(ctx, s, (g) => { bottle(g, s, cx, cy, S); g.fill(); }, { color: P.red, progress: st.bottle ?? 0, offset: [-4, 2], seed: 3 });
      K.ink(ctx, s, (g) => { waves(g, s, 0.8 * s.H, 18 * u, 0); g.fill(); }, { color: P.blue, progress: st.sea ?? 0, offset: [2, 3], seed: 4 });
      K.ink(ctx, s, (g) => { waves(g, s, 0.88 * s.H, 14 * u, 2); g.fill(); }, { color: P.teal, progress: st.sea ?? 0, offset: [-2, 1], seed: 5 });
      const kk = st.key ?? 0;
      if (kk > 0) {
        K.ink(ctx, s, (g) => {
          g.lineWidth = 7 * u; bottle(g, s, cx, cy, S); g.stroke();
          K.dots((c) => bottle(c, s, cx, cy, S), { x: cx - S * 0.4, y: cy - S, w: S * 0.8, h: S * 1.9, step: 14 * u, density: (x) => wk.clamp((x - cx) / (S * 0.4)) * 0.8 })(g);
          g.fillRect(cx - S * 0.2, cy - S * 0.15, S * 0.4, S * 0.38);
          K.text(g, '夏日汽水', { x: cx, y: 0.1 * s.H, size: 110 * u });
        }, { color: P.black, progress: kk, offset: [1, -1], seed: 6 });
        K.ink(ctx, s, (g) => { K.text(g, 'SODA', { x: cx, y: cy + S * 0.04, size: 52 * u, family: 'Inter' }); }, { color: P.paper, progress: kk, opaque: true, seed: 7 });
      }
      ctx.restore();
      K.squeegee(ctx, s, st.sq ?? 0);
    },
  };
})();
