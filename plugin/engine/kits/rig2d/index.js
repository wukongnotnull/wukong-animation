/* rig2d 工具包 —— 挂在 wk.rig 下。依赖 wk.c2d（canvas2d）。
 * 2D 骨骼：用一张骨架表（骨头的父子关系、长度、静止角度）加一个姿态（每根骨头的偏转角）算出所有关节位置；
 * 姿态之间可插值；内置人形骨架、走路 / 跑步循环和两段骨骼的反向运动学。怎么画由各风格决定，这里只给两种通用肢体画法。
 * 角度约定：0 指向正下方，正角朝 +x（面向右时即"向前"）转；子骨头的角度相对父骨头。
 * 规则：所有函数是纯函数。长度为实际像素。
 */
(function () {
  'use strict';
  const rig = (wk.rig = {});
  const TAU = Math.PI * 2;

  /**
   * 正向运动学：由骨架表和姿态算出每根骨头的起点、终点和绝对角度。
   * @param {{name:string, parent?:string, len:number, rest?:number, at?:number}[]} def 骨架表（父骨头必须排在子骨头前面）；at 为接在父骨头上的位置（0 起点、1 终点，默认 1）
   * @param {Record<string, number>} pose 每根骨头的偏转角（弧度）
   * @param {{x:number, y:number, flip?:boolean, scale?:number}} root 根位置；flip 为 true 时左右镜像（面向左）
   * @returns {Record<string, {x0:number,y0:number,x1:number,y1:number,a:number}>}
   */
  rig.solve = function (def, pose, root) {
    const out = {}, sc = root.scale ?? 1, dir = root.flip ? -1 : 1;
    for (const b of def) {
      const p = b.parent ? out[b.parent] : null;
      const a = (p ? p.a : 0) + (b.rest ?? 0) + (pose[b.name] ?? 0);
      const at = b.at ?? 1;
      const x0 = p ? p.x0 + (p.x1 - p.x0) * at : root.x, y0 = p ? p.y0 + (p.y1 - p.y0) * at : root.y;
      out[b.name] = { x0, y0, x1: x0 + Math.sin(a) * b.len * sc * dir, y1: y0 + Math.cos(a) * b.len * sc, a };
    }
    return out;
  };

  /**
   * 人形骨架表：总高 H。骨头：spine（髋到肩）、head、armL/armR、foreL/foreR、thighL/thighR、shinL/shinR、footL/footR。
   * R 是靠近观众的一侧（后画），L 是远侧（先画）。
   * @param {number} H 身高（像素）
   * @param {{head?:number, torso?:number, arm?:number, leg?:number}} [k] 各部分相对比例（默认写实；Q 版把 head 调大、leg 调小）
   */
  rig.humanoid = function (H, k = {}) {
    const torso = (k.torso ?? 0.3) * H, head = (k.head ?? 0.13) * H, arm = (k.arm ?? 0.17) * H, leg = (k.leg ?? 0.24) * H;
    const side = (s) => [
      { name: `arm${s}`, parent: 'spine', len: arm, rest: Math.PI },
      { name: `fore${s}`, parent: `arm${s}`, len: arm * 0.95 },
      { name: `thigh${s}`, len: leg },
      { name: `shin${s}`, parent: `thigh${s}`, len: leg },
      { name: `foot${s}`, parent: `shin${s}`, len: leg * 0.3, rest: Math.PI / 2 },
    ];
    return [{ name: 'spine', len: torso, rest: Math.PI }, { name: 'head', parent: 'spine', len: head }, ...side('L'), ...side('R')];
  };

  /** 姿态插值：按 k 在两个姿态之间取中间值（缺的骨头按 0）。 */
  rig.mix = function (a, b, k) {
    const out = {};
    for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) out[n] = (a[n] ?? 0) + ((b[n] ?? 0) - (a[n] ?? 0)) * k;
    return out;
  };

  /**
   * 走路循环（侧面，面向 +x）：返回 phase（0..1 一个完整步态）时的姿态，bob 为身体上下起伏（乘身高用）。
   * @param {number} phase
   * @param {{stride?:number, knee?:number, arm?:number, lean?:number, elbow?:number}} [o] stride 大腿摆幅，knee 抬腿时膝盖弯曲，arm 手臂摆幅
   */
  rig.walk = function (phase, o = {}) {
    const p = phase * TAU, A = o.stride ?? 0.5, K = o.knee ?? 0.9, C = o.arm ?? 0.5, E = o.elbow ?? 0.35;
    const leg = (q) => ({ thigh: A * Math.sin(q), shin: -(0.08 + K * Math.max(0, Math.cos(q))) });
    const R = leg(p), Lg = leg(p + Math.PI);
    return {
      spine: o.lean ?? 0.04, head: -(o.lean ?? 0.04) * 0.5,
      thighR: R.thigh, shinR: R.shin, footR: 0, thighL: Lg.thigh, shinL: Lg.shin, footL: 0,
      armR: -C * Math.sin(p), foreR: E + 0.15 * Math.sin(p), armL: C * Math.sin(p), foreL: E - 0.15 * Math.sin(p),
      bob: 0.012 * Math.cos(2 * p),
    };
  };

  /** 跑步循环：步幅大、膝盖抬高、身体前倾、手肘弯成直角。 */
  rig.run = (phase, o = {}) => ({ ...rig.walk(phase, { stride: 0.95, knee: 1.5, arm: 0.9, lean: 0.22, elbow: 1.3, ...o }), bob: 0.03 * Math.cos(2 * phase * TAU) });

  /** 常用静态姿态。 */
  rig.poses = {
    stand: { armR: 0.08, armL: -0.08, foreR: 0.1, foreL: 0.1 },
    cheer: { armR: 2.3, armL: -2.3, foreR: 0.25, foreL: -0.25, head: -0.1 },
    wave: { armR: 2.4, foreR: 0.7, armL: -0.1 },
    crouch: { spine: 0.35, thighR: 0.9, shinR: -1.7, thighL: 0.8, shinL: -1.6, armR: -0.6, armL: -0.8, foreR: 0.4, foreL: 0.4 },
    leap: { spine: 0.3, thighR: 1.2, shinR: -0.5, thighL: -0.9, shinL: -0.9, armR: 2.2, armL: -1.2, foreR: 0.2, foreL: 0.3 },
    sit: { thighR: 1.5, shinR: -1.5, thighL: 1.4, shinL: -1.4, armR: 0.5, armL: 0.3, foreR: 0.6, foreL: 0.6 },
    think: { armR: 0.9, foreR: 2.2, head: 0.12, armL: 0.2, foreL: 1.2 },
  };

  /**
   * 两段骨骼反向运动学：肩在 (ax, ay)，手要到 (tx, ty)，上臂长 l1、前臂长 l2。返回肘的位置。
   * @param {number} bend 肘弯向哪一侧（1 或 -1）
   * @returns {number[]} [ex, ey]
   */
  rig.ik2 = function (ax, ay, tx, ty, l1, l2, bend = 1) {
    const dx = tx - ax, dy = ty - ay, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1e-3) || 1e-3;
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const base = Math.atan2(dy, dx) + a * bend;
    return [ax + Math.cos(base) * l1, ay + Math.sin(base) * l1];
  };

  /**
   * 锥形肢体：从 (x0, y0) 到 (x1, y1) 的圆头胶囊，两端宽度可不同。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x0:number,y0:number,x1:number,y1:number}} b @param {number} w0 @param {number} w1 @param {string} fill @param {{stroke?:string, line?:number}} [o]
   */
  rig.capsule = function (ctx, b, w0, w1, fill, o = {}) {
    const a = Math.atan2(b.y1 - b.y0, b.x1 - b.x0), nx = -Math.sin(a), ny = Math.cos(a);
    ctx.beginPath();
    ctx.arc(b.x0, b.y0, w0 / 2, a + Math.PI / 2, a - Math.PI / 2);
    ctx.lineTo(b.x1 - nx * w1 / 2, b.y1 - ny * w1 / 2);
    ctx.arc(b.x1, b.y1, w1 / 2, a - Math.PI / 2, a + Math.PI / 2);
    ctx.lineTo(b.x0 + nx * w0 / 2, b.y0 + ny * w0 / 2);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.line ?? 2; ctx.lineJoin = 'round'; ctx.stroke(); }
  };

  /**
   * 软管肢体：一条经过"关节"的光滑粗线（没有硬折角），可带描边。p0 起点、p1 关节、p2 终点。
   * @param {CanvasRenderingContext2D} ctx @param {number[]} p0 @param {number[]} p1 @param {number[]} p2
   * @param {{width:number, color:string, outline?:string, line?:number}} o
   */
  rig.hose = function (ctx, p0, p1, p2, o) {
    const cx = 2 * p1[0] - (p0[0] + p2[0]) / 2, cy = 2 * p1[1] - (p0[1] + p2[1]) / 2;
    ctx.save();
    ctx.lineCap = 'round';
    const pass = (w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(cx, cy, p2[0], p2[1]); ctx.stroke(); };
    if (o.outline) pass(o.width + 2 * (o.line ?? 3), o.outline);
    pass(o.width, o.color);
    ctx.restore();
  };

  /** 定格取帧：把时间量化到每秒 fps 帧（纸偶、定格类"一拍二"的顿挫感）。 */
  rig.stepped = (t, fps = 12) => Math.floor(t * fps) / fps;
})();
