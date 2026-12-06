// 全片四页小人书：每页一个画框（白描）加一段说明文字。页面版式不动，"镜头"只在画框里推近。
(function () {
  const B = wk.lhh, P = wk.lhh.palette, seg = wk.seg, lerp = wk.lerp, TAU = Math.PI * 2;
  const CAP = [
    '有人给曹操送来一头大象。曹操问：这么大的象，谁有办法称出它有多重？大家都摇头。',
    '七岁的曹冲说：把象牵到船上，看船身沉到哪里，在齐水面的地方刻一道记号。',
    '再把象牵上岸，往船上装石头，装到水面又齐着那道记号为止。',
    '把这些石头一筐一筐称过，加在一起，就是大象的重量。',
  ];
  const START = [0.1, 3.5, 7.5, 11.0];

  // 大象（面向右；flip 面向左）。(x, y) 为脚下中点，身长约 2.7 S
  function elephant(x, y, S, flip) {
    const d = flip ? -1 : 1, Q = (px, py) => [x + px * S * d, y + py * S], out = [];
    out.push({ p: [Q(-0.3, -0.6), Q(-0.28, -0.02), Q(-0.02, -0.02), Q(0.0, -0.6)], raw: true }, { p: [Q(0.22, -0.6), Q(0.24, -0.02), Q(0.5, -0.02), Q(0.52, -0.6)], raw: true });
    out.push({ p: [Q(-1.0, -1.2), Q(-0.6, -1.48), Q(0, -1.55), Q(0.5, -1.5), Q(0.85, -1.62), Q(1.15, -1.5), Q(1.3, -1.2), Q(1.36, -0.8), Q(1.4, -0.45), Q(1.5, -0.22), Q(1.68, -0.2), Q(1.7, -0.1), Q(1.5, -0.06), Q(1.3, -0.25), Q(1.22, -0.6), Q(1.12, -0.85), Q(0.95, -0.75), Q(0.92, -0.3), Q(0.92, -0.02), Q(0.56, -0.02), Q(0.55, -0.4), Q(0.5, -0.62), Q(0, -0.58), Q(-0.32, -0.62), Q(-0.36, -0.3), Q(-0.36, -0.02), Q(-0.74, -0.02), Q(-0.78, -0.4), Q(-0.98, -0.7), Q(-1.06, -1.0)], closed: true, fill: true, seg: 6, w: 1.15 });
    out.push({ p: [Q(0.72, -1.5), Q(0.5, -1.36), Q(0.42, -1.05), Q(0.55, -0.82), Q(0.74, -0.86), Q(0.88, -1.1), Q(0.9, -1.38)], closed: true, fill: true, seg: 6 });
    out.push({ p: B.arc(Q(1.1, 0)[0], Q(0, -1.3)[1], 0.03 * S, 0.03 * S, 0, TAU, 8), closed: true, raw: true, fill: P.ink, w: 0.5 });
    out.push({ p: [Q(1.14, -0.9), Q(1.3, -0.74), Q(1.46, -0.8)], w: 0.8 }, { p: [Q(1.12, -0.8), Q(1.3, -0.66), Q(1.46, -0.8)], w: 0.8 });
    for (const yy of [-1.05, -0.85, -0.65]) out.push({ p: [Q(1.25, yy), Q(1.31, yy + 0.03), Q(1.37, yy)], w: 0.6 });
    out.push({ p: [Q(-1.03, -1.15), Q(-1.16, -0.9), Q(-1.14, -0.62)], w: 0.8 }, { p: [Q(-1.14, -0.62), Q(-1.2, -0.5)], w: 0.7 }, { p: [Q(-1.14, -0.62), Q(-1.09, -0.5)], w: 0.7 });
    out.push({ p: [Q(0.6, -0.45), Q(0.74, -0.42), Q(0.88, -0.46)], w: 0.6 }, { p: [Q(-0.7, -0.45), Q(-0.55, -0.42), Q(-0.4, -0.46)], w: 0.6 });
    return out;
  }
  // 木船：(x, y) 为船身参考点，L 为船长；甲板在 y - 0.1 L
  function boat(x, y, L) {
    const Q = (px, py) => [x + px * L, y + py * L];
    return [{ p: [Q(-0.52, -0.17), Q(-0.3, -0.1), Q(0, -0.095), Q(0.3, -0.1), Q(0.52, -0.16), Q(0.44, 0.0), Q(0.3, 0.06), Q(0, 0.07), Q(-0.3, 0.06), Q(-0.44, 0.0)], closed: true, fill: true, seg: 6, w: 1.15 }, { p: [Q(-0.43, -0.035), Q(0, -0.02), Q(0.43, -0.035)], w: 0.7 }];
  }
  const basket = (x, y, u, seed) => [...B.rocks(x, y - 96 * u, 3, 62 * u, seed), { p: [[x - 95 * u, y - 110 * u], [x + 95 * u, y - 110 * u], [x + 66 * u, y], [x - 66 * u, y]], closed: true, raw: true, fill: true }, { p: [[x - 86 * u, y - 76 * u], [x + 86 * u, y - 76 * u]], w: 0.6 }, { p: [[x - 76 * u, y - 40 * u], [x + 76 * u, y - 40 * u]], w: 0.6 }];
  const wavy = (x0, x1, y, u) => { const pts = []; for (let x = x0; x <= x1 + 1; x += 90 * u) pts.push([x, y + Math.sin(x * 0.02) * 2 * u]); return { p: pts, w: 0.9 }; };

  const memo = {};
  function pages(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const u = s.u, f = B.layout(s).frame, fx = f.x, fy = f.y, fw = f.w, fh = f.h, bottom = fy + fh + 30 * u;
    const water = (yw, x0) => [{ p: [[x0, yw], [fx + fw + 20 * u, yw], [fx + fw + 20 * u, bottom], [x0, bottom]], closed: true, raw: true, fill: true, w: 0 }, wavy(x0, fx + fw, yw, u), ...B.waves(x0 + 40 * u, fx + fw - 120 * u, yw + 26 * u, fy + fh - 30 * u, 16, 11, u)];
    const bank = (yb, yw) => [{ p: [[fx - 30 * u, yb], [fx + 0.15 * fw, yb + 6 * u], [fx + 0.27 * fw, yb + 14 * u], [fx + 0.33 * fw, yw + 12 * u], [fx + 0.37 * fw, bottom], [fx - 30 * u, bottom]], closed: true, fill: true, seg: 6 }, ...[0.03, 0.2, 0.29].flatMap((q) => [-1, 0, 1].map((k) => ({ p: [[fx + q * fw + k * 9 * u, yb + 40 * u], [fx + q * fw + k * 15 * u, yb + 18 * u]], w: 0.6 })))];
    const out = [];

    { // 第 1 页：大象与众人
      const gy = fy + 0.84 * fh;
      out.push({ view: [{ cx: fx + fw / 2, cy: fy + fh / 2, zoom: 1 }, { cx: fx + 0.52 * fw, cy: fy + 0.56 * fh, zoom: 1.1 }], groups: [
        { s: [...B.hills(fx, fx + fw, fy + 0.3 * fh, 60 * u, 3), ...B.cloud(fx + 0.3 * fw, fy + 0.14 * fh, 110 * u), ...B.cloud(fx + 0.8 * fw, fy + 0.2 * fh, 80 * u), wavy(fx, fx + fw, gy + 24 * u, u)], a: 0.3, b: 0.9 },
        { s: elephant(fx + 0.69 * fw, gy + 8 * u, 228 * u, true), a: 0.7, b: 2.0 },
        { s: [...B.person(fx + 0.07 * fw, gy + 2 * u, 400 * u), ...B.person(fx + 0.2 * fw, gy + 14 * u, 440 * u, { kind: 'official', arm: 'point' }), ...B.person(fx + 0.385 * fw, gy + 22 * u, 250 * u, { kind: 'child' })], a: 1.5, b: 2.6 },
      ], hatch: [{ poly: B.arc(fx + 0.66 * fw, gy + 18 * u, 400 * u, 26 * u), a: 2.3, b: 2.9 }] });
    }
    const yw = fy + 0.72 * fh, yb = fy + 0.6 * fh, L = 620 * u, bx = fx + 0.66 * fw, by = yw + 0.03 * L, mark = [bx + 0.24 * L, by - 0.03 * L];
    const notch = [{ p: [[mark[0] - 16 * u, mark[1]], [mark[0] + 16 * u, mark[1]]], raw: true, w: 1.6 }, { p: [[mark[0], mark[1] - 16 * u], [mark[0], mark[1]]], raw: true, w: 1.2 }];
    const ring = [{ p: B.arc(mark[0], mark[1], 40 * u, 40 * u, -1.2, TAU - 1.2, 20), closed: true, w: 0.8, seg: 3 }];
    { // 第 2 页：象上船，刻记号
      out.push({ view: [{ cx: fx + fw / 2, cy: fy + fh / 2, zoom: 1 }, { cx: bx - 0.02 * L, cy: yw - 70 * u, zoom: 1.45 }], groups: [
        { s: [...B.hills(fx + 0.3 * fw, fx + fw, fy + 0.36 * fh, 60 * u, 5), ...B.cloud(fx + 0.5 * fw, fy + 0.14 * fh, 100 * u)], a: 0.3, b: 0.7 },
        { s: boat(bx, by, L), a: 0.5, b: 1.0 },
        { s: elephant(bx - 0.04 * L, by - 0.1 * L + 3 * u, 122 * u), a: 0.9, b: 2.0 },
        { s: water(yw, fx + 0.3 * fw), a: 1.5, b: 2.3 },
        { s: bank(yb, yw), a: 0.4, b: 0.8 },
        { s: [...B.person(fx + 0.08 * fw, yb + 8 * u, 330 * u, { kind: 'official' }), ...B.person(fx + 0.2 * fw, yb + 20 * u, 210 * u, { kind: 'child', arm: 'point' })], a: 1.2, b: 2.2 },
        { s: notch, a: 2.4, b: 2.7 },
        { s: ring, a: 2.8, b: 3.3 },
      ], hatch: [] });
    }
    { // 第 3 页：象上岸，装石头，船慢慢沉到记号
      const dy = (tau) => lerp(-36 * u, 0, seg(tau, 1.3, 2.9, 'sineInOut'));
      out.push({ view: [{ cx: bx - 0.1 * L, cy: yw - 60 * u, zoom: 1.4 }, { cx: bx + 0.06 * L, cy: yw - 40 * u, zoom: 1.9 }], groups: [
        { s: B.hills(fx + 0.3 * fw, fx + fw, fy + 0.36 * fh, 60 * u, 5), a: 0.2, b: 0.5 },
        { s: boat(bx, by, L), a: 0.3, b: 0.8, dy },
        { s: B.rocks(bx - 0.08 * L, by - 0.1 * L + 4 * u, 14, 52 * u, 7), a: 1.3, b: 2.9, dy },
        { s: B.person(bx + 0.36 * L, by - 0.1 * L + 4 * u, 190 * u, { flip: true }), a: 0.8, b: 1.4, dy },
        { s: water(yw, fx + 0.3 * fw), a: 0.6, b: 1.2 },
        { s: notch, a: 0.8, b: 1.0, dy },
        { s: bank(yb, yw), a: 0.3, b: 0.7 },
        { s: elephant(fx + 0.13 * fw, yb + 10 * u, 105 * u), a: 0.5, b: 1.5 },
        { s: ring, a: 2.9, b: 3.3 },
      ], hatch: [] });
    }
    { // 第 4 页：称石头
      const gy = fy + 0.86 * fh, cx = fx + 0.42 * fw, beam = (x) => fy + lerp(0.325, 0.29, (x - (cx - 240 * u)) / (580 * u)) * fh, hx = cx - 215 * u, wx = cx + 250 * u, top = fy + 0.44 * fh;
      out.push({ view: [{ cx: fx + fw / 2, cy: fy + fh / 2, zoom: 1.08 }, { cx: fx + fw / 2, cy: fy + fh / 2, zoom: 1 }], groups: [
        { s: [...B.hills(fx, fx + fw, fy + 0.4 * fh, 60 * u, 9), ...B.cloud(fx + 0.82 * fw, fy + 0.16 * fh, 100 * u), wavy(fx, fx + fw, gy + 22 * u, u)], a: 0.3, b: 0.8 },
        { s: [...elephant(fx + 0.14 * fw, fy + 0.54 * fh, 58 * u), { p: [[fx + 0.07 * fw, fy + 0.545 * fh], [fx + 0.22 * fw, fy + 0.55 * fh]], w: 0.6 }], a: 0.6, b: 1.3 },
        { s: [...basket(fx + 0.07 * fw, gy + 4 * u, u, 21), ...basket(fx + 0.19 * fw, gy + 14 * u, u, 22)], a: 0.8, b: 1.6 },
        { s: [
          { p: [[cx, fy + 0.1 * fh], [cx + 40 * u, gy - 50 * u]], raw: true, w: 1.2 }, { p: [[cx, fy + 0.1 * fh], [cx - 200 * u, gy]], raw: true, w: 1.5 }, { p: [[cx, fy + 0.1 * fh], [cx + 200 * u, gy]], raw: true, w: 1.5 },
          { p: [[cx, fy + 0.1 * fh], [cx, beam(cx)]], raw: true, w: 0.7 }, { p: [[cx - 240 * u, beam(cx - 240 * u)], [cx + 340 * u, beam(cx + 340 * u)]], raw: true, w: 1.9 },
          { p: [[hx, beam(hx)], [hx, top]], raw: true, w: 0.7 }, { p: [[hx, top], [hx - 95 * u, top + 60 * u]], raw: true, w: 0.7 }, { p: [[hx, top], [hx + 95 * u, top + 60 * u]], raw: true, w: 0.7 },
          ...basket(hx, top + 170 * u, u, 23),
          { p: [[wx, beam(wx)], [wx, beam(wx) + 64 * u]], raw: true, w: 0.7 }, { p: [[wx - 17 * u, beam(wx) + 64 * u], [wx + 17 * u, beam(wx) + 64 * u], [wx + 26 * u, beam(wx) + 116 * u], [wx - 26 * u, beam(wx) + 116 * u]], closed: true, raw: true, fill: P.ink, w: 0.6 },
        ], a: 1.0, b: 2.2 },
        { s: B.person(cx + 345 * u, gy + 6 * u, 300 * u, { flip: true, arm: 'up' }), a: 1.6, b: 2.3 },
        { s: [...B.person(fx + 0.77 * fw, gy + 18 * u, 210 * u, { kind: 'child', arm: 'up', flip: true }), ...B.person(fx + 0.9 * fw, gy + 10 * u, 340 * u, { kind: 'official', flip: true })], a: 1.9, b: 2.9 },
      ], hatch: [{ poly: B.arc(hx, gy + 14 * u, 130 * u, 16 * u), a: 2.4, b: 2.9 }] });
    }
    return (memo[key] = out);
  }

  wk.film = {
    START,
    /** 画一页：tau 为这一页已经过去的秒数，k 为画框内推近的进度。 */
    page(ctx, s, n, tau, k) {
      const u = s.u, pg = pages(s)[n], L = B.layout(s), f = L.frame, a = pg.view[0], b = pg.view[1];
      const v = { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
      B.paper(ctx, s);
      B.frame(ctx, f, seg(tau, 0, 0.5), u);
      ctx.save();
      ctx.beginPath(); ctx.rect(f.x + 11 * u, f.y + 11 * u, f.w - 22 * u, f.h - 22 * u); ctx.clip();
      ctx.translate(f.x + f.w / 2, f.y + f.h / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      pg.groups.forEach((g, i) => { ctx.save(); if (g.dy) ctx.translate(0, g.dy(tau)); B.draw(ctx, g.s, seg(tau, g.a, g.b), { width: 3.4 * u, seed: n * 100 + i * 7 }); ctx.restore(); });
      for (const h of pg.hatch) B.hatch(ctx, h.poly, { spacing: 8 * u, width: 1.4 * u, k: seg(tau, h.a, h.b) });
      ctx.restore();
      B.caption(ctx, CAP[n], L.cap, { size: 40 * u, k: seg(tau, 0.5, 2.7) });
      B.folio(ctx, s, n + 1, seg(tau, 0.2, 0.6));
    },
  };
})();
