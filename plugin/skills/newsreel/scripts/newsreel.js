/* 老新闻片 · 风格积木 —— 挂在 wk.newsreel 下。依赖 wk.c2d、wk.post（film-post）。
 * 老新闻片的画面：褐色调胶片、片头大标题卡、旋转飞来的报纸头版、街景与人群、地图插页；
 * 节奏比默片更"报道"：标题醒目、信息直给。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const N = (wk.newsreel = {});
  const TAU = Math.PI * 2;

  /** 褐调灰阶（STYLE.md「2. 色彩」） */
  N.palette = { ink: '#1B1712', dark: '#4A4036', mid: '#8C7D6A', light: '#CDBFA6', paper: '#EAE0CC', white: '#F6F0E2' };
  const P = N.palette;

  /**
   * 片头标题卡：深底、放射光芒、横幅标题、副标题。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number,gt:number}} s
   * @param {{title:string, sub:string, progress?:number}} o
   */
  N.titleCard = function (ctx, s, o) {
    const u = s.u, k = wk.clamp(o.progress ?? 1);
    ctx.fillStyle = P.dark;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.rotate(s.gt * 0.15);
    ctx.fillStyle = 'rgba(234,224,204,0.08)';
    for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s.W, (i / 18) * TAU, (i / 18) * TAU + 0.12); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const e = wk.ease.cubicOut(k);
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(0.6 + 0.4 * e, 0.6 + 0.4 * e);
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.fillStyle = P.paper;
    ctx.fillRect(-560 * u, -95 * u, 1120 * u, 190 * u);
    ctx.fillStyle = P.ink;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(120 * u), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.title, 0, 6 * u);
    ctx.fillStyle = P.paper;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(46 * u));
    ctx.fillText(o.sub, 0, 170 * u);
    ctx.restore();
  };

  /**
   * 旋转飞来的报纸头版：由小到大、边转边停，停住后能读头条。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{masthead:string, headline:string, progress:number}} o
   */
  N.paper = function (ctx, s, o) {
    const u = s.u, k = wk.ease.cubicOut(wk.clamp(o.progress));
    const w = 1100 * u, h = 720 * u;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.rotate((1 - k) * TAU * 1.25);
    ctx.scale(0.05 + 0.95 * k, 0.05 + 0.95 * k);
    ctx.fillStyle = P.white;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = P.ink;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(60 * u), '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.masthead, 0, -h / 2 + 60 * u);
    ctx.fillRect(-w / 2 + 40 * u, -h / 2 + 105 * u, w - 80 * u, 5 * u);
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(118 * u), '700');
    ctx.fillText(o.headline, 0, -h / 2 + 230 * u);
    // 正文栏：灰色横线
    ctx.fillStyle = P.mid;
    for (let c = 0; c < 3; c++) for (let i = 0; i < 9; i++) ctx.fillRect(-w / 2 + 40 * u + c * (w - 80 * u) / 3, -h / 2 + 330 * u + i * 38 * u, (w - 80 * u) / 3 - 30 * u, 10 * u);
    ctx.restore();
  };

  /** 架空线的高度（电车集电杆顶到这里），按电车停在 0.83 × 高的轨道上算。 */
  N.wireY = (s) => 0.83 * s.H - 370 * s.u;

  /**
   * 街景（缓存）：一排带檐口、窗和雨篷的楼房，人行道，路面与两道轨，电线杆、横臂与架空线。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   */
  N.street = function (ctx, s) {
    const img = wk.c2d.cached(`nr-street:2:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const u = s.u, r = wk.rng(8), base = h * 0.6;
      g.fillStyle = P.light;
      g.fillRect(0, 0, w, h);
      // 楼房：每栋自己的色调、檐口、成排的窗，一半的楼底层有条纹雨篷
      for (let x = -30 * u; x < w;) {
        const bw = r.range(190, 300) * u, bh = r.range(0.28, 0.46) * h, top = base - bh;
        g.fillStyle = r() < 0.5 ? P.mid : '#A29380';
        g.fillRect(x, top, bw, bh);
        g.fillStyle = P.dark;
        g.fillRect(x - 6 * u, top - 4 * u, bw + 12 * u, 14 * u);
        const cols = Math.max(2, Math.floor((bw - 30 * u) / (62 * u))), gap = (bw - cols * 34 * u) / (cols + 1);
        for (let k = 0, y = top + 40 * u; y < base - 150 * u; k++, y += 84 * u) for (let c = 0; c < cols; c++) {
          const wx = x + gap + c * (34 * u + gap);
          g.fillStyle = P.dark; g.fillRect(wx, y, 34 * u, 50 * u);
          g.fillStyle = 'rgba(234,224,204,0.35)'; g.fillRect(wx - 4 * u, y + 50 * u, 42 * u, 5 * u); g.fillRect(wx + 15 * u, y, 3 * u, 50 * u);
        }
        if (r() < 0.55) {
          for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? P.dark : P.paper; g.fillRect(x + 14 * u + (i * (bw - 28 * u)) / 8, base - 118 * u, (bw - 28 * u) / 8, 26 * u); }
          g.fillStyle = P.ink; g.fillRect(x + 22 * u, base - 92 * u, bw - 44 * u, 92 * u);
          g.fillStyle = 'rgba(234,224,204,0.25)'; g.fillRect(x + 32 * u, base - 82 * u, (bw - 64 * u) * 0.6, 60 * u);
        } else {
          g.fillStyle = P.ink; g.fillRect(x + bw * 0.4, base - 96 * u, 50 * u, 96 * u);
          g.fillStyle = P.dark; g.fillRect(x + 20 * u, base - 96 * u, 50 * u, 60 * u); g.fillRect(x + bw - 70 * u, base - 96 * u, 50 * u, 60 * u);
        }
        x += bw + r.range(0, 10) * u;
      }
      // 人行道、路面、轨道
      g.fillStyle = '#A29380'; g.fillRect(0, base, w, 0.04 * h);
      g.fillStyle = P.ink; g.fillRect(0, base + 0.04 * h, w, 6 * u);
      g.fillStyle = P.dark; g.fillRect(0, base + 0.04 * h + 6 * u, w, h);
      g.fillStyle = 'rgba(234,224,204,0.06)';
      for (let j = 0, y = base + 0.06 * h; y < h; j++, y += 30 * u) for (let x = (j % 2) * 50 * u; x < w; x += 100 * u) g.fillRect(x, y, 88 * u, 4 * u);
      g.strokeStyle = P.light;
      g.lineWidth = 5 * u;
      for (const y of [0.8, 0.86]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
      g.fillStyle = 'rgba(27,23,18,0.5)';
      for (let x = 10 * u; x < w; x += 64 * u) g.fillRect(x, h * 0.8 - 6 * u, 14 * u, h * 0.06 + 12 * u);
      g.strokeStyle = P.light;
      for (const y of [0.8, 0.86]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
      // 电线杆、横臂、架空线
      const wy = N.wireY(s);
      g.fillStyle = P.ink;
      for (let x = w * 0.12; x < w; x += w * 0.38) {
        g.fillRect(x, wy - 90 * u, 12 * u, h * 0.8 - wy + 90 * u);
        g.fillRect(x - 70 * u, wy - 18 * u, 152 * u, 8 * u);
        g.fillRect(x - 60 * u, wy - 60 * u, 132 * u, 6 * u);
        for (const dx of [-56, -24, 30, 62]) g.fillRect(x + dx * u, wy - 72 * u, 8 * u, 14 * u);
        g.fillRect(x - 14 * u, h * 0.8 - 30 * u, 40 * u, 30 * u);
      }
      g.strokeStyle = P.ink;
      g.lineWidth = 3 * u;
      g.beginPath(); g.moveTo(0, wy); g.lineTo(w, wy); g.stroke();
      g.lineWidth = 1.5 * u;
      g.beginPath(); g.moveTo(0, wy - 58 * u); g.lineTo(w, wy - 58 * u); g.stroke();
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 有轨电车（侧面，车头朝右）：弧顶、气窗、窗里的乘客、腰线、路牌、车灯、排障器、集电杆。(x, y) 为车身底边中点。 */
  N.tram = function (ctx, s, x, y, scale = 1) {
    const u = s.u * scale, w = 520 * u, h = 230 * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    // 集电杆
    ctx.strokeStyle = P.ink; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(30 * u, -h - 16 * u); ctx.lineTo(-90 * u, -h - 140 * u); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(-90 * u, -h - 140 * u, 8 * u, 0, TAU); ctx.fill();
    // 车顶：弧顶与气窗
    ctx.fillStyle = P.dark; ctx.strokeStyle = P.ink; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.roundRect(-w * 0.4, -h - 22 * u, w * 0.8, 30 * u, 10 * u); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.paper;
    for (let i = 0; i < 9; i++) ctx.fillRect(-w * 0.36 + i * w * 0.082, -h - 14 * u, w * 0.06, 9 * u);
    // 车身
    ctx.fillStyle = P.paper;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h * 0.84, [26 * u, 26 * u, 10 * u, 10 * u]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.mid;
    ctx.fillRect(-w / 2 + 2 * u, -h * 0.47, w - 4 * u, h * 0.3);
    ctx.fillStyle = P.dark;
    ctx.fillRect(-w / 2 + 2 * u, -h * 0.5, w - 4 * u, h * 0.05);
    ctx.fillRect(-w / 2 + 2 * u, -h * 0.25, w - 4 * u, h * 0.035);
    // 窗与乘客
    const pr = wk.rng(31);
    for (let i = 0; i < 6; i++) {
      const wx = -w / 2 + 34 * u + i * 78 * u;
      ctx.fillStyle = P.ink; ctx.fillRect(wx, -h * 0.9, 58 * u, h * 0.36);
      ctx.fillStyle = 'rgba(234,224,204,0.16)'; ctx.fillRect(wx + 4 * u, -h * 0.88, 50 * u, h * 0.1);
      if (pr() < 0.7) { ctx.fillStyle = P.mid; ctx.beginPath(); ctx.arc(wx + 29 * u + pr.range(-8, 8) * u, -h * 0.66, 13 * u, 0, TAU); ctx.fill(); ctx.fillRect(wx + 10 * u, -h * 0.61, 38 * u, h * 0.07); }
    }
    // 路牌、车灯
    ctx.fillStyle = P.ink; ctx.fillRect(-64 * u, -h * 0.43, 128 * u, h * 0.15);
    ctx.fillStyle = P.paper;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(26 * u), '700');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('１ 路', 0, -h * 0.35);
    ctx.fillStyle = P.white; ctx.strokeStyle = P.ink;
    ctx.beginPath(); ctx.arc(w / 2 - 20 * u, -h * 0.34, 12 * u, 0, TAU); ctx.fill(); ctx.stroke();
    // 底架、排障器、车轮
    ctx.fillStyle = P.ink;
    ctx.fillRect(-w * 0.44, -h * 0.17, w * 0.88, h * 0.07);
    ctx.beginPath(); ctx.moveTo(w / 2 - 6 * u, -h * 0.16); ctx.lineTo(w / 2 + 26 * u, -h * 0.02); ctx.lineTo(w / 2 - 30 * u, -h * 0.02); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w / 2 + 6 * u, -h * 0.16); ctx.lineTo(-w / 2 - 26 * u, -h * 0.02); ctx.lineTo(-w / 2 + 30 * u, -h * 0.02); ctx.closePath(); ctx.fill();
    for (const dx of [-0.3, 0.3]) {
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(dx * w, -h * 0.115, 27 * u, 0, TAU); ctx.fill();
      ctx.fillStyle = P.mid; ctx.beginPath(); ctx.arc(dx * w, -h * 0.115, 9 * u, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 彩旗：挂在架空线下面的一串三角小旗，随 t 轻摆。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number} t
   * @param {{y?:number, alpha?:number}} [o] y 为绳子两端的高度（默认架空线下方）
   */
  N.bunting = function (ctx, s, t, o = {}) {
    const u = s.u, y0 = o.y ?? N.wireY(s) + 4 * u, span = s.W * 0.38, n = 9;
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    for (let k = -1; k < 3; k++) {
      const x0 = s.W * 0.12 + 6 * u + k * span, at = (q) => [x0 + q * span, y0 + Math.sin(q * Math.PI) * 54 * u];
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2 * u;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const [x, y] = at(i / 24); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const [x, y] = at((i + 0.5) / n), sway = Math.sin(t * 3 + i * 0.9 + k) * 0.22;
        ctx.save();
        ctx.translate(x, y); ctx.rotate(sway);
        ctx.fillStyle = i % 2 ? P.paper : P.ink;
        ctx.beginPath(); ctx.moveTo(-16 * u, 0); ctx.lineTo(16 * u, 0); ctx.lineTo(0, 40 * u); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5 * u; ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  };

  /** 一个人的背影剪影：头、帽子（鸭舌帽、礼帽、发髻或光头）、斜肩与身体；wave 不为 null 时举手挥帽。 */
  function person(ctx, x, top, k, kind, wave, fill, rim) {
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(x - 9 * k, top + 40 * k);
      ctx.bezierCurveTo(x - 14 * k, top + 56 * k, x - 46 * k, top + 54 * k, x - 48 * k, top + 86 * k);
      ctx.lineTo(x - 48 * k, top + 420 * k); ctx.lineTo(x + 48 * k, top + 420 * k); ctx.lineTo(x + 48 * k, top + 86 * k);
      ctx.bezierCurveTo(x + 46 * k, top + 54 * k, x + 14 * k, top + 56 * k, x + 9 * k, top + 40 * k);
      ctx.closePath();
    };
    ctx.fillStyle = fill; ctx.strokeStyle = rim; ctx.lineWidth = 2.5 * k;
    if (wave !== null) {
      const sx = x + 40 * k, sy = top + 70 * k, ex = sx + Math.cos(wave) * 92 * k, ey = sy + Math.sin(wave) * 92 * k;
      ctx.lineCap = 'round';
      ctx.strokeStyle = rim; ctx.lineWidth = 21 * k; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = fill; ctx.lineWidth = 16 * k; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.save();
      ctx.translate(ex + Math.cos(wave) * 14 * k, ey + Math.sin(wave) * 14 * k); ctx.rotate(wave + Math.PI / 2);
      ctx.strokeStyle = rim; ctx.lineWidth = 2.5 * k;
      ctx.beginPath(); ctx.ellipse(0, 0, 30 * k, 8 * k, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -3 * k, 17 * k, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = rim; ctx.lineWidth = 2.5 * k;
    }
    body(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, top + 22 * k, 22 * k, 0, TAU); ctx.fill(); ctx.stroke();
    if (kind === 1) { // 鸭舌帽
      ctx.beginPath(); ctx.ellipse(x, top + 8 * k, 26 * k, 13 * k, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + 20 * k, top + 9 * k, 16 * k, 4 * k, 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else if (kind === 2 && wave === null) { // 礼帽
      ctx.beginPath(); ctx.ellipse(x, top + 6 * k, 34 * k, 7 * k, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(x - 19 * k, top - 20 * k, 38 * k, 26 * k, [9 * k, 9 * k, 0, 0]); ctx.fill(); ctx.stroke();
    } else if (kind === 3) { // 发髻
      ctx.beginPath(); ctx.arc(x, top - 2 * k, 11 * k, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }

  /**
   * 人群剪影：前后两排背影，各人帽子不同，随 t 起伏，约三分之一的人举手挥帽。人群只占画面下方三分之一。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number} t
   * @param {{y?:number, seed?:number}} [o] y 为人群的底边（默认画面底边）；往下移就是还没涌上来
   */
  N.crowd = function (ctx, s, t, o = {}) {
    const u = s.u, r = wk.rng(o.seed ?? 3), y0 = o.y ?? s.H;
    ctx.save();
    for (let row = 0; row < 2; row++) {
      const k = (row ? 1.3 : 1) * u, top0 = y0 - (row ? 170 : 250) * u, fill = row ? P.ink : '#2C251D', rim = row ? 'rgba(140,125,106,0.75)' : 'rgba(140,125,106,0.5)';
      for (let x = -30 * u + (row ? 40 * u : 0); x < s.W + 60 * u;) {
        const kind = Math.floor(r() * 4), waving = r() < 0.34, ph = r() * TAU, dh = r.range(-14, 14) * u;
        const bob = Math.sin(t * 5 + ph) * 5 * u;
        person(ctx, x, top0 + dh + bob, k, kind, waving ? -1.25 + Math.sin(t * 7 + ph) * 0.45 : null, fill, rim);
        x += r.range(98, 128) * k;
      }
    }
    ctx.restore();
  };

  /** 新闻片后期：褐色调、颗粒、划痕、闪烁、暗角。 */
  N.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.85, contrast: 1.15 });
    wk.post.grain(ctx, s, { amount: 0.28, size: 1.6 });
    wk.post.damage(ctx, s, { scratches: 1, dust: 3, alpha: 0.45 });
    wk.post.flicker(ctx, s, { amount: 0.05 });
    wk.post.vignette(ctx, s, { amount: 0.55 });
  };
})();
