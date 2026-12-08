// 全片共用：一个以米为单位的世界，焦点（原点）落在一片叶子的侧脉旁边；叶子长在树冠里，树在林子里，林子在山坡上。
// 镜头只有一条变焦曲线：视野从约 3 毫米以指数速度拉远到约 3 千米（六个数量级），没有硬切；五个镜头只是这条曲线上的五段。
// 每级场景只在自己看得见的缩放区间里画：叶脉网 l < -1.15，树枝与叶簇 l < 0.85，地面 l > 0.8，远山、云 l > 1.6（l = log10 视野宽，米）。
// 「当前尺度」= 视野宽 ÷ 3（画面中间三分之一里那样东西的大小）。数据为示意。
(function () {
  const Z = wk.scalezoom, C = Z.palette;
  const ZOOM = { t0: 0.8, t1: 14.2, from: -2.5, to: 3.5, ramp: 0.18 };
  const SHIFT = Math.log10(3), FX = 0.4, FY = 0.52;
  const STOPS = [{ at: -3, name: '叶脉' }, { at: -1.05, name: '叶子' }, { at: 1, name: '树' }, { at: 2.2, name: '林子' }, { at: 3, name: '山' }];

  // —— 山：主坡（树长在上面）、两道远山 ——
  const ground = Z.profile([[-3400, 640, 0.1], [-2000, 430, -0.2], [-1100, 250, -0.28], [-420, 42, -0.12], [0, 6.2, -0.03], [200, -40, -0.45], [470, -330, -0.95], [720, -560, 0], [980, -390, 0.85], [1400, -120, 0.5], [2100, 170, 0.3], [3200, 380, 0.12], [4400, 520, 0.1]]);
  const foothill = Z.profile([[-3400, 520, 0], [-2100, 470, 0], [-800, 560, 0], [400, 470, 0], [1500, 560, 0], [2600, 450, 0], [4400, 540, 0]]);
  const ridgeNear = Z.profile([[-3600, 60, 0], [-2400, -200, 0], [-1500, -20, 0.2], [-800, -120, 0], [200, 60, 0], [1300, -60, 0], [2300, -250, 0], [3300, 40, 0], [4400, -100, 0]]);
  const ridgeFar = Z.profile([[-3800, -60, 0], [-2700, -320, 0], [-1600, -200, 0], [-500, -400, 0], [800, -230, 0], [1800, -440, 0], [2900, -250, 0], [4500, -380, 0]]);
  const RIVER = (() => { const p = []; for (let i = 0; i <= 40; i++) { const x = wk.lerp(900, 2900, i / 40); p.push([x + 45 * Math.sin(i * 0.7), ground(x) + 4]); } return p; })();
  const CLOUDS = [[-1350, -640, 200], [180, -820, 170], [1700, -560, 230], [-2600, -500, 170]];
  const SUN = [1250, -760, 105];

  // —— 林子：五排树，最前一排正中是焦点所在的那棵 ——
  const FOREST = [-330, 270];
  const TREES = (() => {
    const rng = wk.rng(8301), out = [];
    for (let r = 4; r >= 0; r--) {
      for (let x = FOREST[0] + rng() * 6; x < FOREST[1]; x += 5.2 + rng() * 3.2) {
        const edge = Math.min(x - FOREST[0], FOREST[1] - x) / 60;
        if (rng() > 0.35 + edge || (r === 0 && Math.abs(x + 1.2) < 6)) continue;
        out.push(Z.makeTree(rng, { x, ground: ground(x) - r * 3.1, h: (7 + rng() * 4) * (1 - 0.04 * r), kind: rng() < 0.12 + 0.09 * r ? 'pine' : 'broad' }));
      }
    }
    for (let i = 0; i < 190; i++) { // 山坡上零散的树：离林子越近越密，往山顶越稀
      const q = rng(), x = i < 46 ? wk.lerp(-2400, 3000, q) : q < 0.5 ? FOREST[0] - 40 - 700 * Math.pow(rng(), 2) : FOREST[1] + 40 + 520 * Math.pow(rng(), 1.6);
      if (x > FOREST[0] - 40 && x < FOREST[1] + 40) continue;
      out.push(Z.makeTree(rng, { x, ground: ground(x) + (i < 46 ? 0 : 8 + 160 * Math.pow(rng(), 1.5)), h: 6 + rng() * 6, kind: rng() < 0.5 ? 'pine' : 'broad' })); // 前后错开，坡面上也有树
    }
    return out;
  })();
  const FOCUS_TREE = Z.makeTree(wk.rng(17), { x: -1.2, ground: ground(-1.2), h: 9.2, tone: 0 });
  const PATCHES = [[-1080, -820], [1020, 1260], [1650, 1950], [-1950, -1680], [FOREST[0] - 6, FOREST[1] + 6]];
  const scallop = (x, a) => a * (0.6 + 0.4 * Math.sin(x * 0.11) * Math.sin(x * 0.037 + 1));
  const TUFTS = (() => { const rng = wk.rng(8302), out = []; for (let x = -40; x < 40; x += 0.35 + rng() * 0.5) out.push([x, 0.25 + rng() * 0.3, rng()]); return out; })();

  // —— 枝与叶：焦点叶子（长 9 厘米）和它所在的一枝，背后是树冠深处的叶子 ——
  const LEAF = Z.leafGeom(0.09, 0.042, 6);
  const FV = LEAF.veins[4][7]; // 第三对侧脉（+b 一侧）中段
  const FOCUS = Z.leafAt(LEAF, -1.05, FV[0], FV[1] + 0.00045);
  const TWIG = [[-1.0, 0.7], [FOCUS.x - 0.3, FOCUS.y + 0.2], [FOCUS.x - 0.005, FOCUS.y + 0.012], [FOCUS.x + 0.32, FOCUS.y - 0.16], [FOCUS.x + 0.55, FOCUS.y - 0.34]];
  const twigAt = (q) => { const n = TWIG.length - 1, i = Math.min(n - 1, Math.floor(q * n)), f = q * n - i; return [wk.lerp(TWIG[i][0], TWIG[i + 1][0], f), wk.lerp(TWIG[i][1], TWIG[i + 1][1], f)]; };
  const TWIG_LEAVES = (() => {
    const rng = wk.rng(8303), out = [];
    [0.32, 0.42, 0.62, 0.7, 0.8, 0.88, 0.96].forEach((q, i) => {
      const [x, y] = twigAt(q), sz = 0.7 + 0.3 * rng();
      out.push({ g: Z.leafGeom(0.09 * sz, 0.042 * sz, 6), x, y, ang: -0.55 + (i % 2 ? -1.15 : 0.95) + (rng() - 0.5) * 0.4, petiole: 0.012, color: i % 3 ? C.leaf : '#63A957', shade: C.leafShade });
    });
    return out;
  })();
  const DEEP = (() => {
    const rng = wk.rng(8304), out = [], cols = [['#4A8B4B', '#438146'], ['#509352', '#488A4B'], ['#447F47', '#3E7742']];
    for (let i = 0; i < 170; i++) {
      const r = 0.06 + 1.6 * Math.pow(rng(), 0.7), a = rng() * Math.PI * 2, sz = 0.75 + 0.35 * rng(), c = cols[i % 3];
      out.push({ g: Z.leafGeom(0.09 * sz, 0.04 * sz, 5), x: Math.cos(a) * r - 0.2, y: Math.sin(a) * r * 0.8 + 0.1, ang: rng() * Math.PI * 2, color: c[0], shade: c[1] });
    }
    return out;
  })();

  /** 焦点叶子上更细一级的细节：叶肉网眼、细脉、游离脉梢、气孔。 */
  function veinDetail(ctx, v) {
    Z.mesh(ctx, v, { pitch: 0.0009, width: 0.00008, color: '#78B862', fills: [C.tissue, C.tissueAlt], seed: 3, jit: 0.4, rot: 0.5, minPx: 14 });
    Z.mesh(ctx, v, { pitch: 0.0003, width: 0.000026, color: '#6BAE5B', keep: 0.62, seed: 9, jit: 0.42, rot: -0.35, minPx: 16 });
    Z.stomata(ctx, v, { pitch: 0.00016, size: 0.00003, keep: 0.3, seed: 21, minPx: 4 });
  }

  /** 上一级的取景框：每个整数量级的视野画成一个白框，随拉远缩向焦点。 */
  function frames(ctx, s, v) {
    for (let n = Math.floor(v.l) - 2; n <= Math.floor(v.l); n++) {
      const w = (Math.pow(10, n) / v.f) * s.W, a = wk.smoothstep(0.03, 0.08, w / s.W) * (1 - wk.smoothstep(0.55, 0.9, w / s.W));
      if (a <= 0) continue;
      ctx.save(); ctx.globalAlpha = 0.75 * a; ctx.strokeStyle = C.card; ctx.lineWidth = 2.5 * s.u;
      ctx.strokeRect(v.ox - FX * w, v.oy - FY * w * (s.H / s.W), w, w * (s.H / s.W));
      ctx.restore();
    }
  }

  wk.film = {
    ZOOM, SHIFT,
    /** 画出全片时间 gt 的那一帧。 */
    scene(ctx, s) {
      const gt = s.gt, l = Z.track(gt, ZOOM), v = Z.view(s, l, FX, FY);
      ctx.fillStyle = C.sky; ctx.fillRect(0, 0, s.W, s.H);
      Z.world(ctx, v);
      if (l > -2.05) {
        if (l > 1.6) {
          ctx.fillStyle = C.sun; ctx.beginPath(); ctx.arc(SUN[0], SUN[1], SUN[2], 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.cloud;
          for (const [x, y, r] of CLOUDS) if (Z.sees(v, x - 2 * r, y - r, x + 2 * r, y + r)) { ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.42, 0, 0, Math.PI * 2); ctx.ellipse(x - 0.4 * r, y - 0.25 * r, r * 0.75, r * 0.5, 0, 0, Math.PI * 2); ctx.ellipse(x + 0.5 * r, y - 0.2 * r, r * 0.6, r * 0.42, 0, 0, Math.PI * 2); ctx.fill(); }
          Z.land(ctx, v, ridgeFar, { color: C.ridgeFar });
          Z.land(ctx, v, ridgeNear, { color: C.ridgeNear });
        }
        if (l > 0.8) {
          Z.land(ctx, v, ground, { color: C.hill });
          Z.land(ctx, v, (x) => ground(x) + (x - 720) * 0.55, { color: C.hillDark, top: ground, x0: 720, x1: 3400, n: 90 }); // 背光的一面
          Z.land(ctx, v, (x) => ground(x) + 40 + 18 * Math.sin(x * 0.05), { color: C.rock, top: (x) => ground(x) - 0.5, x0: 600, x1: 850, n: 60 });
          if (l > 2.2) { ctx.save(); ctx.globalAlpha = Z.fade(l, 2.2, 2.6, Infinity, Infinity); ctx.strokeStyle = C.river; ctx.lineWidth = 22; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore(); }
          if (l > 1.8) Z.land(ctx, v, (x) => ground(x) + 70 + 30 * Math.sin(x * 0.006), { color: '#8FBD84', top: (x) => ground(x) + 22 + 10 * Math.sin(x * 0.011), x0: -1300, x1: 760, n: 80 }); // 林下一道浅色草坡
          if (l > 2.4) Z.land(ctx, v, foothill, { color: C.hillDark });
          for (const [a, b] of PATCHES) Z.land(ctx, v, (x) => ground(x) + 2, { color: C.patch, top: (x) => ground(x) - 17 - scallop(x, 5) + 14 * Math.pow(1 - Math.min(1, Math.min(x - a, b - x) / 40), 2), x0: a, x1: b, n: 80 });
        }
        for (const tr of TREES) Z.tree(ctx, v, tr);
        Z.tree(ctx, v, FOCUS_TREE);
        if (l > 0.9 && l < 2.2) {
          // 草丛：焦点那棵树脚下，几十像素一米时出现
          ctx.save(); ctx.globalAlpha = Z.lod(v, 1, 14, 30) * Z.fade(l, -Infinity, -Infinity, 1.8, 2.2); ctx.fillStyle = C.grass; ctx.beginPath();
          for (const [x, h, q] of TUFTS) { const y = ground(x) + 0.05; for (let i = -1; i <= 1; i++) { ctx.moveTo(x + i * 0.12 - 0.05, y); ctx.lineTo(x + i * 0.16 + (q - 0.5) * 0.1, y - h * (1 - 0.25 * Math.abs(i))); ctx.lineTo(x + i * 0.12 + 0.05, y); } }
          ctx.fill(); ctx.restore();
        }
      }
      const leafA = Z.fade(l, -Infinity, -Infinity, 0.35, 0.85);
      if (leafA > 0) {
        ctx.save(); ctx.globalAlpha = leafA;
        for (const lf of DEEP) Z.leaf(ctx, v, lf);
        ctx.strokeStyle = C.trunk; ctx.lineCap = ctx.lineJoin = 'round';
        for (let i = 0; i < TWIG.length - 1; i++) { ctx.lineWidth = 0.016 - 0.0028 * i; ctx.beginPath(); ctx.moveTo(TWIG[i][0], TWIG[i][1]); ctx.lineTo(TWIG[i + 1][0], TWIG[i + 1][1]); ctx.stroke(); }
        for (const lf of TWIG_LEAVES) Z.leaf(ctx, v, lf);
        const vd = Z.fade(l, -Infinity, -Infinity, -1.75, -1.15);
        Z.leaf(ctx, v, { ...FOCUS, petiole: 0.012, inner: vd > 0 ? (c) => { c.save(); c.globalAlpha *= vd; veinDetail(c, v); c.restore(); } : null });
        ctx.restore();
      }
      ctx.restore();
      frames(ctx, s, v);
      // 屏幕上的标尺与文字
      const u = s.u;
      Z.ruler(ctx, s, { l: l - SHIFT, stops: STOPS, u, x: s.W - 170 * u, top: 0.12 * s.H, bottom: 0.78 * s.H });
      Z.scalebar(ctx, s, v, { x: 76 * u, y: s.H - 72 * u, u, note: '示意' });
      Z.title(ctx, s, { text: '从一片叶子到一座山', sub: '尺度示意 · 每格一个数量级', x: 56 * u, y: 52 * u, u, alpha: 1 - wk.seg(gt, 2.2, 2.8) + wk.seg(gt, 14.6, 15.1) });
    },
  };
})();
