/* 象形图标动画 · 风格积木 —— 挂在 wk.picto 下。依赖 wk.c2d、wk.rig（rig2d 的两段反向运动学）。
 * 标识牌上的象形小人活了过来：一套统一模数的图形——圆头、圆角躯干、等宽的胶囊四肢，没有五官；
 * 道具（箭头、楼梯、门、自行车……）全是同一线宽的笔画；单色牌面配白色图形，全片只有一处警示色。
 * 模数 m = 小人身高 ÷ 16；所有笔画宽 LINE 个模数，图形相叠时互相让开 GAP 个模数。
 * 长度参数除注明「模数」的以外，都是已乘 s.u 的像素。
 */
(function () {
  'use strict';
  const P = (wk.picto = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  P.palette = { wall: '#E4E1D9', seam: '#CFCBC1', ink: '#1B1E24', white: '#FFFFFF', blue: '#1F62D0', green: '#12915C', yellow: '#F5BC1C', alert: '#F0462C' };
  const C = P.palette;
  /** 牌面：底色 bg 配图形色 fg。蓝、绿、黑底配白图形，黄底和墙面配墨色图形。 */
  P.grounds = {
    blue: { bg: C.blue, fg: C.white },
    green: { bg: C.green, fg: C.white },
    black: { bg: C.ink, fg: C.white },
    yellow: { bg: C.yellow, fg: C.ink },
    wall: { bg: C.wall, fg: C.ink },
  };
  const G = (g) => (typeof g === 'string' ? P.grounds[g] : g);
  /** 统一线宽、让空（模数） */
  P.LINE = 1.3;
  P.GAP = 0.42;
  /** 小人站直时髋离地的高度（模数）：腿长 7.05 加脚端半径 0.65 */
  P.HIP = 7.7;
  const R = P.LINE / 2, UA = 2.6, FA = 2.6, TH = 3.55, SH = 3.5, SHO = 4.15, HEAD = 2.8, HEAD_R = 1.35;

  // —— 笔画 ——
  const L = (...p) => ({ p });
  const ring = (cx, cy, r, n = 28) => ({ p: Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * r]), close: true });
  const turn = (st, cx, cy, q) => { const c = Math.cos((q * Math.PI) / 2), s = Math.sin((q * Math.PI) / 2); return { ...st, p: st.p.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]) }; };

  /**
   * 画一组笔画。笔画是 { p: [[x, y], …], close?, fill? }，坐标单位是模数，原点在图形的落地点（底边中点），y 向上为负。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{p:number[][], close?:boolean, fill?:boolean}[]} list
   * @param {{x:number, y:number, m:number, color:string, grow?:number, width?:number}} o (x, y) 原点的像素位置；m 一个模数的像素；grow 每边加粗的模数（画让空时用）
   */
  P.strokes = function (ctx, list, o) {
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = o.color;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = ((o.width ?? P.LINE) + 2 * (o.grow ?? 0)) * o.m;
    for (const st of list) {
      ctx.beginPath();
      st.p.forEach(([x, y], i) => (i ? ctx.lineTo(o.x + x * o.m, o.y + y * o.m) : ctx.moveTo(o.x + x * o.m, o.y + y * o.m)));
      if (st.p.length === 1) ctx.lineTo(o.x + st.p[0][0] * o.m + 0.01, o.y + st.p[0][1] * o.m);
      if (st.close) ctx.closePath();
      if (st.fill) ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  /** 把一组笔画整体平移（模数）。形变前把两组笔画放到同一个坐标系里。 */
  P.shift = (list, dx, dy) => list.map((st) => ({ ...st, p: st.p.map(([x, y]) => [x + dx, y + dy]) }));

  // 按弧长把一条笔画重采样成 n 个点
  function resample(st, n) {
    const p = st.close ? [...st.p, st.p[0]] : st.p, acc = [0];
    for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const total = acc[acc.length - 1], out = [];
    for (let k = 0, i = 1; k < n; k++) {
      const d = (k / (n - 1)) * total;
      while (i < p.length - 1 && acc[i] < d) i++;
      const f = total > 0 && p.length > 1 ? (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1) : 0, a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i)];
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return out;
  }

  /**
   * 图形形变：一组笔画先收成一根横杠，再从横杠展开成另一组（k 0→1）。中途不会缠成一团：
   * 前半段每条笔画按弧长拉直、落到横杠上属于它的那一截；后半段反过来展开。横杠在两组图形中心的连线上，长度取两者宽度的平均。
   * 笔画数不同时，多出来的笔画从少的那一组里按顺序分出来。
   * @param {object[]} A @param {object[]} B @param {number} k @param {number} [n=30] 每条笔画的采样点数
   */
  P.morph = function (A, B, k, n = 30) {
    if (k <= 0) return A;
    if (k >= 1) return B;
    const box = (list) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const st of list) for (const [x, y] of st.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0 }; };
    const ba = box(A), bb = box(B), e = wk.ease.sineInOut(k < 0.5 ? k * 2 : 2 - k * 2);
    const cx = wk.lerp(ba.cx, bb.cx, k), cy = wk.lerp(ba.cy, bb.cy, k), w = (ba.w + bb.w) / 2;
    const N = Math.max(A.length, B.length), out = [];
    for (let i = 0; i < N; i++) {
      const src = resample((k < 0.5 ? A : B)[Math.floor((i * (k < 0.5 ? A : B).length) / N)], n);
      const x0 = cx - w / 2 + (w * i) / N, x1 = cx - w / 2 + (w * (i + 1)) / N;
      out.push({ p: src.map((q, j) => [wk.lerp(q[0], wk.lerp(x0, x1, j / (n - 1)), e), wk.lerp(q[1], cy, e)]) });
    }
    return out;
  };

  /**
   * 道具图形（返回笔画，单位模数，原点在落地点）。都只用统一线宽的笔画和实心面，没有细节。
   */
  P.glyphs = {
    /** 箭头：q 是转几个 90°（0 朝右、1 朝下、2 朝左、3 朝上）。宽 9、中心高 5。 */
    arrow(q = 0) { return [L([-4.5, -5], [4.5, -5]), L([1.3, -8.2], [4.5, -5], [1.3, -1.8])].map((st) => turn(st, 0, -5, q)); },
    /** 楼梯：向右上的 n 级，每级宽 run 高 rise；末尾接一段长 landing 的平台。第 k 级的踏面高度是 k × rise。 */
    stairs({ n = 5, run = 3.7, rise = 2.5, landing = 0 } = {}) {
      const out = [];
      for (let k = 0; k < n; k++) out.push(L([k * run, k ? -k * rise + R : -R], [k * run, -(k + 1) * rise + R], [(k + 1) * run, -(k + 1) * rise + R]));
      if (landing) out.push(L([n * run, -n * rise + R], [n * run + landing, -n * rise + R]));
      return out;
    },
    /** 门：门框加一扇门板；open 0→1 时门板收窄（推开）。宽 9、高 17.6（小人骑车能过）。 */
    door(open = 0) {
      const w = 6.6 * (1 - 0.82 * wk.clamp(open));
      return [L([-4.5, -R], [-4.5, -17], [4.5, -17], [4.5, -R]), { p: [[-3.3, -R - 0.2], [-3.3, -15.2], [-3.3 + w, -15.2], [-3.3 + w, -R - 0.2]], close: true, fill: true }];
    },
    /** 自行车：两个轮圈（各一根随 spin 转动的辐条）、车架、座、车把。车头朝右，全长约 16.6、高约 10。骑手的落点见 P.bike。 */
    bike(spin = 0) {
      const r = 2.9, y = -(r + R), c = Math.cos(spin) * r, s = Math.sin(spin) * r;
      return [
        ring(-4.7, y, r), L([-4.7 - c, y - s], [-4.7 + c, y + s]),
        L([-4.7, y], [-0.4, -3.2], [3.3, -7.4]), L([-0.4, -3.2], [-1.9, -7.7], [-3.0, -7.7]), L([-1.6, -6.9], [3.3, -7.4]),
        L([4.7, y], [3.3, -7.4], [3.0, -8.9], [4.2, -9.3]),
        ring(4.7, y, r), L([4.7 - c, y - s], [4.7 + c, y + s]),
      ];
    },
    /** 电梯：轿厢框、中缝，上方一上一下两个三角。 */
    lift() {
      return [{ p: [[-4.2, -R], [-4.2, -10.4], [4.2, -10.4], [4.2, -R]], close: true }, L([0, -R], [0, -10.4]), { p: [[-3.4, -12.8], [-1.9, -15], [-0.4, -12.8]], close: true, fill: true }, { p: [[0.4, -15], [1.9, -12.8], [3.4, -15]], close: true, fill: true }];
    },
    /** 杯子：杯身、把手、两缕热气。 */
    cup() { return [{ p: [[-3.9, -7.4], [-3.2, -R], [2.2, -R], [2.9, -7.4]], close: true, fill: true }, L([3.1, -6.2], [5.3, -6.2], [5.3, -3], [2.8, -3]), L([-2, -10], [-2, -12.6]), L([1, -10], [1, -12.6])]; },
    /** 警示：三角框里一竖一点。 */
    bang() { return [{ p: [[0, -12.6], [6.8, -R], [-6.8, -R]], close: true }, L([0, -8.6], [0, -5.4]), L([0, -3]),]; },
  };

  /** 自行车上骑手的落点（模数，相对车的落地点）：seat 髋、bar 手、bb 中轴、crank 曲柄长。 */
  P.bike = { seat: [-1.9, -8.3], bar: [3.6, -9.1], bb: [-0.4, -3.2], crank: 1.45 };

  // —— 标识牌 ——
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };
  /** 翻牌变换：牌面绕水平中线翻开（flip 0→1）。画牌面上的图形前调用，图形跟着牌一起翻。 */
  P.flip = function (ctx, o) {
    const f = wk.clamp(o.flip ?? 1), cy = o.y + o.h / 2;
    ctx.translate(0, cy); ctx.scale(1, Math.max(f, 1e-3)); ctx.translate(0, -cy);
  };
  /** 牌面的轮廓路径（给 ctx.clip 用）。 */
  P.platePath = function (ctx, o) {
    const f = wk.clamp(o.flip ?? 1), h = o.h * f;
    rr(ctx, o.x, o.y + (o.h - h) / 2, o.w, h, 2 * o.m);
  };
  /**
   * 标识牌：圆角牌面、内圈一道细框线、右下一条平涂的投影。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, m:number, ground:string|object, flip?:number, keyline?:boolean, part?:'shadow'|'face'}} o (x, y) 左上角；m 模数；flip 翻开程度
   * @returns {boolean} 牌是否已翻开（flip > 0）
   */
  P.plate = function (ctx, o) {
    const f = wk.clamp(o.flip ?? 1), g = G(o.ground), m = o.m;
    if (f <= 0) return false;
    ctx.save();
    P.flip(ctx, o);
    if (o.part !== 'face') { ctx.fillStyle = C.seam; rr(ctx, o.x + 0.45 * m, o.y + 0.45 * m, o.w, o.h, 2 * m); ctx.fill(); }
    if (o.part !== 'shadow') {
      ctx.fillStyle = g.bg; rr(ctx, o.x, o.y, o.w, o.h, 2 * m); ctx.fill();
      if (o.keyline !== false) { ctx.strokeStyle = g.fg; ctx.lineWidth = 0.4 * m; rr(ctx, o.x + 0.9 * m, o.y + 0.9 * m, o.w - 1.8 * m, o.h - 1.8 * m, 1.1 * m); ctx.stroke(); }
    }
    ctx.restore();
    return true;
  };

  /** 墙面：整幅平涂（每帧第一句，画在取景变换之外）。 */
  P.wall = function (ctx, s) { ctx.fillStyle = C.wall; ctx.fillRect(0, 0, s.W, s.H); };
  /** 墙缝：每隔 pitch 一道竖缝，floor 以下是一条踢脚带（画在取景变换里）。 */
  P.seams = function (ctx, o) {
    ctx.save();
    ctx.fillStyle = C.seam;
    for (let x = Math.ceil(o.x0 / o.pitch) * o.pitch; x <= o.x1; x += o.pitch) ctx.fillRect(x - 0.08 * o.m, o.y0, 0.16 * o.m, o.floor - o.y0);
    ctx.fillRect(o.x0, o.floor, o.x1 - o.x0, o.y1 - o.floor);
    ctx.restore();
  };

  /**
   * 一面标识墙：会动的图形（小人、车、变形中的道具）走到哪块牌上，就换成那块牌的图形色。
   * 先画牌的投影和墙上的图形，再画各块牌和牌上的固定内容，最后在每块牌的轮廓里把会动的图形按牌的配色重画一遍。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{plates:object[], movers:(ctx:CanvasRenderingContext2D, ground:{bg:string, fg:string})=>void, box?:number[]}} o
   *   plates 同 P.plate 的参数，可带 content(ctx, ground) 画牌上的固定图形；box 是会动图形的包围盒 [x0, y0, x1, y1]，不相交的牌跳过重画
   */
  P.board = function (ctx, o) {
    for (const pl of o.plates) P.plate(ctx, { ...pl, part: 'shadow' });
    o.movers(ctx, P.grounds.wall);
    for (const pl of o.plates) {
      if (!P.plate(ctx, { ...pl, part: 'face' }) || !pl.content) continue;
      ctx.save(); P.flip(ctx, pl); pl.content(ctx, G(pl.ground)); ctx.restore();
    }
    for (const pl of o.plates) {
      if ((pl.flip ?? 1) <= 0) continue;
      if (o.box && (o.box[2] < pl.x || o.box[0] > pl.x + pl.w || o.box[3] < pl.y || o.box[1] > pl.y + pl.h)) continue;
      ctx.save(); P.platePath(ctx, pl); ctx.clip(); o.movers(ctx, G(pl.ground)); ctx.restore();
    }
  };

  /** 让空再画：先用底色把图形加粗 GAP 画一遍（把压住的东西让开），再用图形色画。draw(color, grow) 里画图形。 */
  P.knock = function (ground, draw) { draw(G(ground).bg, P.GAP); draw(G(ground).fg, 0); };

  // —— 象形小人 ——
  // 角度约定同 rig2d：0 指向正下，正角朝面向的一侧转；第二段相对第一段。
  /**
   * 解出小人各关节的位置（不画）。
   * @param {{x:number, y:number, m:number, pose?:object, turn?:number, flip?:boolean}} o
   *   (x, y) 髋的位置；m 模数（身高 ÷ 16）；turn 0 正面、1 侧面（中间值是转身）；flip 面向左。
   *   pose：{ lean 躯干前倾, head 头相对躯干的偏转, look 头左右平移（模数）, armL/armR: [上臂, 前臂], legL/legR: [大腿, 小腿],
   *          reachL/reachR: [x, y] 手去够的点, footL/footR: [x, y] 脚端圆心要到的点 }
   * @returns {Record<string, any>} hip、shc、head、armL/armR/legL/legR（各三个点：根、肘或膝、末端）、handL/handR、endL/endR（脚端圆心）
   */
  P.joints = function (o) {
    const m = o.m, q = o.pose || {}, tn = wk.clamp(o.turn ?? 1), dir = o.flip ? -1 : 1, lean = q.lean ?? 0;
    const ax = Math.sin(lean) * dir, ay = -Math.cos(lean), sw = 1.85 * (1 - tn) * m, hw = 0.8 * (1 - tn) * m;
    const hip = [o.x, o.y], shc = [hip[0] + ax * SHO * m, hip[1] + ay * SHO * m], ha = lean + (q.head ?? 0);
    const head = [shc[0] + Math.sin(ha) * dir * HEAD * m + (q.look ?? 0) * m, shc[1] - Math.cos(ha) * HEAD * m];
    const pt = (p, a, l) => [p[0] + Math.sin(a) * l * dir, p[1] + Math.cos(a) * l];
    const limb = (root, ang, to, l1, l2, bend) => {
      if (to) {
        const d = Math.hypot(to[0] - root[0], to[1] - root[1]) || 1e-3, k = Math.min(1, (l1 + l2 - 1e-3) / d), end = [root[0] + (to[0] - root[0]) * k, root[1] + (to[1] - root[1]) * k];
        return [root, wk.rig.ik2(root[0], root[1], end[0], end[1], l1, l2, bend * dir), end];
      }
      const e = pt(root, ang[0], l1);
      return [root, e, pt(e, ang[0] + ang[1], l2)];
    };
    const side = (c, half, sg) => [c[0] - ay * half * sg, c[1] + ax * half * sg];
    const armL = limb(side(shc, sw, -1), q.armL || [-0.14 * (1 - tn), 0], q.reachL, UA * m, FA * m, 1);
    const armR = limb(side(shc, sw, 1), q.armR || [0.14 * (1 - tn), 0], q.reachR, UA * m, FA * m, 1);
    const legL = limb([hip[0] - hw, hip[1]], q.legL || [0, 0], q.footL, TH * m, SH * m, -1);
    const legR = limb([hip[0] + hw, hip[1]], q.legR || [0, 0], q.footR, TH * m, SH * m, -1);
    return { hip, shc, head, lean: lean * dir, armL, armR, legL, legR, handL: armL[2], handR: armR[2], endL: legL[2], endR: legR[2] };
  };

  /**
   * 象形小人：圆头（与躯干之间留一道空）、圆角躯干、等宽的四肢，单色、没有五官。返回各关节位置。
   * 侧面时靠观众一侧的手臂压在躯干上，给 ground（身后的底色）就在手臂两侧让出一道空。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, m:number, pose?:object, turn?:number, flip?:boolean, color?:string, ground?:string, grow?:number}} o 位置与姿态同 P.joints；grow 每边加粗的模数（画让空时用）
   */
  P.figure = function (ctx, o) {
    const j = P.joints(o), m = o.m, g = (o.grow ?? 0) * m, c = o.color || C.white, tn = wk.clamp(o.turn ?? 1);
    const limb = (p, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.stroke(); };
    const w = P.LINE * m + 2 * g;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = c;
    limb(j.armL, c, w); limb(j.legL, c, w); limb(j.legR, c, w);
    ctx.save();
    ctx.translate(j.hip[0], j.hip[1]); ctx.rotate(j.lean);
    rr(ctx, -1.5 * m - g, -5.15 * m - g, 3 * m + 2 * g, 5.75 * m + 2 * g, 0.9 * m + g); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(j.head[0], j.head[1], HEAD_R * m + g, 0, TAU); ctx.fill();
    if (!g && o.ground && tn > 0.5) limb(j.armR, o.ground, w + 2 * P.GAP * m * (tn * 2 - 1));
    limb(j.armR, c, w);
    ctx.restore();
    return j;
  };

  /**
   * 迈步器：按一串落脚点一步一步走——平地、上楼梯、上平台都是同一套，每步用时相同（匀速、略带机械感）。
   * @param {number} tau 已经走了几步（可带小数）；0 时双脚并拢站在起点，走完 treads.length - 2 步后并拢停住
   * @param {number[][]} treads 落脚点（踏面上的点）。头两个点相同（起点），末两个点相同（终点）
   * @param {{m:number}} o
   * @returns {{hip:number[], pose:object, k:number}} 髋的位置、交给 P.figure 的 pose（footL / footR / armL / armR / lean）、k 当前坡度 0..1
   */
  P.stepper = function (tau, treads, o) {
    const m = o.m, n = treads.length, t = wk.clamp(tau, 0, n - 2), j = Math.min(Math.floor(t), n - 3), f = t - j;
    const at = (x) => { const i = Math.min(n - 2, Math.max(0, Math.floor(x))), k = wk.clamp(x - i); return [wk.lerp(treads[i][0], treads[i + 1][0], k), wk.lerp(treads[i][1], treads[i + 1][1], k)]; };
    const a = treads[j], b = treads[j + 2], st = treads[j + 1], e = wk.ease.sineInOut(f);
    const lift = (0.9 * m + 0.35 * Math.abs(a[1] - b[1])) * Math.sin(Math.PI * f) * (a[0] === b[0] && a[1] === b[1] ? 0 : 1);
    const swing = [wk.lerp(a[0], b[0], e), wk.lerp(a[1], b[1], e) - lift - R * m], stance = [st[0], st[1] - R * m];
    const g = at(t + 0.5), k = wk.clamp(Math.abs(at(t)[1] - at(t + 1)[1]) / (2.5 * m));
    const hip = [g[0], g[1] - R * m - (6.42 - 0.95 * k + 0.3 * Math.sin(Math.PI * f) ** 2) * m];
    const amp = 0.55 * Math.min(1, t, n - 2 - t), sw = amp * Math.cos(Math.PI * t);
    const even = j % 2 === 0;
    return {
      hip, k,
      pose: { lean: 0.04 + 0.1 * k, footR: even ? swing : stance, footL: even ? stance : swing, armR: [sw, 0.25 * amp / 0.55 + 0.2 * Math.max(0, sw)], armL: [-sw, 0.25 * amp / 0.55 + 0.2 * Math.max(0, -sw)] },
    };
  };

  /**
   * 牌上的字：粗黑体，只用于牌名（「出口」）和它的西文。
   * @param {{x:number, y:number, size:number, color:string, family?:string, align?:CanvasTextAlign}} o y 是基线
   */
  P.label = function (ctx, text, o) {
    ctx.save();
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), '700');
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = o.color;
    ctx.fillText(text, o.x, o.y);
    ctx.restore();
  };
})();
