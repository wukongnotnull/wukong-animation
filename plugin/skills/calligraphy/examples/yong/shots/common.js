// 全片同一张洒金笺：「永」字八笔按笔顺写出，右侧落款与印章。各镜只给取景，笔画进度全部取自声音同步点。
(function () {
  const F = wk.shufa;
  const box = (s) => ({ x: 0.4 * s.W, y: 0.5 * s.H, size: 0.8 * s.H }); // 字框中心与边长
  const at = (s, px, py) => { const b = box(s); return [b.x + (px - 0.5) * b.size, b.y + (py - 0.5) * b.size]; };
  wk.film = {
    views(s) {
      const d = at(s, 0.49, 0.11), n = at(s, 0.78, 0.66), tail = at(s, 0.92, 0.815);
      return {
        dot: { cx: d[0], cy: d[1], zoom: 3.2 },
        mid: { cx: 0.4 * s.W, cy: 0.5 * s.H, zoom: 1.12 },
        na: { cx: n[0], cy: n[1], zoom: 2.3 },
        tail: { cx: tail[0], cy: tail[1], zoom: 2.9 },
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
      };
    },
    // 每一笔的进度（本镜时间 t）：笔画在同步点的入点到出点之间写出，起收稍慢
    ks(s, t) {
      const k = (a, b) => wk.seg(t, a, b, 'sineInOut');
      return [
        k(s.cueIn('笔1'), s.cueOut('笔1')), k(s.cueIn('笔2'), s.cueOut('笔2')), k(s.cueIn('笔3'), s.cueOut('笔3')), k(s.cueIn('笔4'), s.cueOut('笔4')),
        k(s.cueIn('笔5'), s.cueOut('笔5')), k(s.cueIn('笔6'), s.cueOut('笔6')), k(s.cueIn('笔7'), s.cueOut('笔7')), k(s.cueIn('笔8'), s.cueOut('笔8')),
      ];
    },
    // 游丝在两笔之间的停顿里带出：点收笔后连到横的起笔
    links(s, t) {
      const g = (a, b) => wk.seg(t, a, a + Math.max(0.05, (b - a) * 0.8));
      return { 0: g(s.cueOut('笔1'), s.cueIn('笔2')) };
    },
    /** st: { sign, seal } */
    scene(ctx, s, v, t, st = {}) {
      const u = s.u, b = box(s);
      ctx.save();
      F.view(ctx, s, v);
      F.paper(ctx, s, { gold: 0.6 });
      ctx.restore();
      F.glyph(ctx, s, '永', { x: b.x, y: b.y, size: b.size, ks: this.ks(s, t), links: this.links(s, t), view: v, dip: [0, 4], dryEnd: 0.2, seed: 3 });
      ctx.save();
      F.view(ctx, s, v);
      F.inscribe(ctx, { x: 0.76 * s.W, y: 0.17 * s.H, size: 66 * u, text: '永字八法', progress: wk.seg(st.sign ?? 0, 0, 0.55) });
      F.inscribe(ctx, { x: 0.76 * s.W - 82 * u, y: 0.17 * s.H + 40 * u, size: 40 * u, text: '春分日习字', progress: wk.seg(st.sign ?? 0, 0.55, 1) });
      F.seal(ctx, { x: 0.76 * s.W - 82 * u, y: 0.17 * s.H + 40 * u + 5 * 42 * u + 70 * u, size: 62 * u, text: '心正', progress: st.seal ?? 0, seed: 4, rotate: -0.02 });
      ctx.restore();
      F.finish(ctx, s);
    },
  };
})();
