/* 剪影律动 · 风格积木 —— 挂在 wk.silhouette 下。依赖 wk.c2d、wk.rig（rig2d）。
 * 明亮的纯色或双色渐变背景前，纯黑的剪影跟着节拍律动：形体概括、轮廓流畅、没有内部细节；
 * 全片只有一处白色的「线」（鼓槌、飘带、耳机线）随动作甩动；每个段落换一个饱和的底色；
 * 拍点上有同心圆波纹、条形频谱、色块脉动呼应。动作有预备和缓冲，落在拍点上。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const S = (wk.silhouette = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」）：黑、白，加按段落换的底色主题 { top, bottom, tint }。 */
  S.palette = { black: '#0B0B0D', white: '#FFFFFF' };
  S.themes = {
    amber: { top: '#FFA51F', bottom: '#FF5F1F', tint: '#FFCB73' },
    rose: { top: '#FF63AB', bottom: '#F02C72', tint: '#FFA6CF' },
    aqua: { top: '#35E3CF', bottom: '#0FA6E6', tint: '#A6F4EC' },
    sun: { top: '#FFE23A', bottom: '#FFB000', tint: '#FFF3A6' },
    violet: { top: '#A57BFF', bottom: '#6A3DF0', tint: '#CDB8FF' },
  };
  const P = S.palette;
  const theme = (t) => (typeof t === 'string' ? S.themes[t] : t);
  const grad = (ctx, s, th) => { const g = ctx.createLinearGradient(0, 0, 0, s.H); g.addColorStop(0, th.top); g.addColorStop(1, th.bottom); return g; };

  /**
   * 拍点：全片时间 gt 落在第几拍。
   * @param {number} gt @param {number} bpm @param {number} [offset=0] 第 0 拍的时刻
   * @returns {{i:number, p:number, q:number, b:number, pulse:number}} p 拍内相位 0..1，q 进拍秒数，b 一拍秒数，pulse 拍点为 1、随后衰减
   */
  S.beat = function (gt, bpm, offset = 0) {
    const b = 60 / bpm, x = (gt - offset) / b + 1e-6, i = Math.floor(x), p = x - i;
    return { i, p, q: p * b, b, pulse: gt < offset ? 0 : Math.exp(-p * b * 6) };
  };

  /** 脉冲：离最近一次击打 dt 秒后的余量（击打瞬间为 1）。hits 是击打时刻表。 */
  S.pulse = function (t, hits, rate = 6) {
    let last = -Infinity;
    for (const h of hits) if (h <= t + 1e-6 && h > last) last = h;
    return last === -Infinity ? 0 : Math.exp(-(t - last) * rate);
  };

  /**
   * 挥击曲线：按击打时刻表给出此刻手抬起的高度 0..1（0 = 打在面上，1 = 预备的最高点）。
   * 每次击打前先抬起（预备），加速落下，打到后小幅回弹再稳住（缓冲）。
   * @param {number} t @param {number[]} hits 递增的击打时刻（秒） @param {{rest?:number, wind?:number}} [o] rest 回弹后停住的高度，wind 预备加落下最长用时（秒）
   */
  S.swing = function (t, hits, o = {}) {
    const rest = o.rest ?? 0.25;
    let prev = -Infinity, next = Infinity;
    for (const h of hits) { if (h <= t + 1e-6) prev = Math.max(prev, h); else next = Math.min(next, h); }
    const post = prev === -Infinity ? rest : rest * wk.ease.cubicOut(wk.clamp((t - prev) / 0.09));
    if (next === Infinity) return post;
    const W = Math.min(o.wind ?? 0.34, (next - Math.max(prev, next - 2)) * 0.62), x = 1 - (next - t) / W;
    if (x <= 0) return post;
    return x < 0.6 ? post + (1 - post) * wk.ease.sineInOut(x / 0.6) : 1 - wk.ease.quadIn((x - 0.6) / 0.4);
  };

  /**
   * 起跳曲线：p 是拍内相位（0 = 蹬地离地的瞬间）。返回腾空高度 y（0..1）和下蹲程度 crouch（0..1）：
   * 拍前下蹲预备 → 拍点蹬地腾空 → 落地屈膝缓冲 → 站稳。
   * @param {number} p @param {{air?:number, land?:number, pre?:number}} [o] 各阶段占一拍的比例
   */
  S.hop = function (p, o = {}) {
    const air = o.air ?? 0.5, land = o.land ?? 0.2, pre = o.pre ?? 0.22;
    if (p < air) { const x = p / air; return { y: 4 * x * (1 - x), crouch: Math.max(0, 1 - x / 0.16) }; }
    if (p < air + land) return { y: 0, crouch: 0.6 * Math.sin(((p - air) / land) * Math.PI) };
    if (p < 1 - pre) return { y: 0, crouch: 0 };
    return { y: 0, crouch: wk.ease.sineInOut((p - (1 - pre)) / pre) };
  };

  /** 底色：整幅双色渐变（每帧第一句）。 */
  S.bg = function (ctx, s, th) { ctx.fillStyle = grad(ctx, s, theme(th)); ctx.fillRect(0, 0, s.W, s.H); };

  // 从 (x, y) 扩到盖满画面的圆：半径匀速增加（剪影多在圆心附近，开头慢一点帧差才匀）
  const reach = (s, x, y, k) => Math.max(Math.hypot(x, y), Math.hypot(s.W - x, y), Math.hypot(x, s.H - y), Math.hypot(s.W - x, s.H - y)) * wk.clamp(k) + 1;

  /**
   * 波纹换色（盖）：下一段的底色从 (x, y) 像波纹一样扩开，盖住这一段的整幅画面（k 0→1）。画在这一镜所有东西之后。
   * @param {{theme:string|object, x:number, y:number, k:number}} o
   */
  S.swap = function (ctx, s, o) {
    if (o.k <= 0) return;
    ctx.save();
    ctx.fillStyle = grad(ctx, s, theme(o.theme));
    ctx.beginPath();
    ctx.arc(o.x, o.y, reach(s, o.x, o.y, o.k), 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  /**
   * 波纹换色（揭）：draw 里画的东西只露在从 (x, y) 扩开的圆里（k 0→1 露满）。新一段的剪影和图形由它揭出来。
   * @param {{x:number, y:number, k:number}} o @param {(ctx:CanvasRenderingContext2D)=>void} draw
   */
  S.reveal = function (ctx, s, o, draw) {
    if (o.k <= 0) return;
    ctx.save();
    if (o.k < 1) { ctx.beginPath(); ctx.arc(o.x, o.y, reach(s, o.x, o.y, o.k), 0, TAU); ctx.clip(); }
    draw(ctx);
    ctx.restore();
  };

  /** 色块脉动：一个圆形色块，随 pulse 略微胀大。 */
  S.disc = function (ctx, x, y, r, color, pulse = 0, amt = 0.06) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r * (1 + amt * pulse), 0, TAU);
    ctx.fill();
  };

  /**
   * 同心圆波纹：每次击打从 (x, y) 扩出一圈，越扩越细、最后消失。
   * @param {{x:number, y:number, t:number, hits:number[], speed:number, life?:number, width?:number, color?:string, squash?:number, r0?:number, rings?:number, gap?:number}} o
   *   t 当前时刻；speed 每秒扩多少像素；life 一圈活多久（秒）；squash 压扁比例（俯视的鼓面用 < 1）；rings 每次击打出几圈，gap 圈与圈的间隔（秒）
   */
  S.ripples = function (ctx, o) {
    const life = o.life ?? 1, n = o.rings ?? 1, gap = o.gap ?? 0.12;
    ctx.save();
    ctx.strokeStyle = o.color || P.white;
    for (const h of o.hits) {
      for (let j = 0; j < n; j++) {
        const age = o.t - h - j * gap;
        if (age <= 0 || age >= life) continue;
        const k = age / life, r = (o.r0 ?? 0) + o.speed * life * wk.ease.quadOut(k);
        const lw = (o.width ?? 8) * (1 - k) * (1 - j * 0.25);
        if (lw < 0.8) continue;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(o.x, o.y, r, r * (o.squash ?? 1), 0, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  /**
   * 条形频谱：一排竖条，每拍各自跳到一个高度再回落（高度由种子和拍序决定，可复现）。
   * @param {{x:number, y:number, w:number, h:number, n?:number, beat:{i:number,q:number}, color?:string, seed?:number, gap?:number}} o
   *   (x, y) 是基线左端；h 是最高的条；beat 用 S.beat 的返回值
   */
  S.spectrum = function (ctx, o) {
    const n = o.n ?? 24, bw = o.w / n, gap = o.gap ?? 0.3;
    ctx.save();
    ctx.fillStyle = o.color || P.white;
    for (let j = 0; j < n; j++) {
      const lv = (i) => (i < 0 ? 0 : wk.rng(((o.seed ?? 7) * 7919 + i * 131 + j) >>> 0)());
      const arch = 0.55 + 0.45 * Math.sin((j / (n - 1)) * Math.PI), tail = lv(o.beat.i - 1) * Math.exp(-(o.beat.b ?? 0.6) * 3.4);
      // 进拍 0.14 秒内从上一拍的余量升到这一拍的高度，之后回落
      const hh = o.h * arch * (0.12 + 0.88 * wk.lerp(tail, lv(o.beat.i) * Math.exp(-o.beat.q * 3.4), wk.clamp(o.beat.q / 0.14)));
      ctx.fillRect(o.x + j * bw + (bw * gap) / 2, o.y - hh, bw * (1 - gap), hh);
    }
    ctx.restore();
  };

  // —— 剪影人形 ——
  // 角度约定同 rig2d：0 指向正下，正角朝 +x 转。姿态：{ lean, head, armL:[上臂, 前臂相对], armR, legL:[大腿, 小腿相对], legR, reachL:[x,y], reachR }
  /**
   * 解出一个人各关节的位置（不画）。给 ground 时双脚落在这条线上（再减去 lift），否则髋在 (x, y)。
   * @param {{x:number, y?:number, ground?:number, lift?:number, h:number, pose?:object, view?:'front'|'side', flip?:boolean}} o
   * @returns {Record<string, number[]>} hip、shc（肩中点）、shL/shR、elL/elR、handL/handR、kneeL/kneeR、footL/footR、head
   */
  S.solve = function (o) {
    const H = o.h, q = o.pose || {}, front = o.view !== 'side', dir = o.flip ? -1 : 1;
    const L = { torso: 0.3 * H, neck: 0.105 * H, ua: 0.16 * H, fa: 0.15 * H, th: 0.235 * H, sh: 0.235 * H };
    const sw = front ? 0.088 * H : 0, hw = front ? 0.047 * H : 0;
    const pt = (p, a, l) => [p[0] + Math.sin(a) * l * dir, p[1] + Math.cos(a) * l];
    const leg = (hx, a) => { const k = pt([hx, 0], a[0], L.th); return [k, pt(k, a[0] + a[1], L.sh)]; };
    const [kL, fL] = leg(-hw, q.legL || [-0.05, 0.03]), [kR, fR] = leg(hw, q.legR || [0.05, -0.03]);
    const hy = o.ground !== undefined ? o.ground - Math.max(fL[1], fR[1]) - (o.lift ?? 0) : o.y, hip = [o.x, hy];
    const off = (p) => [p[0] + hip[0], p[1] + hip[1]];
    const lean = q.lean ?? 0, shc = pt(hip, Math.PI - lean, L.torso), shL = [shc[0] - sw, shc[1]], shR = [shc[0] + sw, shc[1]];
    const arm = (sh, a, reach, bend) => {
      if (reach) return [wk.rig.ik2(sh[0], sh[1], reach[0], reach[1], L.ua, L.fa, bend), reach];
      const e = pt(sh, a[0], L.ua);
      return [e, pt(e, a[0] + a[1], L.fa)];
    };
    const [eL, hL] = arm(shL, q.armL || [-0.12, -0.08], q.reachL, q.bendL ?? 1), [eR, hR] = arm(shR, q.armR || [0.12, 0.08], q.reachR, q.bendR ?? 1);
    return { hip, hipL: off([-hw, 0]), hipR: off([hw, 0]), kneeL: off(kL), kneeR: off(kR), footL: off(fL), footR: off(fR), shc, shL, shR, elL: eL, elR: eR, handL: hL, handR: hR, head: pt(shc, Math.PI - lean - (q.head ?? 0), L.neck) };
  };

  /**
   * 剪影人形：纯色、没有内部细节。hair 取 'none' | 'bun' | 'pony' | 'cap' | 'long' | 'afro'；dress 为 true 时加一条裙摆。
   * 返回各关节位置（给鼓槌、飘带找手）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y?:number, ground?:number, lift?:number, h:number, pose?:object, view?:'front'|'side', flip?:boolean, hair?:string, dress?:boolean, color?:string}} o
   */
  S.person = function (ctx, o) {
    const j = S.solve(o), H = o.h, c = o.color || P.black, front = o.view !== 'side', dir = o.flip ? -1 : 1;
    const cap = (a, b, w0, w1) => wk.rig.capsule(ctx, { x0: a[0], y0: a[1], x1: b[0], y1: b[1] }, w0 * H, w1 * H, c);
    const dot = (p, r) => { ctx.beginPath(); ctx.arc(p[0], p[1], r * H, 0, TAU); ctx.fill(); };
    ctx.save();
    ctx.fillStyle = c;
    for (const sd of ['L', 'R']) {
      const hipP = j['hip' + sd], k = j['knee' + sd], f = j['foot' + sd];
      cap(hipP, k, 0.094, 0.07);
      cap(k, f, 0.07, 0.044);
      const fx = front ? (sd === 'L' ? -1 : 1) * 0.6 : dir;
      cap([f[0] - fx * 0.012 * H, f[1] + 0.012 * H], [f[0] + fx * 0.07 * H, f[1] + 0.016 * H], 0.046, 0.034);
    }
    // 躯干：肩线到髋线的梯形（描一圈圆角边，肩头是圆的），髋部补一个圆
    const sw = front ? 0.118 * H : 0.066 * H, hw = front ? 0.086 * H : 0.062 * H, rr = 0.032 * H;
    const ax = j.shc[0] - j.hip[0], ay = j.shc[1] - j.hip[1], al = Math.hypot(ax, ay) || 1, nx = -ay / al, ny = ax / al;
    const tx = j.shc[0] - (ax / al) * rr * 0.6, ty = j.shc[1] - (ay / al) * rr * 0.6;
    ctx.beginPath();
    ctx.moveTo(tx - nx * (sw - rr), ty - ny * (sw - rr)); ctx.lineTo(tx + nx * (sw - rr), ty + ny * (sw - rr)); ctx.lineTo(j.hip[0] + nx * (hw - rr), j.hip[1] + ny * (hw - rr)); ctx.lineTo(j.hip[0] - nx * (hw - rr), j.hip[1] - ny * (hw - rr));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = rr * 2; ctx.lineJoin = 'round'; ctx.stroke();
    dot(j.hip, hw / H);
    if (o.dress) {
      const w0 = [j.hip[0] + (ax / al) * 0.12 * H, j.hip[1] + (ay / al) * 0.12 * H], hem = 0.128 * H, hx = j.hip[0] - (ax / al) * 0.19 * H, hy = j.hip[1] - (ay / al) * 0.19 * H;
      ctx.beginPath(); ctx.moveTo(w0[0] - nx * hw, w0[1] - ny * hw); ctx.lineTo(w0[0] + nx * hw, w0[1] + ny * hw); ctx.lineTo(hx + nx * hem, hy + ny * hem); ctx.lineTo(hx - nx * hem, hy - ny * hem); ctx.closePath(); ctx.fill();
    }
    cap(j.shc, j.head, 0.06, 0.05);
    dot(j.head, 0.064);
    const hd = j.head, hair = o.hair || 'none';
    if (hair === 'bun') dot([hd[0] - dir * 0.012 * H, hd[1] - 0.074 * H], 0.034);
    else if (hair === 'afro') dot([hd[0], hd[1] - 0.016 * H], 0.098);
    else if (hair === 'pony') cap([hd[0] - dir * 0.03 * H, hd[1] - 0.03 * H], [hd[0] - dir * (front ? 0.1 : 0.13) * H, hd[1] + (0.05 + (o.sway ?? 0)) * H], 0.06, 0.022);
    else if (hair === 'cap') cap([hd[0], hd[1] - 0.028 * H], [hd[0] + dir * 0.115 * H, hd[1] - 0.018 * H], 0.03, 0.02);
    else if (hair === 'long') cap([hd[0], hd[1] - 0.01 * H], [hd[0] - dir * 0.012 * H, hd[1] + (0.1 + (o.sway ?? 0)) * H], 0.15, 0.12);
    for (const sd of ['L', 'R']) {
      const sh = j['sh' + sd], e = j['el' + sd], h = j['hand' + sd];
      cap(sh, e, 0.068, 0.052);
      cap(e, h, 0.052, 0.038);
      dot(h, 0.027);
    }
    ctx.restore();
    return j;
  };

  // —— 白线 ——
  /**
   * 线：一条光滑的白线（全片唯一的亮色点缀）。pts 是点列；taper 为 true 时线尾渐细。
   * @param {number[][]} pts @param {{width:number, color?:string, taper?:boolean}} o
   */
  S.line = function (ctx, pts, o) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = o.color || P.white;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (!o.taper) {
      ctx.lineWidth = o.width;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      ctx.stroke();
    } else {
      const mid = (i) => [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = i ? mid(i - 1) : pts[0], b = i < pts.length - 2 ? mid(i) : pts[pts.length - 1];
        ctx.lineWidth = Math.max(1, o.width * (1 - 0.7 * (i / (pts.length - 1))));
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(pts[i][0], pts[i][1], b[0], b[1]); ctx.stroke();
      }
    }
    ctx.restore();
  };

  /** 鼓槌 / 短棍：从手 (x, y) 沿 angle（弧度，0 朝右、正角向下）伸出 len 的一根白线。返回槌尖位置。 */
  S.stick = function (ctx, x, y, angle, len, width, color) {
    const tip = [x + Math.cos(angle) * len, y + Math.sin(angle) * len];
    S.line(ctx, [[x - Math.cos(angle) * len * 0.12, y - Math.sin(angle) * len * 0.12], tip], { width, color });
    return tip;
  };

  /**
   * 拖尾点列：把「锚点随时间的位置」at(t) 往回取 n 个时刻，逐点向 (dx, dy) 方向铺开、越远越下垂——
   * 锚点一动，波就顺着线传出去（飘带、耳机线、风筝线的甩动）。交给 S.line 画。
   * @param {(t:number)=>number[]} at @param {number} t @param {{n?:number, dt?:number, dx?:number, dy?:number, sag?:number, wave?:number, freq?:number, smooth?:number}} [o]
   * @returns {number[][]}
   */
  S.trail = function (at, t, o = {}) {
    const n = o.n ?? 26, dt = o.dt ?? 0.025, out = [];
    for (let i = 0; i <= n; i++) {
      const p = at(t - i * dt), k = i / n;
      out.push([p[0] + i * (o.dx ?? 0), p[1] + i * (o.dy ?? 0) + (o.sag ?? 0) * k * k + (o.wave ?? 0) * k * Math.sin(TAU * (k * 1.4 - t * (o.freq ?? 1.5)))]);
    }
    // 抹两遍：锚点的急动传到线上变成圆顺的弯，线头仍然跟手
    for (let pass = 0; pass < (o.smooth ?? 2); pass++) for (let i = n - 1; i >= 1; i--) { out[i] = [(out[i - 1][0] + 2 * out[i][0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * out[i][1] + out[i + 1][1]) / 4]; }
    return out;
  };

  /** 地台：画面底部一条纯黑的台面，剪影站在上面。y 是台面的高度。 */
  S.floor = function (ctx, s, y, color) { ctx.fillStyle = color || P.black; ctx.fillRect(-s.W, y, s.W * 3, s.H * 2); };

  /** 小标题：白色特粗字（只在定格或片尾出现，不做动画）。 */
  S.title = function (ctx, text, x, y, size, color) {
    ctx.save();
    ctx.font = wk.font('Noto Sans SC', Math.round(size), '900');
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color || P.white;
    ctx.fillText(text, x, y);
    ctx.restore();
  };
})();
