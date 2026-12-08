/* 安检 X 光 · 风格积木 —— 挂在 wk.xray 下。依赖 wk.c2d（canvas2d）、wk.gl（webgl）。
 * 安检 X 光的画面：白底上，行李箱像被透视——有机物（衣服、食物、液体）是橙色，混合物（电子产品的外壳）是绿色，
 * 金属是蓝色，越厚越暗，重叠的地方颜色更深；图像随传送带从右边扫进来；屏幕四周是安检机的界面，
 * 可疑物品被黄框圈出并写上提示。
 * 做法：在两张 2D 画布上分别画"厚度"（叠加）和"材质"（取最大），着色器按透射率与材质上色。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const X = (wk.xray = {});

  /** 色板（STYLE.md「2. 色彩」） */
  X.palette = { bg: '#F7F8FA', organic: '#FF8C1F', mixed: '#3FBF4A', metal: '#2F5BF2', ui: '#1C2430', uiDim: '#8A94A3', panel: '#E9EDF2', alert: '#FFC400', ok: '#18A957' };
  const P = X.palette;
  /** 材质：有机 0、混合 0.5、金属 1。 */
  X.ORG = 0; X.MIX = 0.5; X.MET = 1;

  const FRAG = `
uniform sampler2D u_dens;
uniform sampler2D u_mat;
uniform float u_scan;
uniform float u_time;
uniform vec3 u_org; uniform vec3 u_mix; uniform vec3 u_met; uniform vec3 u_bg;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 col = u_bg * (0.985 + 0.015 * hash(floor(v_uv * u_res)));
  if (v_uv.x < u_scan) {
    vec2 px = 1.6 / u_res;
    float d = texture2D(u_dens, v_uv).r * 4.0;
    float dn = (texture2D(u_dens, v_uv + vec2(px.x, 0.0)).r + texture2D(u_dens, v_uv - vec2(px.x, 0.0)).r + texture2D(u_dens, v_uv + vec2(0.0, px.y)).r + texture2D(u_dens, v_uv - vec2(0.0, px.y)).r) * 1.0; // 四邻之和 × 4 / 4
    float edge = abs(d - dn);
    float grain = hash(floor(v_uv * u_res * 0.5)) - 0.5;
    d = max(d * (0.92 + 0.16 * grain) + edge * 0.9, 0.0);
    float m = texture2D(u_mat, v_uv).r;
    float T = exp(-d * 1.5);
    vec3 hue = m < 0.5 ? mix(u_org, u_mix, m * 2.0) : mix(u_mix, u_met, (m - 0.5) * 2.0);
    vec3 c = mix(vec3(1.0), hue, smoothstep(0.02, 0.35, 1.0 - T));
    c *= 0.18 + 0.82 * pow(T, 0.7);
    col = mix(col, c, smoothstep(0.0, 0.02, d));
  }
  float line = smoothstep(2.0, 0.0, abs(v_uv.x - u_scan) * u_res.x) * step(u_scan, 0.999);
  col = mix(col, vec3(0.55, 0.6, 0.68), line * 0.6);
  gl_FragColor = vec4(col, 1.0);
}`;

  /** 新建一对画布：{ dens, mat }，各有 canvas/ctx；在上面用 X.part 作画。 */
  X.layers = function (s) {
    const dens = wk.c2d.offscreen(s.W, s.H), mat = wk.c2d.offscreen(s.W, s.H);
    dens.ctx.fillStyle = '#000'; dens.ctx.fillRect(0, 0, s.W, s.H); mat.ctx.fillStyle = '#000'; mat.ctx.fillRect(0, 0, s.W, s.H);
    dens.ctx.globalCompositeOperation = 'lighter'; mat.ctx.globalCompositeOperation = 'lighten';
    return { dens, mat, both: [dens.ctx, mat.ctx] };
  };

  /**
   * 画一个部件：path(g) 在两张画布上各描一次路径；d 为厚度（0..4，叠加），m 为材质（0 有机、0.5 混合、1 金属）。
   * stroke 给出线宽时描边，否则填充。
   */
  X.part = function (L, path, d, m, stroke) {
    const dv = Math.round(Math.min(255, d * 64)), mv = Math.round(m * 255);
    const go = (g, col) => { g.beginPath(); path(g); if (stroke) { g.strokeStyle = col; g.lineWidth = stroke; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); } else { g.fillStyle = col; g.fill(); } };
    go(L.dens.ctx, `rgb(${dv},0,0)`); go(L.mat.ctx, `rgb(${mv},0,0)`);
  };

  /** 两张画布同时做同一个变换（平移、缩放、旋转），f 里作画。 */
  X.with = function (L, tf, f) { for (const g of L.both) { g.save(); tf(g); } f(); for (const g of L.both) g.restore(); };

  /**
   * 出片：把两张画布上色后画到 ctx。scan 0..1 为已经扫过的部分（从左边算起），1 为全部显示。
   */
  X.render = function (ctx, s, L, o = {}) {
    const fx = wk.gl.shader(FRAG, { width: s.W, height: s.H });
    ctx.drawImage(fx.render({ u_dens: L.dens.canvas, u_mat: L.mat.canvas, u_scan: o.scan ?? 1, u_time: o.t ?? 0, u_org: wk.gl.color(P.organic), u_mix: wk.gl.color(P.mixed), u_met: wk.gl.color(P.metal), u_bg: wk.gl.color(P.bg) }), 0, 0);
  };

  /**
   * 一只装满东西的行李箱（局部坐标，箱子中心在原点，宽 w、高 h）。内容固定，用于示范与复用；o.bottle 为那瓶水还剩多少（0 为已取出）。
   * 返回各物品的局部中心，方便圈框与推近：{ laptop, bottle, keys, umbrella, shoes }。
   */
  X.suitcase = function (L, w, h, u, o = {}) {
    const r = (x, y, ww, hh, rr) => (g) => g.roundRect(x, y, ww, hh, rr);
    const circ = (x, y, rr) => (g) => g.arc(x, y, rr, 0, Math.PI * 2);
    const line = (pts) => (g) => { g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); };
    // 箱体与拉杆
    X.part(L, r(-w / 2, -h / 2, w, h, 40 * u), 0.05, X.ORG);
    X.part(L, r(-w / 2, -h / 2, w, h, 40 * u), 0.3, X.ORG, 10 * u);
    for (const yy of [-0.32, 0.32]) X.part(L, line([[-w / 2 + 30 * u, yy * h], [w / 2 - 30 * u, yy * h]]), 0.7, X.MET, 9 * u);
    X.part(L, line([[-w / 2 + 12 * u, -h / 2 + 50 * u], [-w / 2 + 12 * u, h / 2 - 50 * u]]), 0.5, X.MET, 4 * u);
    for (const [x, y] of [[-w / 2 + 30, -h / 2 + 30], [w / 2 - 30, -h / 2 + 30], [-w / 2 + 30, h / 2 - 30], [w / 2 - 30, h / 2 - 30]]) X.part(L, circ(x * (x < 0 ? 1 : 1), y, 18 * u), 0.9, X.MET);
    // 衣服
    X.part(L, r(-0.46 * w, -0.4 * h, 0.4 * w, 0.8 * h, 24 * u), 0.18, X.ORG);
    for (let i = 1; i < 5; i++) X.part(L, line([[-0.46 * w, -0.4 * h + i * 0.16 * h], [-0.06 * w, -0.4 * h + i * 0.16 * h + 6 * u]]), 0.12, X.ORG, 10 * u);
    // 笔记本电脑与电池
    const lx = 0.14 * w, ly = -0.18 * h;
    X.part(L, r(lx - 0.17 * w, ly - 0.17 * h, 0.34 * w, 0.32 * h, 12 * u), 0.32, X.MIX);
    X.part(L, r(lx - 0.15 * w, ly + 0.08 * h, 0.3 * w, 0.05 * h, 6 * u), 0.9, X.MET);
    for (let i = 0; i < 4; i++) X.part(L, r(lx - 0.14 * w + i * 0.072 * w, ly + 0.085 * h, 0.06 * w, 0.04 * h, 4 * u), 0.8, X.MET);
    X.part(L, r(lx - 0.09 * w, ly - 0.1 * h, 0.12 * w, 0.1 * h, 4 * u), 0.35, X.MIX);
    // 雨伞
    const ux0 = -0.42 * w, ux1 = 0.4 * w, uy = 0.32 * h;
    X.part(L, line([[ux0, uy], [ux1, uy]]), 0.9, X.MET, 7 * u);
    X.part(L, (g) => { g.moveTo(ux0 + 80 * u, uy - 28 * u); g.lineTo(ux1 - 40 * u, uy - 10 * u); g.lineTo(ux1 - 40 * u, uy + 10 * u); g.lineTo(ux0 + 80 * u, uy + 28 * u); g.closePath(); }, 0.3, X.ORG);
    for (let i = 0; i < 6; i++) X.part(L, line([[ux0 + 90 * u + i * 0.13 * w, uy - 24 * u + i * 2.8 * u], [ux1 - 50 * u, uy]]), 0.4, X.MET, 2.5 * u);
    X.part(L, (g) => g.arc(ux0 - 6 * u, uy - 26 * u, 26 * u, Math.PI * 0.5, Math.PI * 1.6), 0.6, X.ORG, 14 * u);
    // 鞋
    const sx = 0.31 * w, sy = 0.08 * h;
    for (const dy of [-0.07, 0.07]) {
      X.part(L, (g) => g.ellipse(sx, sy + dy * h, 0.12 * w, 0.055 * h, 0, 0, Math.PI * 2), 0.6, X.ORG);
      for (let i = 0; i < 4; i++) X.part(L, circ(sx - 0.03 * w + i * 0.025 * w, sy + dy * h - 0.02 * h, 3.5 * u), 0.8, X.MET);
    }
    // 钥匙与硬币
    const kx = -0.02 * w, ky = 0.14 * h;
    X.part(L, circ(kx, ky, 18 * u), 0.8, X.MET, 5 * u);
    X.part(L, (g) => { g.moveTo(kx + 14 * u, ky + 6 * u); g.lineTo(kx + 74 * u, ky + 22 * u); g.lineTo(kx + 70 * u, ky + 34 * u); g.lineTo(kx + 62 * u, ky + 30 * u); g.lineTo(kx + 58 * u, ky + 38 * u); g.lineTo(kx + 10 * u, ky + 18 * u); g.closePath(); }, 1.3, X.MET);
    X.part(L, (g) => { g.moveTo(kx - 10 * u, ky + 14 * u); g.lineTo(kx - 30 * u, ky + 72 * u); g.lineTo(kx - 18 * u, ky + 76 * u); g.lineTo(kx - 8 * u, ky + 58 * u); g.lineTo(kx + 2 * u, ky + 22 * u); g.closePath(); }, 1.3, X.MET);
    for (const [cx, cy] of [[-0.12, 0.05], [-0.1, 0.07], [-0.135, 0.09]]) X.part(L, circ(cx * w, cy * h, 15 * u), 1.0, X.MET);
    // 一瓶水（o.bottle 0..1：1 在箱里，0 已取出）
    const bx = -0.25 * w, by = -0.08 * h;
    const keep = o.bottle ?? 1;
    if (keep > 0) X.part(L, r(bx - 0.035 * w, by - 0.16 * h, 0.07 * w, 0.32 * h, 16 * u), 0.9 * keep, X.ORG);
    if (keep > 0) X.part(L, r(bx - 0.018 * w, by - 0.21 * h, 0.036 * w, 0.06 * h, 6 * u), 0.7 * keep, X.ORG);
    return { laptop: [lx, ly], bottle: [bx, by], keys: [kx + 20 * u, ky + 30 * u], umbrella: [0, uy], shoes: [sx, sy] };
  };

  /** 传送带滚筒：箱子下方一排淡淡的圆柱（混合物）。 */
  X.belt = function (L, s, y, offset) {
    const u = s.u;
    for (let x = ((-offset % (80 * u)) + 80 * u) % (80 * u) - 80 * u; x < s.W + 80 * u; x += 80 * u) X.part(L, (g) => g.roundRect(x, y, 30 * u, 0.6 * s.H, 8 * u), 0.035, X.MIX);
  };

  /** 机器界面：顶栏、右侧工具栏、底部状态栏。 */
  X.ui = function (ctx, s, o) {
    const u = s.u;
    ctx.save();
    ctx.fillStyle = P.ui; ctx.fillRect(0, 0, s.W, 64 * u); ctx.fillRect(0, s.H - 52 * u, s.W, 52 * u);
    ctx.fillStyle = '#fff'; ctx.font = wk.font('JetBrains Mono', Math.round(24 * u), '700'); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText('X-RAY   CHANNEL 03', 30 * u, 32 * u);
    ctx.textAlign = 'right'; ctx.fillText(o.bag, s.W - 30 * u, 32 * u);
    ctx.font = wk.font('JetBrains Mono', Math.round(20 * u), '500'); ctx.fillStyle = '#C7CED8'; ctx.textAlign = 'left';
    ctx.fillText(o.status, 30 * u, s.H - 26 * u);
    ctx.textAlign = 'right'; ctx.fillText(o.time, s.W - 30 * u, s.H - 26 * u);
    const tools = ['彩色', '有机', '无机', '增强', '反色'];
    tools.forEach((t, i) => {
      const x = s.W - 110 * u, y = 120 * u + i * 86 * u, on = i === (o.tool ?? 0);
      ctx.fillStyle = on ? P.ui : P.panel; ctx.strokeStyle = P.ui; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.roundRect(x, y, 80 * u, 66 * u, 10 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = on ? '#fff' : P.ui; ctx.font = wk.font('Noto Sans SC', Math.round(22 * u), '600'); ctx.textAlign = 'center'; ctx.fillText(t, x + 40 * u, y + 33 * u);
    });
    ctx.restore();
  };

  /** 告警框：黄色虚线框加标签（像机器自动识别的提示），k 0..1 出现。 */
  X.alert = function (ctx, s, x, y, w, h, label, k) {
    k = wk.clamp(k);
    if (k <= 0) return;
    const u = s.u, blink = 0.75 + 0.25 * Math.sign(Math.sin(s.gt * 8));
    ctx.save(); ctx.globalAlpha = k * blink; ctx.strokeStyle = P.alert; ctx.lineWidth = 5 * u; ctx.setLineDash([16 * u, 10 * u]);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h); ctx.setLineDash([]);
    ctx.font = wk.font('Noto Sans SC', Math.round(28 * u), '700'); const tw = ctx.measureText(label).width + 30 * u;
    ctx.fillStyle = P.alert; ctx.fillRect(x - w / 2, y - h / 2 - 48 * u, tw, 44 * u);
    ctx.fillStyle = P.ui; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, x - w / 2 + 15 * u, y - h / 2 - 26 * u);
    ctx.restore();
  };

  /** 片名：深色粗体字，放在白底上。 */
  X.title = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = o.color || P.ui;
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '800'); ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
    if (o.tracking) ctx.letterSpacing = `${o.tracking * o.size}px`;
    ctx.fillText(text, o.x, o.y); ctx.restore();
  };
})();
