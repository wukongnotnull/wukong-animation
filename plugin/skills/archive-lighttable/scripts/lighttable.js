/* 档案灯箱 · 风格积木 —— 挂在 wk.lighttable 下。依赖 wk.c2d（canvas2d）、wk.post（film-post）。
 * 看底片的灯箱桌：乳白发亮的光板（中心亮、边缘略暗）、铝边框与刻度；上面摆着带齿孔与片边编号的
 * 胶片条（画格里是明暗反转、偏橙片基色的负片）、幻灯片框、印样、放大镜、红色油性笔的圈与手写编号。
 * 照片内容由 draw(g, w, h) 用灰阶画出正片，积木自动派生负片（缓存）。
 * 约定：长度参数都是已乘 s.u 的像素；镜头可以先套一层「摄影机」变换（推拉摇移），积木只认当前坐标。
 */
(function () {
  'use strict';
  const L = (wk.lighttable = {});
  const TAU = Math.PI * 2;

  /** STYLE.md「2. 色彩」 */
  L.palette = {
    glow: '#F6F4EE', glowEdge: '#DCD8CC', frame: '#6E6C67', frameLit: '#A3A19B',
    base: '#E6A468', dense: '#3B2415', print: '#EEEAE0', printDark: '#1D1A17',
    paper: '#F1EEE6', mount: '#E9E6DF', red: '#D0352B', loupe: '#1B1B1D', tape: '#E4D9BF', ink: '#2A2622',
  };
  const P = L.palette;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  /**
   * 灯箱桌（整幅，缓存）：铝边框与刻度、乳白光板（中心亮、边缘略暗）、几粒固定的灰尘与一根细毛。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{seed?:number, border?:number}} [o] border 铝边框宽（1080p 像素）
   */
  L.table = function (ctx, s, o = {}) {
    const seed = o.seed ?? 3, bd = (o.border ?? 34) * s.u;
    const img = wk.c2d.cached(`lt-table:${s.W}x${s.H}:${seed}:${bd}`, s.W, s.H, (g, w, h) => {
      const u = s.u;
      g.fillStyle = P.frame;
      g.fillRect(0, 0, w, h);
      // 铝框的拉丝与内沿高光
      const r = wk.rng(seed);
      g.globalAlpha = 0.18;
      for (let i = 0; i < 120; i++) { g.fillStyle = r() < 0.5 ? P.frameLit : '#4E4C48'; const y = r() * h; g.fillRect(0, y, w, r.range(0.5, 1.5) * u); }
      g.globalAlpha = 1;
      g.strokeStyle = P.frameLit;
      g.lineWidth = 2 * u;
      g.strokeRect(bd - 3 * u, bd - 3 * u, w - 2 * bd + 6 * u, h - 2 * bd + 6 * u);
      // 上沿刻度（毫米刻度，每 10 格一长）
      g.fillStyle = '#D9D7D0';
      for (let i = 0, x = bd; x < w - bd; i++, x += 5.43 * u) g.fillRect(x, bd - (i % 10 ? 9 : i % 5 ? 13 : 17) * u - 4 * u, 1.2 * u, (i % 10 ? 9 : 17) * u);
      // 光板：中心亮、边缘略暗
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) * 0.55);
      gr.addColorStop(0, '#FBFAF6');
      gr.addColorStop(0.55, P.glow);
      gr.addColorStop(1, P.glowEdge);
      g.fillStyle = gr;
      g.fillRect(bd, bd, w - 2 * bd, h - 2 * bd);
      // 灯管的极淡横纹
      g.globalAlpha = 0.035;
      g.fillStyle = '#B8B2A2';
      for (let k = 1; k < 5; k++) g.fillRect(bd, bd + ((h - 2 * bd) * k) / 5 - 40 * u, w - 2 * bd, 80 * u);
      g.globalAlpha = 1;
      // 灰尘与一根毛
      g.fillStyle = 'rgba(60,55,48,0.35)';
      for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(bd + r() * (w - 2 * bd), bd + r() * (h - 2 * bd), r.range(0.6, 2.2) * u, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(60,55,48,0.3)';
      g.lineWidth = 1.2 * u;
      g.beginPath(); g.moveTo(0.3 * w, 0.86 * h); g.bezierCurveTo(0.32 * w, 0.84 * h, 0.34 * w, 0.89 * h, 0.36 * w, 0.87 * h); g.stroke();
      // 角上的「示意」贴签
      g.save();
      g.translate(w - bd - 120 * u, h - bd - 44 * u);
      g.rotate(-0.03);
      g.fillStyle = P.tape;
      g.fillRect(0, 0, 104 * u, 34 * u);
      g.fillStyle = P.ink;
      g.font = wk.font('Noto Sans SC', Math.round(20 * u), '700');
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillText('示意', 52 * u, 18 * u);
      g.restore();
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 一张照片的正片与负片（缓存）：draw(g, w, h) 用灰阶（明暗即画面）画出正片；
   * 负片 = 明暗反转 + 偏橙片基（亮处变深褐，暗处透出橙色）；正片调成略暖的银盐相纸色。
   * @param {string} key 唯一键
   * @param {number} w @param {number} h 像素尺寸
   * @param {(g:CanvasRenderingContext2D, w:number, h:number)=>void} draw
   * @returns {{pos:HTMLCanvasElement, neg:HTMLCanvasElement}}
   */
  const photos = {};
  L.photo = function (key, w, h, draw) {
    const k = `${key}:${w}x${h}`;
    if (photos[k]) return photos[k];
    const src = wk.c2d.offscreen(w, h);
    draw(src.ctx, w, h);
    // 老照片的柔：轻轻糊一层，边缘不再是矢量的硬边
    const soft = wk.c2d.offscreen(w, h);
    soft.ctx.filter = `blur(${(w / 800).toFixed(2)}px)`;
    soft.ctx.drawImage(src.canvas, 0, 0);
    const id = soft.ctx.getImageData(0, 0, w, h), d = id.data;
    const pos = wk.c2d.offscreen(w, h), neg = wk.c2d.offscreen(w, h);
    const pd = pos.ctx.createImageData(w, h), nd = neg.ctx.createImageData(w, h);
    const B = hex(P.base), D = hex(P.dense), PL = hex(P.print), PD = hex(P.printDark);
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] / 255, dn = Math.pow(l, 0.85), pl = Math.pow(l, 1.1);
      for (let c = 0; c < 3; c++) {
        nd.data[i + c] = B[c] + (D[c] - B[c]) * dn;
        pd.data[i + c] = PD[c] + (PL[c] - PD[c]) * pl;
      }
      nd.data[i + 3] = pd.data[i + 3] = 255;
    }
    pos.ctx.putImageData(pd, 0, 0);
    neg.ctx.putImageData(nd, 0, 0);
    return (photos[k] = { pos: pos.canvas, neg: neg.canvas });
  };

  const gray = (v) => { const c = Math.round(wk.clamp(v) * 255); return `rgb(${c},${c},${c})`; };
  L.gray = gray;

  /**
   * 老街（灰阶正片的画法，供 L.photo 用）：一点透视的街道，两侧带招牌与窗的楼面、电车轨、
   * 架空线、行人剪影；umbrella 时街心站着一个打伞的人。
   * @param {CanvasRenderingContext2D} g
   * @param {number} w @param {number} h
   * @param {{seed?:number, vp?:number, hz?:number, people?:number, umbrella?:boolean, light?:number}} [o]
   */
  L.street = function (g, w, h, o = {}) {
    const r = wk.rng(o.seed ?? 1), vx = (o.vp ?? 0.5) * w, hz = (o.hz ?? 0.44) * h, lt = o.light ?? 0;
    const sky = g.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, gray(0.8 + lt)); sky.addColorStop(1, gray(0.95 + lt));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // 远处的楼
    for (let i = 0; i < 7; i++) { g.fillStyle = gray(0.7 + r() * 0.1); const bw = r.range(0.03, 0.06) * w; g.fillRect(vx - 0.12 * w + i * 0.035 * w, hz - r.range(0.04, 0.12) * h, bw, 0.2 * h); }
    // 路面与电车轨
    const road = g.createLinearGradient(0, hz, 0, h);
    road.addColorStop(0, gray(0.62)); road.addColorStop(1, gray(0.4));
    g.fillStyle = road;
    g.fillRect(0, hz, w, h - hz);
    g.strokeStyle = gray(0.82);
    for (const dx of [-0.16, -0.1, 0.1, 0.16]) { g.lineWidth = Math.max(1, 0.004 * w); g.beginPath(); g.moveTo(vx, hz + 0.01 * h); g.lineTo(vx + dx * w * 4, h); g.stroke(); }
    // 两侧楼面：沿透视排开的若干栋，近大远小
    const side = (sg) => {
      const x0 = sg < 0 ? 0 : w;
      const f = (d) => 1 - 1 / (1 + d * 2.2);
      let d = 0;
      for (let b = 0; b < 7; b++) {
        const d1 = d + r.range(0.18, 0.32), fa = f(d), fb = f(d1);
        const xa = wk.lerp(x0, vx, fa), xb = wk.lerp(x0, vx, fb);
        const tall = r.range(0.75, 1.15);
        const topA = wk.lerp(hz - (hz + 0.1 * h) * tall, hz - 0.03 * h, fa), topB = wk.lerp(hz - (hz + 0.1 * h) * tall, hz - 0.03 * h, fb);
        const botA = wk.lerp(h * 1.02, hz + 0.01 * h, fa), botB = wk.lerp(h * 1.02, hz + 0.01 * h, fb);
        const tone = (sg < 0 ? 0.32 : 0.55) + r.range(-0.08, 0.1);
        const quad = (ua, ub, va, vb) => {
          const X = (uu) => wk.lerp(xa, xb, uu), T = (uu) => wk.lerp(topA, topB, uu), Bm = (uu) => wk.lerp(botA, botB, uu);
          const Y = (uu, vv) => wk.lerp(T(uu), Bm(uu), vv);
          g.beginPath(); g.moveTo(X(ua), Y(ua, va)); g.lineTo(X(ub), Y(ub, va)); g.lineTo(X(ub), Y(ub, vb)); g.lineTo(X(ua), Y(ua, vb)); g.closePath();
        };
        quad(0, 1, 0, 1); g.fillStyle = gray(tone); g.fill();
        quad(0, 1, 0, 0.035); g.fillStyle = gray(tone - 0.2); g.fill(); // 檐口
        // 楼上的窗
        const cols = r.int(2, 4), rows = r.int(2, 3);
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const ua = 0.12 + (i * 0.8) / cols, va = 0.1 + j * 0.15;
          quad(ua, ua + 0.5 / cols, va, va + 0.09); g.fillStyle = gray(tone - 0.22 + (r() < 0.2 ? 0.35 : 0)); g.fill();
        }
        // 铺面：暗的门洞、上方的横招牌
        quad(0.06, 0.94, 0.62, 1); g.fillStyle = gray(0.1 + r() * 0.06); g.fill();
        quad(0.08, 0.92, 0.53, 0.6); g.fillStyle = gray(0.85); g.fill();
        quad(0.02, 0.98, 0.6, 0.63); g.fillStyle = gray(tone - 0.25); g.fill(); // 雨棚
        // 伸出来的竖招牌
        if (r() < 0.75) {
          const sx = wk.lerp(xa, xb, 0.15), sh = (botA - topA) * 0.32, sw = Math.max(3, Math.abs(xb - xa) * 0.08 + sh * 0.18);
          const sy = wk.lerp(topA, botA, 0.18), ox = -sg * sw * 0.6;
          g.fillStyle = gray(0.12); g.fillRect(sx + ox - 1, sy - 2, sw + 2, sh + 4);
          g.fillStyle = gray(0.9); g.fillRect(sx + ox, sy, sw, sh);
          g.fillStyle = gray(0.15);
          g.font = `${Math.max(4, Math.round(sw * 0.8))}px "ZCOOL XiaoWei", "Noto Serif CJK SC", serif`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          const words = ['茶', '布', '米', '药', '书', '面', '酒', '钟', '鞋', '伞'];
          const ch = [r.pick(words), r.pick(['行', '庄', '铺', '号', '店'])];
          ch.forEach((c, k) => g.fillText(c, sx + ox + sw / 2, sy + sh * (0.3 + k * 0.42)));
        }
        d = d1;
      }
    };
    side(-1); side(1);
    // 架空线与电线杆
    g.strokeStyle = gray(0.12);
    g.lineWidth = Math.max(1, 0.002 * w);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, (0.06 + i * 0.05) * h); g.quadraticCurveTo(0.5 * w, (0.16 + i * 0.05) * h, w, (0.04 + i * 0.06) * h); g.stroke(); }
    g.fillStyle = gray(0.1);
    g.fillRect(0.9 * w, 0, 0.012 * w, 0.95 * h);
    g.fillRect(0.86 * w, 0.1 * h, 0.09 * w, 0.008 * h);
    // 行人：剪影，按深度缩放
    const person = (fx, fd, light) => {
      const y = wk.lerp(h * 1.0, hz + 0.01 * h, fd), ph = (y - hz) * 0.95, x = wk.lerp(fx * w, vx, fd);
      g.fillStyle = gray(light ? 0.82 : 0.1);
      g.beginPath(); g.ellipse(x, y - ph * 0.9, ph * 0.075, ph * 0.09, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(x - ph * 0.13, y - ph * 0.78); g.lineTo(x + ph * 0.13, y - ph * 0.78); g.lineTo(x + ph * 0.18, y - ph * 0.3); g.lineTo(x - ph * 0.18, y - ph * 0.3); g.fill();
      g.fillStyle = gray(0.1);
      g.fillRect(x - ph * 0.1, y - ph * 0.32, ph * 0.07, ph * 0.32);
      g.fillRect(x + ph * 0.03, y - ph * 0.32, ph * 0.07, ph * 0.32);
      g.fillStyle = gray(0.25);
      g.beginPath(); g.ellipse(x, y, ph * 0.22, ph * 0.03, 0, 0, TAU); g.fill();
      return [x, y, ph];
    };
    const n = o.people ?? 5;
    for (let i = 0; i < n; i++) person(r.range(0.15, 0.85), r.range(0.35, 0.85), false);
    if (o.umbrella) {
      const [x, y, ph] = person(0.5, 0.18, true);
      g.fillStyle = gray(0.92);
      g.beginPath(); g.ellipse(x, y - ph * 1.0, ph * 0.42, ph * 0.2, 0, Math.PI, TAU); g.fill();
      g.strokeStyle = gray(0.45);
      g.lineWidth = Math.max(1, ph * 0.012);
      for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x, y - ph * 1.17); g.lineTo(x + k * ph * 0.13, y - ph * 1.0); g.stroke(); }
      g.strokeStyle = gray(0.1);
      g.beginPath(); g.moveTo(x, y - ph * 1.18); g.lineTo(x + ph * 0.02, y - ph * 0.6); g.stroke();
    }
    // 老照片的暗角与颗粒
    const vg = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h * 0.01; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)'; g.fillRect(r() * w, r() * h, 1, 1); }
  };

  // 35mm 胶片的比例（以片宽 h 为单位）
  const FILM = { pitch: 38 / 35, imgW: 36 / 35, imgH: 24 / 35, perf: 4.75 / 35, holeW: 1.98 / 35, holeH: 2.79 / 35, holeY: 2.0 / 35, edge: 1.7 / 35 };

  /**
   * 胶片条：中心线左端 (x, y)、方向 angle、片宽 h；frames 为 [{ img:{pos,neg}, num }]（img 为 null 时是空白片基）。
   * 透光叠在灯箱上（multiply），齿孔透出光板；下沿印片边编号与箭头，上沿印一行片基代码。
   * flip(i) 返回第 i 格的「翻正」进度 0..1（0 负片、1 正片，中途沿竖轴翻转）。返回 frameAt(i) → 该格中心与尺寸。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, angle?:number, frames:object[], lead?:number, code?:string, flip?:(i:number)=>number}} o
   * @returns {(i:number)=>{x:number,y:number,w:number,h:number,angle:number}}
   */
  L.strip = function (ctx, o) {
    const h = o.h, n = o.frames.length, pitch = FILM.pitch * h, lead = (o.lead ?? 0.3) * h, len = lead * 2 + pitch * n, a = o.angle ?? 0;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(a);
    // 片基（带两头的斜切）
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = P.base;
    ctx.beginPath();
    ctx.moveTo(0, -h / 2); ctx.lineTo(len, -h / 2); ctx.lineTo(len - h * 0.08, h / 2); ctx.lineTo(h * 0.05, h / 2);
    ctx.closePath();
    ctx.fill();
    // 画格
    for (let i = 0; i < n; i++) {
      const cx = lead + pitch * (i + 0.5), f = o.frames[i], k = o.flip ? wk.clamp(o.flip(i)) : 0;
      const iw = FILM.imgW * h, ih = FILM.imgH * h;
      if (!f.img) continue;
      ctx.save();
      ctx.translate(cx, 0);
      const sx = Math.abs(Math.cos(k * Math.PI));
      ctx.scale(Math.max(0.001, sx), 1);
      ctx.globalCompositeOperation = k >= 0.5 ? 'source-over' : 'multiply';
      ctx.beginPath(); ctx.roundRect(-iw / 2, -ih / 2, iw, ih, h * 0.015); ctx.clip();
      // 负片在胶片上是左右镜像的（药面朝下），翻正后恢复
      if (k < 0.5) ctx.scale(-1, 1);
      ctx.drawImage(k >= 0.5 ? f.img.pos : f.img.neg, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    // 齿孔：挖出透光的圆角小方孔
    ctx.fillStyle = P.glow;
    const hw = FILM.holeW * h, hh = FILM.holeH * h, hy = FILM.holeY * h;
    for (let x = lead * 0.4; x < len - hw - lead * 0.2; x += FILM.perf * h) {
      for (const y of [-h / 2 + hy, h / 2 - hy - hh]) { ctx.beginPath(); ctx.roundRect(x, y, hw, hh, hw * 0.25); ctx.fill(); }
    }
    // 片边印字
    ctx.fillStyle = 'rgba(120,52,18,0.9)';
    ctx.font = wk.font('JetBrains Mono', Math.max(3, Math.round(h * 0.052)), '700');
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const cx = lead + pitch * (i + 0.5), num = o.frames[i].num;
      if (num === undefined) continue;
      ctx.textAlign = 'center';
      ctx.fillText(`${num}`, cx - pitch * 0.22, h / 2 - FILM.edge * h * 0.5);
      ctx.fillText(`▸${num}A`, cx + pitch * 0.25, h / 2 - FILM.edge * h * 0.5);
      if (o.code) { ctx.textAlign = 'left'; ctx.fillText(o.code, cx - pitch * 0.45, -h / 2 + FILM.edge * h * 0.5); }
    }
    ctx.restore();
    return (i) => {
      const cx = lead + pitch * (i + 0.5);
      return { x: o.x + Math.cos(a) * cx, y: o.y + Math.sin(a) * cx, w: FILM.imgW * h, h: FILM.imgH * h, angle: a };
    };
  };

  /**
   * 幻灯片框：方形片框（略带厚度的阴影）中间开窗透出正片，框上手写编号。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, size:number, angle?:number, img?:{pos:HTMLCanvasElement}, label?:string, u:number}} o
   */
  L.slide = function (ctx, o) {
    const S = o.size, u = o.u;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    ctx.fillStyle = 'rgba(40,36,30,0.18)';
    ctx.beginPath(); ctx.roundRect(-S / 2 + 4 * u, -S / 2 + 5 * u, S, S, S * 0.06); ctx.fill();
    ctx.fillStyle = P.mount;
    ctx.beginPath(); ctx.roundRect(-S / 2, -S / 2, S, S, S * 0.06); ctx.fill();
    ctx.strokeStyle = 'rgba(80,74,64,0.35)';
    ctx.lineWidth = 1.2 * u;
    ctx.beginPath(); ctx.roundRect(-S / 2 + S * 0.05, -S / 2 + S * 0.05, S * 0.9, S * 0.9, S * 0.04); ctx.stroke();
    const ww = S * 0.6, wh = S * 0.4;
    if (o.img) ctx.drawImage(o.img.pos, -ww / 2, -wh / 2, ww, wh);
    ctx.strokeStyle = 'rgba(40,36,30,0.6)';
    ctx.strokeRect(-ww / 2, -wh / 2, ww, wh);
    if (o.label) {
      ctx.fillStyle = P.ink;
      ctx.font = wk.font('Long Cang', Math.round(S * 0.13));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.label, 0, S * 0.36);
    }
    ctx.restore();
  };

  /**
   * 印样（contact sheet）：相纸上按行排的小正片，带片边条与手写的红圈记号（缓存）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, angle?:number, imgs:object[], cols?:number, marks?:number[], key:string, u:number}} o
   */
  L.contact = function (ctx, o) {
    const cols = o.cols ?? 6, rows = Math.ceil(o.imgs.length / cols), w = o.w, cw = w / (cols + 0.4), ch = cw * 0.78, hgt = rows * ch + cw * 0.5;
    const res = 1.5;
    const img = wk.c2d.cached(`lt-contact:${o.key}:${Math.round(w)}`, Math.ceil(w * res), Math.ceil(hgt * res), (g) => {
      g.scale(res, res);
      g.fillStyle = P.paper;
      g.fillRect(0, 0, w, hgt);
      for (let j = 0; j < rows; j++) {
        g.fillStyle = '#1E1B18';
        g.fillRect(cw * 0.2, cw * 0.25 + j * ch, cols * cw, ch * 0.92);
        for (let i = 0; i < cols; i++) {
          const im = o.imgs[j * cols + i];
          if (im) g.drawImage(im.pos, cw * 0.2 + i * cw + cw * 0.04, cw * 0.25 + j * ch + ch * 0.14, cw * 0.92, cw * 0.92 * (2 / 3));
        }
      }
      g.strokeStyle = P.red;
      g.lineWidth = Math.max(1.5, cw * 0.035);
      for (const m of o.marks ?? []) {
        const i = m % cols, j = Math.floor(m / cols), cx = cw * 0.2 + (i + 0.5) * cw, cy = cw * 0.25 + j * ch + ch * 0.45;
        g.beginPath(); g.ellipse(cx, cy, cw * 0.55, ch * 0.5, -0.1, 0.3, 0.3 + TAU * 1.05); g.stroke();
      }
    });
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    ctx.fillStyle = 'rgba(40,36,30,0.16)';
    ctx.fillRect(5 * o.u, 6 * o.u, w, hgt);
    ctx.drawImage(img, 0, 0, w, hgt);
    ctx.restore();
  };

  /**
   * 遮蔽胶带标签：一截米黄胶带，上面手写字。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, angle?:number, text?:string, seed?:number}} o
   */
  L.tape = function (ctx, o) {
    const r = wk.rng(o.seed ?? 4);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    ctx.fillStyle = P.tape;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= 6; i++) ctx.lineTo(o.w, (i / 6) * o.h + (i < 6 ? r.range(-1, 1) * o.h * 0.04 : 0));
    for (let i = 6; i >= 0; i--) ctx.lineTo(0 + (r() - 0.5) * o.h * 0.08, (i / 6) * o.h);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (o.text) {
      ctx.fillStyle = P.ink;
      ctx.font = wk.font('Long Cang', Math.round(o.h * 0.62));
      ctx.textBaseline = 'middle';
      ctx.fillText(o.text, o.h * 0.25, o.h * 0.54);
    }
    ctx.restore();
  };

  /**
   * 放大镜（loupe）：镜框里是放大并略带桶形畸变的画面，镜缘压暗、带一道弧形反光和极细的色边。
   * draw(c) 画「镜下的东西」（与镜外同一坐标系）；放大以 (x, y) 为中心。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, mag?:number, warp?:number, bands?:number, u:number, draw:(c:CanvasRenderingContext2D)=>void}} o
   */
  L.loupe = function (ctx, o) {
    const R = o.r, mag = o.mag ?? 2.2, warp = o.warp ?? 0.14, n = o.bands ?? 5, u = o.u;
    // 镜外一圈柔和的影
    ctx.save();
    const sh = ctx.createRadialGradient(o.x + 6 * u, o.y + 8 * u, R, o.x + 6 * u, o.y + 8 * u, R * 1.32);
    sh.addColorStop(0, 'rgba(30,28,24,0.35)'); sh.addColorStop(1, 'rgba(30,28,24,0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(o.x + 6 * u, o.y + 8 * u, R * 1.32, 0, TAU); ctx.fill();
    ctx.restore();
    // 镜下：由外到内一圈圈放大（中心放大率最高），近似桶形畸变
    for (let i = 0; i < n; i++) {
      const rr = R * (1 - i / n), m = mag * (1 - warp * Math.pow(rr / R, 2));
      ctx.save();
      ctx.beginPath(); ctx.arc(o.x, o.y, rr, 0, TAU); ctx.clip();
      ctx.translate(o.x, o.y); ctx.scale(m, m); ctx.translate(-o.x, -o.y);
      o.draw(ctx);
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(o.x, o.y, R, 0, TAU); ctx.clip();
    const vg = ctx.createRadialGradient(o.x, o.y, R * 0.6, o.x, o.y, R);
    vg.addColorStop(0, 'rgba(20,18,16,0)'); vg.addColorStop(1, 'rgba(20,18,16,0.38)');
    ctx.fillStyle = vg;
    ctx.fillRect(o.x - R, o.y - R, 2 * R, 2 * R);
    ctx.lineWidth = R * 0.012;
    ctx.strokeStyle = 'rgba(255,90,60,0.3)'; ctx.beginPath(); ctx.arc(o.x - R * 0.004, o.y, R * 0.985, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,130,255,0.3)'; ctx.beginPath(); ctx.arc(o.x + R * 0.004, o.y, R * 0.97, 0, TAU); ctx.stroke();
    // 弧形反光
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = R * 0.05;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 0.8, -2.55, -1.75); ctx.stroke();
    ctx.lineWidth = R * 0.02;
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 0.72, -2.4, -2.1); ctx.stroke();
    ctx.restore();
    // 镜框
    ctx.save();
    ctx.lineWidth = R * 0.13;
    ctx.strokeStyle = P.loupe;
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 1.06, 0, TAU); ctx.stroke();
    ctx.lineWidth = R * 0.018;
    ctx.strokeStyle = 'rgba(200,200,205,0.6)';
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 1.09, -2.7, -1.2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 1.0, 0.4, 1.6); ctx.stroke();
    ctx.restore();
  };

  /**
   * 红色油性笔圈：绕 (x, y) 的一圈略多于 360° 的手绘椭圆，蜡质笔迹有断续与浓淡。k 0→1 画出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, rx:number, ry:number, k:number, lw:number, angle?:number, seed?:number, color?:string}} o
   */
  L.grease = function (ctx, o) {
    const k = wk.clamp(o.k);
    if (k <= 0) return;
    const nz = wk.noise(o.seed ?? 6), N = 140, turn = TAU * 1.12, a0 = -2.2;
    const pts = [];
    for (let i = 0; i <= N * k; i++) {
      const f = i / N, th = a0 + turn * f, rad = 1.03 - 0.07 * f + 0.035 * nz.n1(f * 6);
      pts.push([Math.cos(th) * o.rx * rad, Math.sin(th) * o.ry * rad]);
    }
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? -0.08);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = o.color || P.red;
    const r = wk.rng(o.seed ?? 6);
    for (const [w, al, off] of [[1, 0.88, 0], [0.55, 0.5, 0.25], [0.35, 0.6, -0.3]]) {
      ctx.globalAlpha = al;
      ctx.lineWidth = o.lw * w;
      ctx.setLineDash([o.lw * r.range(6, 11), o.lw * r.range(0.2, 0.6), o.lw * r.range(3, 6), o.lw * 0.3]);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + off * o.lw, y + off * o.lw) : ctx.moveTo(x + off * o.lw, y + off * o.lw)));
      ctx.stroke();
    }
    ctx.restore();
  };

  /**
   * 手写字（长仓体）：从左到右写出，k 0→1。默认红色油性笔。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, size:number, k?:number, angle?:number, color?:string}} o
   */
  L.scrawl = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? -0.05);
    ctx.font = wk.font('Long Cang', Math.round(o.size));
    const w = ctx.measureText(text).width;
    ctx.beginPath(); ctx.rect(-o.size * 0.2, -o.size, (w + o.size * 0.4) * k, o.size * 2); ctx.clip();
    ctx.fillStyle = o.color || P.red;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.globalAlpha = 0.4;
    ctx.fillText(text, o.size * 0.02, o.size * 0.015);
    ctx.restore();
  };

  /** 对勾：两笔，k 0→1 写出。 */
  L.tick = function (ctx, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const S = o.size, a = [-0.5 * S, 0], b = [-0.15 * S, 0.38 * S], c = [0.55 * S, -0.5 * S];
    const k1 = Math.min(1, k / 0.35), k2 = wk.clamp((k - 0.35) / 0.65);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.strokeStyle = o.color || P.red;
    ctx.lineWidth = o.lw ?? S * 0.12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...a); ctx.lineTo(wk.lerp(a[0], b[0], k1), wk.lerp(a[1], b[1], k1));
    if (k2 > 0) ctx.lineTo(wk.lerp(b[0], c[0], k2), wk.lerp(b[1], c[1], k2));
    ctx.stroke();
    ctx.restore();
  };

  /**
   * 放大的正片相纸：白边相纸，中心 (x, y)、照片宽 w；lift 0..1 越大阴影越深越远（被拿起来）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, angle?:number, img:{pos:HTMLCanvasElement}, border?:number, lift?:number, u:number}} o
   */
  L.print = function (ctx, o) {
    const w = o.w, h = w * (2 / 3), bd = (o.border ?? 0.05) * w, lift = o.lift ?? 0, u = o.u;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle ?? 0);
    ctx.shadowColor = `rgba(30,26,20,${0.2 + 0.25 * lift})`;
    ctx.shadowBlur = (6 + 40 * lift) * u;
    ctx.shadowOffsetX = (3 + 18 * lift) * u;
    ctx.shadowOffsetY = (4 + 26 * lift) * u;
    ctx.fillStyle = P.print;
    ctx.fillRect(-w / 2 - bd, -h / 2 - bd, w + 2 * bd, h + 2 * bd);
    ctx.shadowColor = 'transparent';
    ctx.drawImage(o.img.pos, -w / 2, -h / 2, w, h);
    ctx.restore();
  };

  /** 收尾（每帧最后一句）：极轻的颗粒与暗角。灯箱是稳定光源，不加闪烁。 */
  L.finish = function (ctx, s, o = {}) {
    wk.post.grain(ctx, s, { amount: o.grain ?? 0.1, size: 1.4 });
    wk.post.vignette(ctx, s, { amount: o.vignette ?? 0.28, inner: 0.4 });
  };
})();
