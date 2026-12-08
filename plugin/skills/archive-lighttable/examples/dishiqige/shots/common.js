// 全片同一张灯箱桌：三条老街底片、两张幻灯片、一张印样、一只放大镜。各镜头只传「摄影机」与进度。
(function () {
  const L = wk.lighttable;
  const PW = 600, PH = 400; // 普通画格的照片分辨率；第 17 格另出一张高分辨率的（放大镜与放大用）
  const shot = (seed, o = {}) => L.photo(`street-${seed}`, PW, PH, (g, w, h) => L.street(g, w, h, { seed, vp: 0.3 + ((seed * 37) % 40) / 100, hz: 0.36 + ((seed * 13) % 20) / 100, light: ((seed * 7) % 9) / 60 - 0.06, people: 3 + (seed % 4), ...o }));
  const hero = () => L.photo('street-17', 1500, 1000, (g, w, h) => L.street(g, w, h, { seed: 17, vp: 0.5, people: 4, umbrella: true }));
  const strips = () => [
    { x0: 0.31, y: 0.2, angle: -0.018, from: 1, frames: [4, 5, 6, 7, 8, 9, 10, 11] },
    { x0: 0.035, y: 0.5, angle: 0.01, from: -1, frames: [12, 13, 14, 15, 16, 17, 18, 19] },
    { x0: -0.02, y: 0.79, angle: -0.012, from: -1, frames: [20, 21, 22, 23, 24] },
  ];
  wk.film = {
    views(s) {
      const f = wk.film.frame17(s);
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, strip: { cx: 0.5 * s.W, cy: 0.52 * s.H, zoom: 1.7 }, frame: { cx: f.x, cy: f.y, zoom: 2.6 }, near: { cx: f.x - 0.05 * s.W, cy: f.y + 0.02 * s.H, zoom: 1.7 } };
    },
    blend(a, b, k) { return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    /** 全片一条连续的摄影机路径（按全片时间 gt），镜头切换处速度连续：推近、停、再推近、停、拉回。 */
    camera(s, gt) {
      const V = wk.film.views(s), keys = [[0, V.full], [2.2, V.full], [5.0, V.strip], [6.4, V.strip], [8.6, V.frame], [10.8, V.frame], [14.1, V.full]];
      for (let i = 1; i < keys.length; i++) if (gt <= keys[i][0]) return wk.film.blend(keys[i - 1][1], keys[i][1], wk.seg(gt, keys[i - 1][0], keys[i][0], 'sineInOut'));
      return V.full;
    },
    /** 放大镜看完第 17 格后被慢慢挪开（跨 s03、s04，按全片时间）；完全出画后返回 null。 */
    loupeAway(s, gt) {
      const f = wk.film.frame17(s), k = wk.seg(gt, 10.1, 13.6, 'sineInOut');
      return k >= 1 ? null : { lx: f.x + k * 0.5 * s.W, ly: f.y - k * 0.32 * s.H };
    },
    stripH(s) { return 186 * s.u; },
    /** 第 i 条胶片第 j 格的中心（场景坐标）。胶片停稳之后的位置。 */
    frameAt(s, i, j) {
      const S = strips()[i], h = wk.film.stripH(s), a = S.angle, cx = 0.3 * h + (38 / 35) * h * (j + 0.5);
      return { x: S.x0 * s.W + Math.cos(a) * cx, y: S.y * s.H + Math.sin(a) * cx, w: (36 / 35) * h, h: (24 / 35) * h, angle: a };
    },
    frame17(s) { return wk.film.frameAt(s, 1, 5); },
    hero,
    /** 灯箱上的全部东西（不含放大镜）。st: { slide, flip17 } */
    desk(ctx, s, st) {
      const u = s.u, W = s.W, H = s.H, h = wk.film.stripH(s);
      L.table(ctx, s);
      const slideImg = [shot(31), shot(32)];
      L.slide(ctx, { x: 0.1 * W, y: 0.2 * H, size: 200 * u, angle: -0.12, img: slideImg[0], label: '卷三 · 4', u });
      L.slide(ctx, { x: 0.2 * W, y: 0.27 * H, size: 200 * u, angle: 0.09, img: slideImg[1], label: '卷三 · 9', u });
      const thumbs = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((n) => (n === 17 ? hero() : shot(n)));
      L.contact(ctx, { x: 0.63 * W, y: 0.67 * H, w: 0.4 * W, angle: 0.05, imgs: thumbs, cols: 6, marks: [5, 10], key: 'roll3', u });
      strips().forEach((S, i) => {
        const k = wk.ease.cubicOut(wk.clamp(st.slide?.[i] ?? 1));
        const x = S.x0 * W + S.from * (1 - k) * 1.25 * W;
        const frames = S.frames.map((n) => ({ num: n, img: n === 17 ? hero() : shot(n) }));
        L.strip(ctx, { x, y: S.y * H, h, angle: S.angle, frames, code: 'ARCHIVE 400', flip: (j) => (i === 1 && j === 5 ? st.flip17 ?? 0 : 0) });
        if (i === 1) L.tape(ctx, { x: x - 0.02 * W, y: S.y * H + h * 0.52, w: 230 * u, h: 46 * u, angle: 0.03, text: '老街 · 卷三', seed: 8 });
      });
      // 之前圈过的格（印样旁的旧记号）
      const f = wk.film.frame17(s);
      L.grease(ctx, { x: f.x, y: f.y, rx: f.w * 0.66, ry: f.h * 0.86, k: st.circle ?? 0, lw: 7 * u, seed: 17 });
      L.scrawl(ctx, '17', { x: f.x + f.w * 0.5, y: f.y - f.h * 0.98, size: 64 * u, k: st.note ?? 0, angle: -0.08 });
      L.tick(ctx, { x: f.x + f.w * 0.92, y: f.y - f.h * 1.0, size: 40 * u, k: st.tick ?? 0, lw: 6 * u });
      L.scrawl(ctx, '放大', { x: f.x + f.w * 0.36, y: f.y + f.h * 1.08, size: 54 * u, k: st.note2 ?? 0, angle: -0.04 });
    },
    /** v: 摄影机；st: desk 的进度 + { lx, ly（放大镜，场景坐标）, flip17 } */
    scene(ctx, s, v, st) {
      const W = s.W, H = s.H, u = s.u;
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      wk.film.desk(ctx, s, { ...st, flip17: 0 });
      if (st.lx !== undefined) L.loupe(ctx, { x: st.lx, y: st.ly, r: 170 * u, mag: 2.0, u, draw: (c) => wk.film.desk(c, s, st) });
      ctx.restore();
    },
  };
})();
