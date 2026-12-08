// 《竹林》四个场景：雾中竹林大远景、分屏特写、空中出招（慢动作）、落地收势与断竹。
// 场景都按全片时间 gt 画；叠化时前一镜把下一场景以渐增的不透明度叠进来，跨镜连续。
(function () {
  const X = wk.wuxia, P = X.palette, R = wk.rig, seg = wk.seg, lerp = wk.lerp;
  const PO = X.poses;

  // 全片时刻（与 film.json 的 cues 一致）：用字面量取，改 cues 时镜头自动跟着走
  function cues(s) {
    return { push: s.start + s.cueIn('出鞘'), strike: s.start + s.cueIn('出招'), land: s.start + s.cueIn('落地'), crack: s.start + s.cueIn('竹断'), sheath: s.start + s.cueIn('收剑') };
  }

  function groundShadow(c, x, y, w, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, w);
    g.addColorStop(0, wk.c2d.rgba(P.ink, a)); g.addColorStop(1, wk.c2d.rgba(P.ink, 0));
    c.save(); c.translate(x, y); c.scale(1, 0.16); c.translate(-x, -y);
    c.fillStyle = g; c.fillRect(x - w, y - w, w * 2, w * 2);
    c.restore();
  }

  // —— s01 雾中竹林大远景：两位侠客远远对立，片名浮现 ——
  function wide(c, s, gt) {
    const W = s.W, H = s.H, u = s.u, portrait = s.orientation === 'portrait';
    const k = seg(gt, 0, 4.5, 'sineInOut');
    const cam = { x: lerp(-0.012, 0.012, k) * W, y: 0, z: 1 + 0.05 * k };
    X.grove(c, s, { key: 'wide', hz: 0.64, scale: 1, cam, t: gt, sun: [0.7, 0.3], clear: [0.3, 0.7], shafts: 0.5, seed: 3 });
    c.save();
    X.camApply(c, s, cam, 1);
    const gy = 0.71 * H, h = (portrait ? 0.07 : 0.1) * H, hip = gy - 0.47 * h;
    const xa = portrait ? 0.4 * W : 0.43 * W, xb = portrait ? 0.62 * W : 0.57 * W;
    groundShadow(c, xa, gy, 0.07 * H, 0.45);
    groundShadow(c, xb, gy, 0.07 * H, 0.45);
    X.hero(c, { x: xa, y: hip, h, face: 1, pose: PO.guard, draw: 0, grip: 1, t: gt, sash: true, wind: 0.35 });
    X.hero(c, { x: xb, y: hip, h: h * 1.04, face: -1, pose: PO.guard, draw: 0, grip: 1, t: gt + 1.3, cape: true, flow: [0.25, 0] });
    c.restore();
    X.leaves(c, { t: gt, n: 9, box: [-0.05 * W, 0.0, 1.05 * W, 1.0 * H], len: 13 * u, fall: 38 * u, sway: 50 * u, drift: 22 * u, col: '#3E4C47', seed: 11 });
    X.fore(c, s, { cam, scale: 1, xs: [0.015, 0.975], key: 'wide' });
    // 题字落在竹竿和人物之间的亮雾里；字底与斗笠留一段距离。
    X.title(c, s, '竹林', { x: (portrait ? 0.5 : 0.395) * W, y: (portrait ? 0.14 : 0.24) * H, size: 150 * u, k: seg(gt, 0.8, 2.2, 'sineInOut'), out: seg(gt, 3.0, 3.8, 'sineInOut'), seal: '一剑' });
  }

  // —— s02 分屏特写：斗笠下的眼睛 / 剑柄上的手 ——
  function closeups(c, s, gt) {
    const q = cues(s), t = gt - 4.5;
    c.fillStyle = '#000'; c.fillRect(0, 0, s.W, s.H);
    X.split(c, s,
      (g, r) => X.eyes(g, r, { t: gt, squint: 0.15 + 0.6 * seg(t, 1.5, 2.1, 'sineInOut'), look: 0.8 * seg(t, 0.5, 1.1, 'sineInOut') }),
      (g, r) => X.hilt(g, r, { t: gt, grip: seg(t, 0.9, 1.6, 'sineInOut'), push: seg(gt, q.push, q.push + 0.22, 'cubicOut'), glint: seg(gt, q.push + 0.1, q.push + 0.6) }),
    );
    // 一片竹叶从左格前景飘过（失焦）
    const lk = seg(t, 0.2, 2.2);
    if (lk > 0 && lk < 1) {
      c.save();
      c.filter = `blur(${(6 * s.u).toFixed(1)}px)`;
      X.leaf(c, { x: lerp(0.05, 0.42, lk) * s.W, y: lerp(0.25, 0.8, lk) * s.H, ang: 0.6 + lk * 1.4, len: 150 * s.u, flip: Math.cos(lk * 5), col: '#1B2322' });
      c.restore();
    }
  }

  // —— s03 空中出招（慢动作）——
  // 飞起时渐入慢镜，让背景视差与银弧分别展开；叶悬时保持四分之一速，落地前恢复原速。
  const SPEED = [[0.45, 1], [0.68, 0.42], [0.9, 0.25], [2.95, 0.25], [3.25, 1]];
  const RAISE = { spine: -0.1, head: 0.05, thighR: 1.2, shinR: -1.6, thighL: 0.6, shinL: -1.6, armR: 3.3, foreR: 0.3, armL: -1.2, foreL: 0.6 };
  const FALL = { spine: -0.15, head: 0.1, thighR: 0.6, shinR: -0.9, thighL: -0.2, shinL: -0.6, armR: -0.6, foreR: 0.1, armL: 1.6, foreL: 0.2 };
  const POSE_KEYS = [[0.45, PO.crouch], [0.58, PO.rise], [0.68, PO.tuck], [0.93, PO.tuck], [1.0, RAISE], [1.12, PO.slash], [1.5, FALL]];
  function strikeState(s, tau) {
    const W = s.W, H = s.H;
    const zk = seg(tau, 0.45, 0.72, 'sineInOut');
    const h = H * lerp(1.0, 0.56, zk);
    const up = seg(tau, 0.45, 0.72, 'cubicOut'), drift = seg(tau, 0.6, 1.12), down = seg(tau, 1.14, 1.75, 'quadIn');
    const x = lerp(lerp(0.34, 0.42, up), 0.53, drift) * W + down * 0.12 * W;
    const y = (lerp(0.87, 0.6, up) + down * 0.95) * H;
    const rot = TAU_ * seg(tau, 0.62, 0.98, 'sineInOut') + 0.25 * seg(tau, 0.98, 1.12, 'sineInOut');
    const cam = { x: 0.05 * W * drift, y: -0.32 * H * seg(tau, 0.45, 1.0, 'sineInOut') + 0.18 * H * down, z: 1 };
    return { x, y, h, rot, cam, pose: X.poseAt(tau, POSE_KEYS), draw: seg(tau, 0.46, 0.56, 'cubicOut'), grip: 1 - seg(tau, 0.45, 0.5), blade: 0.15 };
  }
  const TAU_ = Math.PI * 2;
  const heroAt = (s, tau) => { const st = strikeState(s, tau); return { st, sw: X.bones({ ...st, face: 1 }).S }; };

  // 被切开的叶子：切点取自剑尖轨迹（只依赖画幅，算一次）
  const cutMemo = {};
  function cutLeaves(s) {
    const key = `${s.W}x${s.H}`;
    if (cutMemo[key]) return cutMemo[key];
    const r = wk.rng(523), out = [], [y0, y1] = X.band(s), cand = [];
    // 只在剑尖扫过画面可见带的那几段放叶子
    for (let i = 0; i < 80; i++) {
      const tc = 0.64 + (i / 79) * 0.5, a = heroAt(s, tc), [tx, ty] = a.sw.tip;
      if (ty > y0 + 0.08 * s.H && ty < y1 - 0.08 * s.H && tx > 0.06 * s.W && tx < 0.94 * s.W) cand.push(tc);
    }
    const n = Math.min(12, cand.length);
    for (let i = 0; i < n; i++) {
      const tc = cand[Math.floor(((i + 0.5) / n) * cand.length)];
      const a = heroAt(s, tc), b = heroAt(s, tc + 0.004);
      const tip = a.sw.tip, k = r.range(0.6, 0.95);
      const px = a.sw.guard[0] + (tip[0] - a.sw.guard[0]) * k, py = a.sw.guard[1] + (tip[1] - a.sw.guard[1]) * k;
      const tan = Math.atan2(b.sw.tip[1] - tip[1], b.sw.tip[0] - tip[0]);
      out.push({ tc, wx: px + a.st.cam.x, wy: py + a.st.cam.y, tan, ang: r.range(0, Math.PI * 2), len: r.range(55, 80) * s.u, vx: r.range(-0.03, 0.03) * s.W, vy: r.range(0.04, 0.09) * s.H, spin: r.range(-1.5, 1.5) });
    }
    return (cutMemo[key] = out);
  }

  function strike(c, s, gt) {
    const W = s.W, H = s.H, u = s.u, t = gt - cues(s).strike + 0.45;
    const tau = X.warp(Math.max(0, t), SPEED);
    const st = strikeState(s, tau);
    X.grove(c, s, { key: 'strike', hz: 1.35, scale: 2.6, cam: st.cam, t: gt, mx: 0.12, my: 0.45, blur: 4, shafts: 0.7, mountains: false, clear: [0.45, 0.55], seed: 7 });
    // 速度线：腾起时向下掠过，下落时向上掠过
    X.speedLines(c, s, { k: seg(tau, 0.45, 0.52) * (1 - seg(tau, 0.7, 0.82)), ang: Math.PI / 2, t: gt, n: 46, seed: 31, cx: st.x, cy: st.y, hole: 0.12 * W });
    X.speedLines(c, s, { k: seg(tau, 1.2, 1.32) * 0.8, ang: -Math.PI / 2, t: gt, n: 36, seed: 37, cx: st.x, cy: st.y });
    // 背景飘叶（慢动作里几乎悬停）
    const fl = wk.rng(91);
    for (let i = 0; i < 18; i++) {
      const wx = fl.range(-0.1, 1.1) * W, wy = fl.range(-0.6, 1.0) * H, ph = fl() * 9, len = fl.range(30, 55) * u;
      const y = wy + tau * 0.12 * H + Math.sin(tau * 2 + ph) * 0.01 * H - st.cam.y * 0.9, x = wx + Math.sin(tau * 1.3 + ph) * 0.02 * W - st.cam.x * 0.9;
      X.leaf(c, { x, y, ang: ph + tau * 1.2, len, flip: Math.cos(tau * 3 + ph), col: '#3B4945' });
    }
    // 剑光：按 t 往回取 τ，算出过去若干时刻的剑位置
    const win = 0.17, N = 42, tEnd = 1.14, fade = 1 - seg(tau, 1.14, 1.32);
    const samples = [];
    for (let i = 0; i <= N; i++) {
      const tk = Math.min(tau, tEnd) - (i / N) * win;
      if (tk < 0.47) break;
      const a = heroAt(s, tk), dx = a.st.cam.x - st.cam.x, dy = a.st.cam.y - st.cam.y;
      samples.push({ guard: [a.sw.guard[0] + dx, a.sw.guard[1] + dy], tip: [a.sw.tip[0] + dx, a.sw.tip[1] + dy] });
    }
    if (fade > 0 && samples.length > 1) X.trail(c, samples, { width: 5 * u, alpha: fade });
    // 侠客：衣摆与飘带被带向运动的反方向
    const a = heroAt(s, tau - 0.01), b = heroAt(s, tau + 0.01);
    const vx = (b.st.x + b.st.cam.x) - (a.st.x + a.st.cam.x), vy = (b.st.y + b.st.cam.y) - (a.st.y + a.st.cam.y), vm = Math.hypot(vx, vy) || 1;
    const fk = wk.clamp(vm / (0.02 * H));
    X.hero(c, { ...st, face: 1, t: gt * 0.35 + tau, sash: true, flow: [(-vx / vm) * fk, (-vy / vm) * fk], wind: 0.2, glint: seg(tau, 0.56, 0.66) });
    // 被剑气切开的竹叶：切开前随气流微动，切开后两半缓缓分离、旋转（慢动作里像悬在空中）
    for (const L of cutLeaves(s)) {
      const dtau = tau - L.tc;
      const wx = L.wx + L.vx * dtau, wy = L.wy + L.vy * dtau;
      const x = wx - st.cam.x, y = wy - st.cam.y;
      if (dtau < 0) { X.leaf(c, { x, y, ang: L.ang + dtau * L.spin, len: L.len, flip: Math.cos(L.ang + dtau * 4), col: '#435249' }); continue; }
      const sep = (0.02 + dtau * 0.16) * H * Math.min(1, dtau * 20), nx = -Math.sin(L.tan), ny = Math.cos(L.tan);
      for (const side of [-1, 1]) {
        X.leaf(c, { x: x + nx * sep * side * 0.5, y: y + ny * sep * side * 0.5 + dtau * dtau * 0.5 * H, ang: L.ang + side * dtau * 1.6, len: L.len, half: side, cut: L.tan - L.ang, col: '#435249' });
      }
      if (dtau < 0.035) {
        c.save(); c.globalCompositeOperation = 'lighter';
        c.strokeStyle = wk.c2d.rgba(P.glint, 0.9 * (1 - dtau / 0.035)); c.lineWidth = 1.6 * u;
        c.beginPath(); c.moveTo(x - Math.cos(L.tan) * L.len * 0.7, y - Math.sin(L.tan) * L.len * 0.7); c.lineTo(x + Math.cos(L.tan) * L.len * 0.7, y + Math.sin(L.tan) * L.len * 0.7); c.stroke();
        c.restore();
      }
    }
    // 前景对手（失焦剪影）：画在小离屏上再放大，等于一层便宜的景深模糊
    const q = 0.2, l = wk.c2d.offscreen(W * q, H * q);
    l.ctx.scale(q, q);
    X.hero(l.ctx, { x: 0.91 * W - st.cam.x * 1.25, y: 1.22 * H - st.cam.y * 1.25, h: 1.5 * H, face: -1, pose: PO.guard, draw: 0, grip: 1, t: gt, cape: true, flow: [0.3, 0], rim: '#56625F' });
    c.save();
    c.imageSmoothingEnabled = true;
    c.filter = `blur(${(7 * u).toFixed(1)}px)`;
    c.drawImage(l.canvas, 0, 0, W, H);
    c.restore();
  }

  // —— s04 落地收势、竹叶飘落、远处竹子断开 ——
  function land(c, s, gt) {
    const W = s.W, H = s.H, u = s.u, q = cues(s), portrait = s.orientation === 'portrait';
    const cam = { x: 0, y: 0, z: 1 + 0.03 * seg(gt, 12, 16, 'sineInOut') };
    X.grove(c, s, { key: 'full', hz: 0.7, scale: 2, cam, t: gt, sun: [0.52, 0.22], clear: [0.24, 0.76], shafts: 0.55, seed: 9 });
    c.save();
    X.camApply(c, s, cam, 0.85);
    [[0.44, 0.38, 0], [0.505, 0.44, 0.18], [0.565, 0.33, 0.34]].forEach(([fx, cy, d], i) => {
      X.cutStalk(c, { x: fx * W, y0: 0.73 * H, y1: -0.1 * H, w: (20 + i * 3) * u, cut: cy * H, k: seg(gt, q.crack + d, q.crack + d + 1.9), dir: i === 1 ? -1 : 1, slope: 0.45, seed: 60 + i, u });
    });
    c.restore();
    c.save();
    X.camApply(c, s, cam, 1);
    const gy = (portrait ? 0.87 : 0.815) * H, h = (portrait ? 0.32 : 0.5) * H;
    const xa = (portrait ? 0.62 : 0.67) * W, xb = (portrait ? 0.36 : 0.3) * W;
    // A：从左上方落下，单膝深屈收势，停住，再缓缓站起、收剑
    const fallK = seg(gt, q.land - 0.9, q.land, 'quadIn');
    const yLand = gy - 0.3 * h, yStand = gy - 0.47 * h;
    let ya = lerp(-0.2 * H, yLand, fallK), xA = lerp(0.48 * W, xa, seg(gt, q.land - 0.9, q.land, 'sineOut'));
    const rise = seg(gt, q.land + 1.3, q.land + 2.3, 'sineInOut');
    if (gt >= q.land) ya = lerp(yLand, yStand, rise) + Math.sin(seg(gt, q.land, q.land + 0.35) * Math.PI) * 0.025 * h;
    const sheath = seg(gt, q.sheath, q.sheath + 0.5, 'sineInOut');
    let pose = gt < q.land ? R.mix(FALL, PO.land, seg(gt, q.land - 0.3, q.land)) : R.mix(PO.land, PO.stand, rise);
    pose = R.mix(pose, PO.guard, seg(gt, q.sheath - 0.4, q.sheath, 'sineInOut'));
    const settle = seg(gt, q.land, q.land + 0.8);
    groundShadow(c, xb, gy, 0.16 * H, 0.5);
    groundShadow(c, xA, gy, 0.16 * H * wk.clamp(fallK * 1.2), 0.5);
    // 落地扬起的尘
    const dk = seg(gt, q.land, q.land + 1.2);
    if (dk > 0 && dk < 1) {
      for (let i = 0; i < 7; i++) {
        const side = i % 2 ? 1 : -1, rr = (0.03 + 0.09 * dk) * H * (0.7 + 0.1 * i);
        const g = c.createRadialGradient(xA + side * dk * 0.08 * W * (0.5 + i * 0.1), gy - rr * 0.3, 0, xA + side * dk * 0.08 * W * (0.5 + i * 0.1), gy - rr * 0.3, rr);
        g.addColorStop(0, wk.c2d.rgba(P.mist, 0.28 * (1 - dk))); g.addColorStop(1, wk.c2d.rgba(P.mist, 0));
        c.fillStyle = g; c.fillRect(xA - 0.3 * W, gy - rr * 1.5, 0.6 * W, rr * 1.6);
      }
    }
    X.hero(c, { x: xb, y: gy - 0.44 * h, h: h * 1.04, face: -1, pose: R.mix(PO.stand, { ...PO.land, armR: 0.9, foreR: 0.1, thighR: 0.6, shinR: -0.7 }, 0.45), draw: 1, blade: 0.1, t: gt + 1.3, cape: true, flow: [0.2, 0] });
    X.hero(c, { x: xA, y: ya, h, face: 1, pose, draw: 1 - sheath, grip: seg(gt, q.sheath - 0.4, q.sheath, 'sineInOut'), blade: lerp(0.2, 0.1, rise), t: gt, sash: true, flow: gt < q.land ? [-0.25, -0.85] : [-0.4 * (1 - settle), -0.5 * (1 - settle)], wind: 0.3 });
    c.restore();
    // 一片竹叶从两人之间飘落（对焦）
    const lk = seg(gt, q.land + 0.5, q.land + 3.1);
    if (lk > 0) {
      const lx = 0.49 * W + Math.sin(lk * 7) * 0.035 * W, ly = lerp(0.12 * H, gy, lk);
      X.leaf(c, { x: lx, y: ly, ang: 0.4 * Math.sin(lk * 7 + 1) + (lk >= 1 ? 0.1 : 0), len: 34 * u, flip: lk >= 1 ? 0.35 : Math.cos(lk * 9), col: '#3D4B45' });
    }
    X.leaves(c, { t: gt, n: 6, box: [-0.05 * W, 0, 1.05 * W, 0.95 * H], len: 18 * u, fall: 50 * u, sway: 60 * u, drift: 18 * u, col: '#3B4945', seed: 17 });
    X.fore(c, s, { cam, scale: 1.6, xs: [0.005, 0.99], key: 'full' });
  }

  wk.film = { wide, closeups, strike, land, cues };
})();
