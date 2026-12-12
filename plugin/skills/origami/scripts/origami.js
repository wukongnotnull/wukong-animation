/* 折纸积木 —— 挂在 wk.ori 下。依赖 wk.three。
 * 一切都是折出来的平面：每个面一种颜色、折痕分明（平面法线）、纸有细纤维；
 * 光从一侧打过来，折痕两边一亮一暗。纸真的会沿折痕折起来。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const ori = (wk.ori = {});

  ori.palette = {
    bg: '#EFE7DA', bg2: '#E2D6C4', table: '#E9DFCF', paper: '#FFFDF8', red: '#E2574C', red2: '#C8443B', indigo: '#3E5C8A', teal: '#4FA39A', mint: '#A9D6C2',
    sand: '#F2C879', sun: '#F3A25B', ink: '#2E2A28',
  };

  /** 纸材质：哑光、平面明暗、双面、细纤维凹凸。 */
  ori.paper = function (color, { seed = 58 } = {}) {
    const T = TH.lib(), tex = TH.noise({ size: 256, seed, scale: 24, octaves: 2, fibers: 500, contrast: 0.6 });
    return new T.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, flatShading: true, side: T.DoubleSide, bumpMap: tex, bumpScale: 0.4 });
  };

  /** 三角面网格：pts 是 [[x,y,z]×3, …]。 */
  ori.tris = function (parent, tris, material, offset = 0) {
    const T = TH.lib(), arr = [];
    tris.forEach((tri) => tri.forEach((p) => arr.push(p[0], p[1] + offset, p[2])));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
    const uv = []; for (let i = 0; i < arr.length; i += 3) uv.push(arr[i] * 0.3, arr[i + 2] * 0.3 + arr[i + 1] * 0.3);
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, material); m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  /** 绕过原点的轴旋转的铰链组。 */
  ori.hinge = function (parent, axis) {
    const T = TH.lib(), g = new T.Group();
    g.userData.axis = new T.Vector3(...axis).normalize();
    parent.add(g);
    return g;
  };
  ori.turn = function (hinge, angle) { hinge.quaternion.setFromAxisAngle(hinge.userData.axis, angle); };

  /**
   * 一张正方形纸（边长 2h，平放在 xz 平面），两道折痕：先沿对角线对折成三角形，再对折成小三角形。
   * 返回 { group, fold(k1, k2) }，k 0..1 是两道折痕各自折过的程度。正面 front、反面 back 两色。
   */
  ori.sheet = function (parent, { h = 2, front = ori.palette.red, back = ori.palette.paper } = {}) {
    const T = TH.lib(), g = new T.Group(); parent.add(g);
    const mf = ori.paper(front), e = 0.004;
    const A = [-h, 0, -h], B = [h, 0, -h], C = [h, 0, h], D = [-h, 0, h], O = [0, 0, 0];
    // 第一道折痕：A–C 对角线；第二道：O–B
    ori.tris(g, [[B, O, A]], mf);
    const p1a = ori.hinge(g, [1, 0, 1]); ori.tris(p1a, [[D, O, A]], mf, e);
    const p2 = ori.hinge(g, [1, 0, -1]); ori.tris(p2, [[B, O, C]], mf, 2 * e);
    const p1b = ori.hinge(p2, [1, 0, 1]); ori.tris(p1b, [[D, O, C]], mf, 3 * e);
    void back;
    return {
      group: g,
      fold(k1, k2) { ori.turn(p1a, -Math.PI * k1 * 0.995); ori.turn(p1b, -Math.PI * k1 * 0.995); ori.turn(p2, Math.PI * k2 * 0.99); },
    };
  };

  /** 纸鹤：身体两片、脖子、尾巴、头，两只翅膀（wing 铰链绕 x 轴扇动）。朝 +x。 */
  ori.crane = function (parent, { color = ori.palette.red } = {}) {
    const T = TH.lib(), g = new T.Group(), m = ori.paper(color);
    const tb = [-0.6, 0.05, 0], hb = [0.6, 0.05, 0], top = [0, 0.42, 0], bot = [0, -0.12, 0];
    ori.tris(g, [[tb, top, [0, 0.12, 0.12]], [hb, top, [0, 0.12, 0.12]], [tb, top, [0, 0.12, -0.12]], [hb, top, [0, 0.12, -0.12]], [tb, bot, [0, 0.12, 0.12]], [hb, bot, [0, 0.12, 0.12]], [tb, bot, [0, 0.12, -0.12]], [hb, bot, [0, 0.12, -0.12]]], m);
    ori.tris(g, [[[0.25, 0.08, 0.03], [0.5, 0.18, 0], [1.05, 0.78, 0]], [[0.25, 0.08, -0.03], [0.5, 0.18, 0], [1.05, 0.78, 0]], [[1.05, 0.78, 0], [0.98, 0.74, 0.02], [1.3, 0.62, 0]]], m);
    ori.tris(g, [[[-0.25, 0.08, 0.03], [-0.5, 0.18, 0], [-1.15, 0.8, 0]], [[-0.25, 0.08, -0.03], [-0.5, 0.18, 0], [-1.15, 0.8, 0]]], m);
    const wings = [1, -1].map((sd) => { const w = new T.Group(); w.position.set(0, 0.36, 0); g.add(w); ori.tris(w, [[[-0.36, 0, 0], [0.32, 0, 0], [-0.12, 0.02, sd * 0.75]], [[-0.12, 0.02, sd * 0.75], [0.32, 0, 0], [0.05, 0.06, sd * 1.35]]], m); w.userData.side = sd; return w; });
    parent.add(g);
    return { group: g, wings };
  };
  ori.flap = function (crane, phase, amp = 0.75) { crane.wings.forEach((w) => { w.rotation.x = -w.userData.side * (0.15 + amp * Math.sin(phase * Math.PI * 2)); }); };

  /** 风琴折的山：沿 x 一排折面，峰谷交替、前后错开，一面亮一面暗。 */
  ori.ridge = function (parent, { x0 = -12, x1 = 12, n = 16, h = 3, seed = 1, color = ori.palette.teal, z = 0 } = {}) {
    const rng = wk.rng(seed), tris = [], pts = [];
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; pts.push([x, i % 2 ? h * (0.25 + rng() * 0.2) : h * (0.65 + rng() * 0.35), i % 2 ? 0.5 : -0.5]); }
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1]; tris.push([[a[0], -8, a[2]], [b[0], -8, b[2]], a], [[b[0], -8, b[2]], b, a]); }
    const m = ori.tris(parent, tris, ori.paper(color, { seed }));
    m.position.z = z;
    return m;
  };

  /** 背景：上浅下深的米色纸。 */
  ori.backdrop = function (ctx, s) {
    const g = ctx.createLinearGradient(0, 0, 0, s.H);
    g.addColorStop(0, ori.palette.bg); g.addColorStop(1, ori.palette.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 文字：细衬线感的黑体，墨色。 */
  ori.text = function (ctx, str, { x, y, size, weight = '700', alpha = 1, family = 'Noto Sans SC', tracking = 0.3, color = ori.palette.ink, align = 'center' } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.font = wk.font(family, size, weight); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.letterSpacing = `${tracking * size}px`;
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.restore();
  };
})();
