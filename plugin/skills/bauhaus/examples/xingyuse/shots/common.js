// 全片同一组形：三个姿态——0 上方待落、1 散开的构图、2 拼成一个人（全片时间驱动）。
(function () {
  const B = wk.bauhaus, V = wk.vg, P = wk.bauhaus.palette;
  function pieces(s) {
    const W = s.W, H = s.H, u = s.u;
    return [
      { kind: 'circle', size: 300 * u, color: P.red, delay: 0, poses: [{ x: 0.3 * W, y: -0.3 * H }, { x: 0.3 * W, y: 0.55 * H }, { x: 0.62 * W, y: 0.24 * H, scale: 0.6, rot: Math.PI * 4 }] },
      { kind: 'square', size: 260 * u, color: P.blue, delay: 0.25, poses: [{ x: 0.52 * W, y: -0.3 * H }, { x: 0.52 * W, y: 0.62 * H, rot: 0 }, { x: 0.62 * W, y: 0.52 * H, rot: Math.PI / 2, scale: 0.95 }] },
      { kind: 'triangle', size: 300 * u, color: P.yellow, delay: 0.5, poses: [{ x: 0.72 * W, y: -0.3 * H, rot: Math.PI }, { x: 0.72 * W, y: 0.6 * H, rot: 0 }, { x: 0.62 * W, y: 0.82 * H, scale: 0.9, rot: 0 }] },
      { kind: 'bar', size: 40 * u, w: 7, color: P.black, delay: 0.75, poses: [{ x: 0.5 * W, y: 1.3 * H }, { x: 0.5 * W, y: 0.86 * H }, { x: 0.62 * W, y: 0.38 * H, scale: 0.7, rot: 0 }] },
      { kind: 'half', size: 160 * u, color: P.black, delay: 0.9, poses: [{ x: 0.12 * W, y: 1.3 * H }, { x: 0.13 * W, y: 0.8 * H }, { x: 0.5 * W, y: 0.52 * H, rot: -Math.PI / 2, scale: 0.7 }] },
      { kind: 'quarter', size: 120 * u, color: P.blue, delay: 1.0, poses: [{ x: 0.9 * W, y: 1.3 * H }, { x: 0.88 * W, y: 0.82 * H }, { x: 0.74 * W, y: 0.52 * H, rot: Math.PI / 2, scale: 0.7 }] },
    ];
  }
  // 姿态时间表（全片时间）
  const KEYS = [[0.2, 0], [1.6, 1, 'backOut'], [8.2, 1], [10.6, 2, 'cubicInOut']];
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, close: { cx: 0.42 * s.W, cy: 0.58 * s.H, zoom: 1.6 } }; },
    scene(ctx, s, v, st) {
      ctx.save();
      V.view(ctx, s, v);
      B.paper(ctx, s);
      // 第二段的小动作：圆滚、方转、三角立（叠加到姿态 1 上）
      const pcs = pieces(s);
      const roll = st.roll ?? 0;
      pcs[0].poses[1] = { ...pcs[0].poses[1], x: pcs[0].poses[1].x + roll * 0.08 * s.W, rot: roll * Math.PI };
      pcs[1].poses[1] = { ...pcs[1].poses[1], rot: roll * Math.PI / 2 };
      pcs[2].poses[1] = { ...pcs[2].poses[1], rot: -roll * Math.PI * 2 / 3 };
      B.compose(ctx, pcs, KEYS, s.gt);
      ctx.restore();
      if ((st.title ?? 0) > 0) {
        B.title(ctx, 'FORM + COLOR', { x: 0.08 * s.W, y: 0.3 * s.H, size: 96 * s.u, rise: st.title, tracking: 0.02 });
        V.line(ctx, '形 与 色', { x: 0.08 * s.W, y: 0.42 * s.H, size: 72 * s.u, family: 'Noto Sans SC', weight: '900', color: P.red, rise: wk.seg(st.title, 0.3, 1) });
      }
    },
  };
})();
