// 全片同一张爆炸图：手电筒的九个零件，组装位置与拆开后的位置。
(function () {
  const T = wk.teardown, L = wk.line, P = wk.teardown.palette;
  function parts(u) {
    return [
      { name: '灯头罩', n: 1, at: 0, gap: -250, profile: [[0, 58], [8, 62], [60, 62], [60, 52]], fill: P.metal, knurl: [12, 50] },
      { name: '透镜', n: 2, at: 6, gap: -195, profile: [[0, 50], [8, 50]], fill: P.glass },
      { name: '反光杯', n: 3, at: 14, gap: -140, profile: [[0, 50], [46, 20], [50, 20]], fill: P.metal },
      { name: 'LED 灯板', n: 4, at: 64, gap: -85, profile: [[0, 20], [12, 20]], fill: '#7FB58A' },
      { name: '筒身', n: 5, at: 60, gap: 0, profile: [[0, 44], [340, 44]], fill: P.g3, ribs: [40, 300], knurl: [60, 280] },
      { name: '电池', n: 6, at: 84, gap: 360, profile: [[0, 30], [150, 30], [150, 12], [158, 12]], fill: P.g2, ribs: [110] },
      { name: '电池', n: 6, at: 244, gap: 400, profile: [[0, 30], [150, 30], [150, 12], [158, 12]], fill: P.g2, ribs: [110] },
      { name: '弹簧', n: 7, at: 404, gap: 440, spring: true },
      { name: '尾盖', n: 8, at: 396, gap: 500, profile: [[0, 46], [48, 46], [64, 36]], fill: P.metal, knurl: [8, 44] },
    ].map((p) => ({ ...p, at: p.at * u, gap: p.gap * u, profile: p.profile?.map(([x, r]) => [x * u, r * u]), knurl: p.knurl?.map((v) => v * u), ribs: p.ribs?.map((v) => v * u) }));
  }
  const SC = 1.35;
  function origin(s) { return 0.5 * s.W - 355 * SC * s.u; }
  // 画的顺序：先里面后外面（组装时外壳盖住里面）
  const ORDER = [5, 6, 7, 1, 2, 3, 4, 0, 8];
  wk.film = {
    views(s) {
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, closed: { cx: origin(s) + 230 * SC * s.u, cy: 0.5 * s.H, zoom: 1.5 }, head: { cx: origin(s) - 120 * SC * s.u, cy: 0.5 * s.H, zoom: 1.8 } };
    },
    blend: L.blendView,
    /** st: { draw, explode, axis, callouts: [0..1 每个零件], table, title } */
    scene(ctx, s, v, st) {
      const u = s.u * SC, cy = 0.5 * s.H, x0 = origin(s), ps = parts(u), k = st.explode ?? 0;
      T.bg(ctx, s);
      ctx.save();
      L.view(ctx, s, v);
      T.axis(ctx, x0 - 290 * u, x0 + 1000 * u, cy, { u, progress: st.axis ?? 0 });
      ORDER.forEach((i) => {
        const p = ps[i], ox = x0 + p.at + T.offset(ps.map((q) => q.gap), i, k);
        const inside = i >= 1 && i <= 3 || i === 5 || i === 6 || i === 7;
        const vis = inside ? wk.seg(k, 0.05, 0.3) : 1;
        if (p.spring) T.spring(ctx, { ox, cy, len: 36 * u, r: 22 * u, n: 5, progress: (st.draw ?? 0) * vis, u });
        else T.part(ctx, { profile: p.profile, ox, cy, fill: p.fill, ribs: p.ribs, knurl: p.knurl, progress: (st.draw ?? 0) * (inside ? vis : 1), u });
        if (i === 3) { ctx.save(); ctx.fillStyle = '#FFE9A8'; ctx.globalAlpha = vis * (st.draw ?? 0); ctx.beginPath(); ctx.arc(ox - 4 * u, cy, 7 * u, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      });
      const kc = st.callouts || [];
      const seen = new Set();
      ps.forEach((p, i) => {
        if (seen.has(p.n)) return;
        seen.add(p.n);
        const ox = x0 + p.at + p.gap, w = p.spring ? 36 * u : p.profile[p.profile.length - 1][0];
        const r = p.spring ? 22 * u : Math.max(...p.profile.map((q) => q[1]));
        // 每个编号的引线去向：上或下、文字朝左或朝右、离零件多远；相邻零件错开方向，文字互不相压
        const [up, left, far] = { 1: [1, 1, 120], 2: [0, 1, 120], 3: [1, 0, 120], 4: [0, 0, 160], 5: [1, 0, 110], 6: [0, 0, 110], 7: [1, 0, 110], 8: [1, 1, 190] }[p.n];
        const from = [ox + w / 2, cy + (up ? -r : r)];
        const to = [ox + w / 2 + (left ? -40 : 40) * u, cy + (up ? -1 : 1) * (r + far * u)];
        T.callout(ctx, from, to, { u, num: p.n, text: p.name, progress: kc[p.n - 1] ?? 0 });
      });
      ctx.restore();
      T.title(ctx, '手电筒拆开看', '8 种零件 · 9 个部件', { x: 0.05 * s.W, y: 0.1 * s.H, size: 54 * s.u, progress: st.title ?? 0 });
      T.table(ctx, { x: 0.76 * s.W, y: 0.63 * s.H, rows: [[1, '灯头罩', '1'], [2, '透镜', '1'], [3, '反光杯', '1'], [4, 'LED 灯板', '1'], [5, '筒身', '1'], [6, '电池', '2'], [7, '弹簧', '1'], [8, '尾盖', '1']].slice(0, 8), progress: st.table ?? 0, u: s.u * 1.15 });
    },
  };
})();
