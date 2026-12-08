// 全片一张玻片：对焦 → 换高倍对准一个细胞 → 分裂 → 退回低倍。样本整体缓慢漂移。
(function () {
  const S = wk.scope, seg = wk.seg, lerp = wk.lerp;
  wk.film = {
    views(s) { const c = { cx: 0.5 * s.W, cy: 0.5 * s.H }; return { low: { ...c, zoom: 1 }, high: { ...c, zoom: 2.6 }, top: { ...c, zoom: 3.4 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v, st = {}) {
      const t = s.gt, u = s.u, R = 0.46 * s.H;
      const drift = { cx: v.cx + Math.sin(t * 0.21) * 10 * u, cy: v.cy + Math.cos(t * 0.17) * 8 * u, zoom: v.zoom };
      const focus = 1 - seg(t, 0.2, 2.6, 'sineInOut'), refocus = Math.sin(seg(t, 3.5, 4.4) * Math.PI);
      ctx.fillStyle = S.palette.black; ctx.fillRect(0, 0, s.W, s.H);
      S.sample(ctx, s, { t, view: drift, cell: 120 * u, div: { x: 0.5 * s.W, y: 0.5 * s.H, r: 54 * u, k: seg(t, 7.6, 11.6, 'sineInOut') }, blur: (focus * 14 + refocus * 6) * u });
      S.reticle(ctx, s, R, 0.4);
      S.eyepiece(ctx, s, R);
      const mag = v.zoom > 1.8 ? (v.zoom > 3 ? '×1000' : '×400') : '×100';
      const umPerPx = 0.4 / v.zoom; // 视野里 1 像素约等于多少微米（示意）
      const len = 20 / umPerPx * u;
      S.readout(ctx, s, { mag, len, label: '20 µm', alpha: seg(t, 0.8, 1.6) });
      if (st.labels) {
        const toS = (x, y) => [(x - drift.cx) * drift.zoom + s.W / 2, (y - drift.cy) * drift.zoom + s.H / 2];
        S.callout(ctx, s, toS(0.5 * s.W + 4 * u, 0.5 * s.H + 2 * u), [s.W / 2 + R + 60 * u, 0.36 * s.H], '细胞核', st.labels[0]);
        S.callout(ctx, s, toS(0.5 * s.W - 50 * u, 0.5 * s.H - 18 * u), [s.W / 2 - R - 60 * u, 0.62 * s.H], '细胞膜', st.labels[1]);
      }
    },
  };
})();
