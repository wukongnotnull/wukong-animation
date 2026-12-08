// 全片同一张叠印：浅底上一个朝右的女子侧脸剪影（长发被风吹向身后），剪影里先是雾中松林，后由下往上叠化成夜海与月。
(function () {
  const D = wk.dexp;
  function parts(s) {
    const pr = D.profile(s.orientation === 'portrait'
      ? { x: 0.5 * s.W - 0.34 * s.H, y: 0.045 * s.H, h: 0.72 * s.H }
      : { x: 0.17 * s.W, y: 0.06 * s.H, h: 0.95 * s.H });
    const [x0] = pr.map(-150, 0), [x1] = pr.map(950, 0), [, y0] = pr.map(0, 0), [, y1] = pr.map(0, 1000);
    return { pr, b: { x0, x1, y0, y1 } };
  }
  wk.film = {
    views(s) {
      const { pr } = parts(s);
      return {
        full: { cx: 0.5 * s.W, cy: 0.5 * s.H, zoom: 1 },
        head: s.orientation === 'portrait'
          ? { cx: 0.54 * s.W, cy: 0.43 * s.H, zoom: 1.22 }
          : { cx: 0.43 * s.W, cy: 0.44 * s.H, zoom: 1.45 },
        eye: s.orientation === 'portrait'
          ? { cx: 0.62 * s.W, cy: 0.37 * s.H, zoom: 1.62 }
          : { cx: pr.eye[0] - 0.02 * s.W, cy: pr.eye[1] + 0.02 * s.H, zoom: 2.3 },
      };
    },
    blend: D.blendView,
    /** st: { portrait, forest, sea, eye, bird, title, leak } 各 0..1；bird 为飞过的进度 */
    scene(ctx, s, v0, st) {
      const { pr, b } = parts(s), u = s.u, gt = s.gt, v = D.clampView(s, v0), view = D.view(s, v);
      ctx.save();
      view(ctx);
      D.ground(ctx, s);
      ctx.restore();
      const mask = D.mask(s, pr, gt, view);
      D.portrait(ctx, s, pr, { k: st.portrait ?? 0, view, mask });
      const fk = st.forest ?? 0, sk = st.sea ?? 0;
      // 月在后脑偏上（不压额头），月下的亮带落在颈与肩上
      D.expose(ctx, s, pr, (g) => D.tide(g, s, b, sk, (h) => D.forest(h, s, gt, b), (h) => D.nightSea(h, s, gt, b, { moon: [0.527, 0.24], horizon: 0.5, rise: wk.seg(sk, 0.5, 1) })), { k: Math.max(fk, sk), view, feather: 1.5 * u, mask });
      ctx.save();
      view(ctx);
      D.eye(ctx, pr, { k: st.eye ?? 0, u });
      const bk = st.bird ?? -1;
      if (bk >= 0 && bk <= 1) {
        // 一只鸟从林间飞出，越过脸前的轮廓，飞进浅底里
        const x = wk.lerp(pr.map(380, 0)[0], pr.map(1300, 0)[0], bk), y = wk.lerp(pr.map(0, 430)[1], pr.map(0, 230)[1], bk) + Math.sin(bk * 9) * 8 * u;
        D.bird(ctx, x, y, (16 + 10 * bk) * u, gt * 2.6, '#1E2226');
      }
      ctx.restore();
      if (st.title > 0) {
        const tall = s.orientation === 'portrait';
        D.title(ctx, { x: (tall ? 0.5 : 0.655) * s.W, y: (tall ? 0.86 : 0.5) * s.H, align: tall ? 'center' : 'left', size: 60 * u, title: '她记得的森林', sub: 'THE FOREST SHE REMEMBERS', progress: st.title, u });
      }
      D.leak(ctx, s, gt, st.leak ?? 1);
      D.finish(ctx, s);
    },
  };
})();
