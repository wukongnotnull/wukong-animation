// 全片同一张写生：老街巷口。线稿分组（写出的先后）、淡彩色块与取景。
(function () {
  const U = wk.urban, P = wk.urban.palette;
  const memo = {};
  // 画面几何（只依赖画幅，按尺寸缓存）
  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const W = s.W, H = s.H, u = s.u;
    const VP = [0.53 * W, 0.6 * H];
    const L = U.face(VP, { xn: 0.05 * W, yt: 0.2 * H, yb: 0.9 * H, xf: 0.38 * W }); // 左边的老屋
    const R = U.face(VP, { xn: 0.97 * W, yt: 0.07 * H, yb: 0.94 * H, xf: 0.665 * W }); // 右边的三层楼
    const ln = (pts, o = {}) => ({ pts, ...o });
    const thin = { width: 1.5 * u, alpha: 0.8 };
    const g = { guide: [], frame: [], detail: [], wires: [], hatch: [], far: [] };

    // —— 辅助线：视平线与几条透视线（淡、不擦） ——
    g.guide.push(ln([[0.16 * W, VP[1] + 4 * u], [0.86 * W, VP[1] - 3 * u]], { width: 1 * u, alpha: 0.32, over: 30 * u }));
    [[0.12 * W, 0.98 * H], [0.9 * W, 1.0 * H], [0.3 * W, 0.03 * H]].forEach((p) => g.guide.push(ln([p, [wk.lerp(p[0], VP[0], 0.86), wk.lerp(p[1], VP[1], 0.86)]], { width: 1 * u, alpha: 0.28, over: 0 })));

    // —— 左屋：外框、屋檐瓦口、窗、腰线、店面与遮阳棚、门 ——
    g.frame.push(ln([L(0, -0.02), L(0, 1.04)], { width: 2.4 * u }), ln([L(0, 0), L(1, 0)]), ln([L(1, -0.02), L(1, 1.0)]), ln([L(-0.05, 1), L(1, 1)]));
    g.frame.push(ln([L(-0.08, -0.06), L(1.04, -0.06)], { width: 2.4 * u }), ln([L(-0.08, -0.12), L(1.04, -0.12)]));
    for (let a = -0.04; a < 1.02; a += 0.035) g.detail.push(ln([L(a, -0.12), L(a + 0.004, -0.065)], { ...thin, over: 2 * u }));
    const lw1 = L.quad(0.14, 0.4, 0.12, 0.38), lw2 = L.quad(0.56, 0.78, 0.12, 0.36);
    g.frame.push(...U.edges(lw1), ...U.edges(lw2));
    g.detail.push(ln([L(0.27, 0.12), L(0.27, 0.38)], thin), ln([L(0.14, 0.24), L(0.4, 0.24)], thin), ln([L(0.12, 0.405), L(0.42, 0.405)]), ln([L(0.67, 0.12), L(0.67, 0.36)], thin), ln([L(0.54, 0.385), L(0.8, 0.385)]));
    g.frame.push(ln([L(0, 0.47), L(1, 0.47)]), ln([L(0, 0.5), L(1, 0.5)], thin));
    const shop = L.quad(0.1, 0.72, 0.6, 1);
    g.frame.push(...U.edges(shop, { open: true }));
    // 遮阳棚：贴墙的上沿 + 伸向巷子的下沿（一点透视里，垂直墙面的方向是水平的）
    const out = 0.075 * W, awTop = (a) => L(a, 0.54), awBot = (a) => { const p = L(a, 0.64); return [p[0] + out * L.scale(a), p[1]]; };
    const aw = [awTop(0.07), awTop(0.76), awBot(0.76), awBot(0.07)];
    g.frame.push(ln([awTop(0.07), awTop(0.76)]), ln([awBot(0.07), awBot(0.76)], { width: 2.2 * u }), ln([awTop(0.07), awBot(0.07)]), ln([awTop(0.76), awBot(0.76)]));
    const stripes = [];
    for (let i = 0; i < 9; i++) {
      const a0 = wk.lerp(0.07, 0.76, i / 9), a1 = wk.lerp(0.07, 0.76, (i + 1) / 9);
      if (i) g.detail.push(ln([awTop(a0), awBot(a0)], thin));
      if (i % 2 === 0) stripes.push([awTop(a0), awTop(a1), awBot(a1), awBot(a0)]);
      // 垂边的小波浪
      const b0 = awBot(a0), b1 = awBot(a1), m = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + 12 * u * L.scale(a0)];
      g.detail.push(ln([b0, m, b1].flatMap((p, k, arr) => (k ? [[(arr[k - 1][0] + p[0]) / 2, (arr[k - 1][1] + p[1]) / 2 + (k === 1 ? 4 : -4) * u * L.scale(a0)], p] : [p])), { ...thin, over: 0 }));
    }
    const ldoor = L.quad(0.8, 0.95, 0.56, 1);
    g.frame.push(...U.edges(ldoor, { open: true }));
    g.detail.push(ln([L(0.83, 0.62), L(0.83, 0.98)], thin), ln([L(0.92, 0.62), L(0.92, 0.98)], thin));
    // 店里的货架与几只罐子
    for (const b of [0.74, 0.86]) g.detail.push(ln([L(0.16, b), L(0.66, b)], thin));
    for (let i = 0; i < 6; i++) { const p = L(0.2 + i * 0.075, 0.74); g.detail.push(ln(U.ellipse(p[0], p[1] - 14 * u * L.scale(0.2 + i * 0.075), 9 * u * L.scale(0.2 + i * 0.075), 14 * u * L.scale(0.2 + i * 0.075), Math.PI * 0.95, Math.PI * 2.05, 12), { ...thin, over: 0 })); }
    // 墙上的砖缝短线
    const br = wk.rng(41);
    for (let i = 0; i < 16; i++) { const a = br.range(0.02, 0.5), b = br.range(0.04, 0.45); g.detail.push(ln([L(a, b), L(a + 0.04, b)], { width: 1.1 * u, alpha: 0.55, over: 0 })); }

    // —— 右楼：外框、楼层线、窗、窗台与花盆、空调外机、落水管、门 ——
    g.frame.push(ln([R(0, -0.02), R(0, 1.03)], { width: 2.6 * u }), ln([R(0, 0), R(1, 0)]), ln([R(1, -0.01), R(1, 1)]), ln([R(-0.05, 1), R(1, 1)]));
    g.frame.push(ln([R(-0.06, -0.035), R(1.03, -0.035)], { width: 2.4 * u }));
    g.frame.push(ln([R(0, 0.34), R(1, 0.34)]), ln([R(0, 0.66), R(1, 0.66)]));
    const rw1 = R.quad(0.1, 0.36, 0.07, 0.27), rw2 = R.quad(0.56, 0.78, 0.07, 0.27), rw3 = R.quad(0.1, 0.36, 0.41, 0.58), rw4 = R.quad(0.56, 0.78, 0.41, 0.58);
    for (const q of [rw1, rw2, rw3, rw4]) g.frame.push(...U.edges(q));
    g.detail.push(ln([R(0.23, 0.07), R(0.23, 0.27)], thin), ln([R(0.67, 0.07), R(0.67, 0.27)], thin), ln([R(0.23, 0.41), R(0.23, 0.58)], thin), ln([R(0.67, 0.41), R(0.67, 0.58)], thin));
    g.frame.push(ln([R(0.06, 0.6), R(0.4, 0.6)], { width: 2.4 * u }), ln([R(0.06, 0.615), R(0.4, 0.615)], thin));
    // 顶层的小阳台栏杆
    const rail = (a0, a1, b) => { const o2 = -0.035 * W; const pA = R(a0, b), pB = R(a1, b); return [[pA[0] + o2 * R.scale(a0), pA[1]], [pB[0] + o2 * R.scale(a1), pB[1]]]; };
    g.detail.push(ln(rail(0.52, 0.82, 0.29)), ln(rail(0.52, 0.82, 0.2), thin));
    for (let i = 0; i <= 8; i++) { const a = wk.lerp(0.52, 0.82, i / 8); g.detail.push(ln([rail(a, a, 0.2)[0], rail(a, a, 0.29)[0]], { ...thin, over: 2 * u })); }
    // 空调外机：伸出墙面的小盒子 + 风扇圈
    const acA = (a, b) => { const p = R(a, b); return [p[0] - 0.03 * W * R.scale(a), p[1]]; };
    const ac = [acA(0.44, 0.44), acA(0.53, 0.44), acA(0.53, 0.55), acA(0.44, 0.55)];
    g.frame.push(...U.edges(ac));
    const fc = [(ac[0][0] + ac[2][0]) / 2, (ac[0][1] + ac[2][1]) / 2];
    g.detail.push(ln(U.ellipse(fc[0], fc[1], 0.011 * W, 0.022 * H, 0, Math.PI * 2, 24), { ...thin, over: 0 }));
    g.detail.push(ln([R(0.46, 0.0), R(0.46, 1.0)], thin), ln([R(0.475, 0.0), R(0.475, 1.0)], { ...thin, alpha: 0.5 }));
    const rdoor = R.quad(0.14, 0.32, 0.72, 1), rwin = R.quad(0.58, 0.76, 0.74, 0.88);
    g.frame.push(...U.edges(rdoor, { open: true }), ...U.edges(rwin));
    // 花盆（正面画）：窗台上一只陶盆、一丛叶子
    const sill = R(0.23, 0.6), ps = 0.062 * W;
    const pot = [[sill[0] - ps * 0.5, sill[1] - ps * 0.85], [sill[0] + ps * 0.5, sill[1] - ps * 0.85], [sill[0] + ps * 0.36, sill[1]], [sill[0] - ps * 0.36, sill[1]]];
    g.frame.push(...U.edges(pot), ln([[pot[0][0] - 4 * u, pot[0][1] + ps * 0.16], [pot[1][0] + 4 * u, pot[1][1] + ps * 0.16]], thin));
    const leaves = [], lr = wk.rng(77);
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + lr.range(-1.25, 1.25), len = ps * lr.range(0.5, 1.0);
      const b = [sill[0] + lr.range(-0.3, 0.3) * ps, sill[1] - ps * 0.85];
      const tipP = [b[0] + Math.cos(a) * len, b[1] + Math.sin(a) * len];
      const nx = -Math.sin(a) * len * 0.22, ny = Math.cos(a) * len * 0.22;
      const mid = [(b[0] + tipP[0]) / 2, (b[1] + tipP[1]) / 2];
      // 叶子：两道弧（叶尖收拢），点密一些，钢笔线才是弯的
      const side = (sg) => Array.from({ length: 9 }, (_, k) => { const q = k / 8, w = Math.sin(Math.PI * q) * sg; return [b[0] + (tipP[0] - b[0]) * q + nx * w, b[1] + (tipP[1] - b[1]) * q + ny * w]; });
      leaves.push([...side(1), ...side(-1).reverse()]);
      g.detail.push(ln(side(1), { ...thin, over: 0 }), ln(side(-1), { ...thin, over: 0 }));
    }
    const flowers = [];
    for (let i = 0; i < 16; i++) flowers.push({ x: sill[0] + lr.range(-0.55, 0.55) * ps, y: sill[1] - ps * lr.range(1.15, 1.75), r: lr.range(4, 8) * u });
    const buds = flowers.filter((_, i) => i % 4 === 1).map((f) => ({ x: f.x + 8 * u, y: f.y + 10 * u, r: f.r * 0.6 }));
    flowers.forEach((f, i) => i % 3 === 0 && g.detail.push(ln(U.ellipse(f.x, f.y, f.r * 1.1, f.r, 0, Math.PI * 1.8, 8), { width: 1 * u, alpha: 0.6, over: 0 })));
    const pot2c = R(0.32, 0.6), pot2 = [[pot2c[0] - ps * 0.25, pot2c[1] - ps * 0.42], [pot2c[0] + ps * 0.25, pot2c[1] - ps * 0.42], [pot2c[0] + ps * 0.18, pot2c[1]], [pot2c[0] - ps * 0.18, pot2c[1]]];
    g.detail.push(...U.edges(pot2, { line: thin }));
    const cactus = [[pot2c[0] - ps * 0.12, pot2c[1] - ps * 0.42], [pot2c[0] - ps * 0.14, pot2c[1] - ps * 0.85], [pot2c[0] + ps * 0.12, pot2c[1] - ps * 0.85], [pot2c[0] + ps * 0.12, pot2c[1] - ps * 0.42]];
    g.detail.push(ln(U.ellipse(pot2c[0], pot2c[1] - ps * 0.68, ps * 0.13, ps * 0.27, Math.PI * 0.95, Math.PI * 2.05, 14), { ...thin, over: 0 }));

    // —— 巷子尽头：正面的小屋、坡顶、门窗，屋后一棵树 ——
    const fx0 = 0.375 * W, fx1 = 0.68 * W, fy = 0.698 * H, ft = 0.52 * H;
    g.far.push(ln([[fx0, ft], [fx1, ft]], thin), ln([[fx0 + 0.01 * W, ft], [fx0 + 0.01 * W, fy]], thin), ln([[fx1 - 0.01 * W, ft], [fx1 - 0.01 * W, fy]], thin));
    g.far.push(ln([[fx0 - 0.01 * W, ft + 4 * u], [0.53 * W, 0.44 * H], [fx1 + 0.012 * W, ft + 4 * u]], { ...thin, over: 6 * u }));
    g.far.push(...U.edges([[0.5 * W, 0.6 * H], [0.545 * W, 0.6 * H], [0.545 * W, fy], [0.5 * W, fy]], { open: true, line: thin }));
    g.far.push(...U.edges([[0.42 * W, 0.565 * H], [0.465 * W, 0.565 * H], [0.465 * W, 0.62 * H], [0.42 * W, 0.62 * H]], { line: thin }), ...U.edges([[0.585 * W, 0.565 * H], [0.63 * W, 0.565 * H], [0.63 * W, 0.62 * H], [0.585 * W, 0.62 * H]], { line: thin }));
    // 巷子里走过的一个人（几笔带过）
    const hx = 0.56 * W, hy = 0.735 * H, hh = 0.13 * H;
    const person = [[hx - hh * 0.09, hy - hh * 0.78], [hx + hh * 0.1, hy - hh * 0.78], [hx + hh * 0.08, hy - hh * 0.42], [hx - hh * 0.08, hy - hh * 0.42]];
    g.far.push(ln(U.ellipse(hx, hy - hh * 0.88, hh * 0.065, hh * 0.08, 0, Math.PI * 2, 14), { ...thin, over: 0 }));
    g.far.push(ln([person[0], person[3]], thin), ln([person[1], person[2]], thin), ln([person[3], [hx - hh * 0.07, hy]], thin), ln([person[2], [hx + hh * 0.06, hy - hh * 0.02]], thin), ln([person[1], [hx + hh * 0.16, hy - hh * 0.5]], thin));
    const tree = [];
    const tr = wk.rng(9);
    for (let i = 0; i < 7; i++) { const cx = 0.45 * W + tr.range(-0.04, 0.05) * W, cy = 0.39 * H + tr.range(-0.04, 0.03) * H; tree.push(ln(U.ellipse(cx, cy, tr.range(22, 38) * u, tr.range(16, 26) * u, tr.range(0, 3), tr.range(3.5, 6.5), 14), { ...thin, over: 0 })); }
    g.far.push(...tree, ln([[0.452 * W, 0.47 * H], [0.455 * W, 0.42 * H]], thin));
    // 地面：路缘与石板缝（收向灭点）
    for (const x of [0.2, 0.42, 0.62, 0.82]) g.far.push(ln([[x * W, 1.02 * H], [wk.lerp(x * W, VP[0], 0.8), wk.lerp(1.02 * H, VP[1], 0.8)]], { width: 1.1 * u, alpha: 0.5, over: 0 }));
    const cr = wk.rng(12);
    for (let i = 0; i < 9; i++) { const y = cr.range(0.75, 0.98) * H, x = cr.range(0.25, 0.75) * W; g.far.push(ln([[x, y], [x + cr.range(30, 70) * u * (y / H), y + cr.range(-2, 2) * u]], { width: 1 * u, alpha: 0.5, over: 0 })); }

    // —— 电线杆与电线 ——
    const pole = L(0.52, 1), px = pole[0] + 0.012 * W, ptop = 0.1 * H;
    g.wires.push(ln([[px, pole[1] + 6 * u], [px + 2 * u, ptop]], { width: 3.4 * u, over: 4 * u }), ln([[px + 7 * u, pole[1] + 6 * u], [px + 8 * u, ptop + 10 * u]], { width: 1.6 * u }));
    g.wires.push(ln([[px - 0.035 * W, ptop + 26 * u], [px + 0.04 * W, ptop + 22 * u]], { width: 2.4 * u }), ln([[px - 0.025 * W, ptop + 60 * u], [px + 0.028 * W, ptop + 58 * u]], { width: 2 * u }));
    const far = [0.615 * W, 0.37 * H];
    g.wires.push(ln([[far[0], 0.66 * H], [far[0] + 1 * u, far[1]]], { width: 1.8 * u }), ln([[far[0] - 12 * u, far[1] + 8 * u], [far[0] + 14 * u, far[1] + 7 * u]], { width: 1.3 * u }));
    const cross = [[px - 0.03 * W, ptop + 26 * u], [px + 0.035 * W, ptop + 22 * u], [px - 0.02 * W, ptop + 60 * u]];
    g.wires.push(ln(U.wire(cross[0], [-0.03 * W, 0.14 * H], 40 * u), { width: 1.4 * u, over: 0 }), ln(U.wire(cross[2], [-0.03 * W, 0.24 * H], 36 * u), { width: 1.4 * u, over: 0 }));
    g.wires.push(ln(U.wire(cross[1], [1.03 * W, 0.1 * H], 70 * u), { width: 1.4 * u, over: 0 }), ln(U.wire(cross[1], [1.03 * W, 0.17 * H], 90 * u), { width: 1.2 * u, over: 0 }));
    g.wires.push(ln(U.wire(cross[0], [far[0] - 12 * u, far[1] + 8 * u], 30 * u), { width: 1.2 * u, over: 0 }), ln(U.wire(cross[2], [far[0] + 14 * u, far[1] + 7 * u], 24 * u), { width: 1.1 * u, over: 0 }));
    g.wires.push(ln(U.wire([px + 8 * u, ptop + 40 * u], R(0.0, 0.2), 50 * u), { width: 1.2 * u, over: 0 }));

    // —— 排线阴影：遮阳棚下的店里、门洞、右楼背光的远端、窗洞 ——
    g.hatch.push(...U.hatch(L.quad(0.1, 0.72, 0.64, 0.74), { angle: 1.05, spacing: 9 * u, seed: 3, width: 1.2 * u }));
    g.hatch.push(...U.hatch(ldoor, { angle: 1.1, spacing: 8 * u, seed: 4, width: 1.2 * u }));
    g.hatch.push(...U.hatch(R.quad(0.8, 1, 0.66, 1), { angle: -1.0, spacing: 10 * u, seed: 5, width: 1.1 * u, alpha: 0.55 }));
    g.hatch.push(...U.hatch(rdoor, { angle: -1.15, spacing: 8 * u, seed: 6, width: 1.2 * u }));
    g.hatch.push(...U.hatch([R(-0.06, -0.035), R(1.03, -0.035), R(1.03, 0.0), R(-0.06, 0.0)], { angle: -0.9, spacing: 7 * u, seed: 7, width: 1.1 * u, alpha: 0.6 }));

    // —— 淡彩色块（故意不贴线：错开、缩进或溢出） ——
    const tints = {
      lwall: { poly: [L(0, 0), L(1, 0), L(1, 1), L(0, 1)], color: P.ochre, color2: '#E3B877', alpha: 0.45, shift: [-10 * u, 8 * u], scale: 0.94, from: L(0.2, 0.3), seed: 11 },
      lshade: { poly: L.quad(0.05, 0.9, 0.6, 1.02), color: P.shadow, alpha: 0.38, shift: [6 * u, 4 * u], scale: 0.98, seed: 12 },
      eave: { poly: [L(-0.08, -0.12), L(1.04, -0.12), L(1.04, -0.06), L(-0.08, -0.06)], color: P.payne, alpha: 0.4, shift: [0, 5 * u], scale: 1, seed: 13 },
      awning: stripes.map((p, i) => ({ poly: p, color: P.rose, alpha: 0.6, shift: [-4 * u, 3 * u], scale: 1.05, seed: 20 + i })),
      ldoor: { poly: ldoor, color: P.teal, alpha: 0.5, shift: [5 * u, -6 * u], scale: 0.9, seed: 14 },
      lwin: [lw1, lw2].map((p, i) => ({ poly: p, color: P.teal, alpha: 0.35, shift: [4 * u, 4 * u], scale: 0.85, seed: 15 + i })),
      rwall: { poly: [R(0, 0), R(1, 0), R(1, 0.7), R(0.55, 0.64), R(0.25, 0.5), R(0, 0.44)], color: '#E2A98A', color2: P.shadow, alpha: 0.34, shift: [10 * u, -6 * u], scale: 0.92, from: R(0.1, 0.2), seed: 31 },
      rshade: { poly: R.quad(0.6, 1, 0.66, 1.02), color: P.shadow, alpha: 0.4, shift: [-6 * u, 0], scale: 1, seed: 32 },
      rwin: [rw1, rw2, rw3, rw4, rwin].map((p, i) => ({ poly: p, color: P.sky, alpha: 0.32, shift: [-5 * u, 4 * u], scale: 0.82, seed: 33 + i })),
      ac: { poly: ac, color: '#B9B7C2', alpha: 0.4, shift: [3 * u, 3 * u], scale: 0.95, seed: 39 },
      pot: { poly: pot, color: P.brick, color2: '#A85A3C', alpha: 0.7, shift: [-3 * u, 2 * u], scale: 1.04, seed: 41 },
      pot2: { poly: pot2, color: P.brick, alpha: 0.55, shift: [2 * u, 1 * u], scale: 1, seed: 42 },
      cactus: { poly: cactus, color: P.sap, alpha: 0.55, shift: [3 * u, 0], scale: 1, seed: 43 },
      leaves: leaves.map((p, i) => ({ poly: p, color: i % 3 ? P.sap : '#5E8A4A', alpha: 0.55, shift: [3 * u, 2 * u], scale: 1.15, seed: 50 + i })),
      person: { poly: person, color: P.teal, alpha: 0.6, shift: [2 * u, 1 * u], scale: 1.1, seed: 67 },
      far: { poly: [[fx0, ft], [fx1, ft], [fx1, fy], [fx0, fy]], color: '#E8C99A', alpha: 0.35, shift: [6 * u, 0], scale: 0.92, seed: 61 },
      roof: { poly: [[fx0 - 0.01 * W, ft + 4 * u], [0.53 * W, 0.44 * H], [fx1 + 0.012 * W, ft + 4 * u]], color: P.brick, alpha: 0.45, shift: [-6 * u, 3 * u], scale: 0.96, seed: 62 },
      tree: { poly: U.swatch(0.405 * W, 0.335 * H, 0.1 * W, 0.12 * H, 63), color: P.sap, color2: '#9DB76A', alpha: 0.55, shift: [8 * u, 6 * u], scale: 1, seed: 63 },
      ground: { poly: U.swatch(0.2 * W, 0.76 * H, 0.62 * W, 0.13 * H, 64), color: P.shadow, color2: '#C9B9A6', alpha: 0.24, shift: [0, 0], scale: 1, seed: 64 },
      sky: { poly: U.swatch(0.24 * W, 0.03 * H, 0.6 * W, 0.24 * H, 65), color: P.sky, color2: '#A9C6E0', alpha: 0.5, shift: [0, 0], scale: 1, from: [0.62 * W, 0.12 * H], seed: 65 },
      sky2: { poly: U.swatch(0.62 * W, 0.22 * H, 0.16 * W, 0.06 * H, 66), color: P.sky, alpha: 0.3, shift: [0, 0], scale: 1, seed: 66 },
    };
    // 点睛：窗洞里、檐下、门缝的几笔深色
    const accents = [
      { poly: R.quad(0.12, 0.22, 0.43, 0.5), color: P.payne }, { poly: R.quad(0.58, 0.66, 0.09, 0.16), color: P.payne },
      { poly: L.quad(0.15, 0.26, 0.13, 0.2), color: P.payne }, { poly: L.quad(0.81, 0.9, 0.58, 0.66), color: P.payne },
      { poly: [[0.502 * W, 0.61 * H], [0.52 * W, 0.61 * H], [0.52 * W, fy], [0.502 * W, fy]], color: P.payne },
    ].map((a, i) => ({ ...a, alpha: 0.55, shift: [2 * u, 2 * u], scale: 0.9, seed: 80 + i }));
    const darks = [ln([L(0, 0.6), L(0.95, 0.6)], { width: 3.4 * u }), ln([R(0.06, 0.6), R(0.4, 0.6)], { width: 3.4 * u }), ln([awBot(0.07), awBot(0.76)], { width: 3.6 * u }), ln([[px, pole[1] + 6 * u], [px + 2 * u, 0.4 * H]], { width: 5 * u, over: 0 }), ln([R(0, 0.66), R(0.5, 0.66)], { width: 3 * u })];
    return (memo[key] = { g, tints, accents, darks, flowers, buds, VP, sill });
  }

  wk.film = {
    views(s) {
      const O = build(s);
      return {
        full: { cx: 0.5 * s.W, cy: 0.5 * s.H, zoom: 1 },
        shop: { cx: 0.3 * s.W, cy: 0.6 * s.H, zoom: 1.75 },
        pot: { cx: O.sill[0], cy: O.sill[1] - 0.05 * s.H, zoom: 2.9 },
      };
    },
    blend: U.blendView,
    /** st: 各步进度 0..1 —— guide frame detail wires hatch far（线）· lwall … sky（色）· flowers accents darks note */
    scene(ctx, s, v, st) {
      const O = build(s), u = s.u, view = U.view(s, U.clampView(s, v));
      const T = (name, k) => {
        const d = O.tints[name];
        if (!(k > 0)) return;
        if (Array.isArray(d)) d.forEach((x, i) => U.tint(ctx, s, x.poly, { ...x, progress: wk.stagger(k, i, d.length, 0, 1, 0.5), view }));
        else U.tint(ctx, s, d.poly, { ...d, progress: k, view });
      };
      U.paper(ctx, s);
      // 淡彩在下，钢笔线压在上面（顺序上是先画线，叠放时线一直在最上层）
      T('sky', st.sky); T('sky2', st.sky);
      T('tree', st.tree); T('far', st.farTint); T('person', st.farTint); T('roof', st.farTint); T('ground', st.ground);
      T('lwall', st.lwall); T('lshade', st.lshade); T('eave', st.lwall); T('awning', st.awning); T('ldoor', st.ldoor); T('lwin', st.ldoor);
      T('rwall', st.rwall); T('rshade', st.rwall); T('rwin', st.rwin); T('ac', st.rwin);
      T('pot', st.pot); T('pot2', st.pot); T('cactus', st.leaves); T('leaves', st.leaves);
      if (st.accents > 0) O.accents.forEach((a, i) => U.tint(ctx, s, a.poly, { ...a, progress: wk.stagger(st.accents, i, O.accents.length, 0, 1, 0.5), view }));
      U.vignette(ctx, s, { cx: 0.5, cy: 0.5, rx: 0.45, ry: 0.44, feather: 40, seed: 7, view });
      ctx.save();
      view(ctx);
      if (st.flowers > 0) {
        U.dots(ctx, O.flowers, { color: P.rose, progress: st.flowers, u, alpha: 0.75 });
        U.dots(ctx, O.buds, { color: '#E0A13C', progress: wk.seg(st.flowers, 0.5, 1), u, alpha: 0.7 });
      }
      const G = O.g;
      U.ink(ctx, G.guide, st.guide ?? 0, { u, seed: 1 });
      U.ink(ctx, G.frame, st.frame ?? 0, { u, seed: 2, overlap: 0.85 });
      U.ink(ctx, G.far, st.far ?? 0, { u, seed: 3, overlap: 0.85 });
      U.ink(ctx, G.wires, st.wires ?? 0, { u, seed: 4, overlap: 0.6 });
      U.ink(ctx, G.detail, st.detail ?? 0, { u, seed: 5, overlap: 0.9 });
      U.ink(ctx, G.hatch, st.hatch ?? 0, { u, seed: 6, overlap: 0.9 });
      U.ink(ctx, O.darks, st.darks ?? 0, { u, seed: 7, overlap: 0.5 });
      if (st.note > 0) {
        U.note(ctx, '四月十二日 · 青苔巷口', { x: 0.93 * s.W, y: 0.9 * s.H, size: 40 * u, progress: st.note, align: 'right' });
        U.note(ctx, '晴，午后有风', { x: 0.93 * s.W, y: 0.948 * s.H, size: 30 * u, progress: wk.seg(st.note, 0.6, 1), align: 'right' });
      }
      ctx.restore();
    },
  };
})();
