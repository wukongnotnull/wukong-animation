/* 显微镜 · 风格积木 —— 挂在 wk.scope 下。依赖 wk.gl（webgl）。
 * 显微镜的画面：圆形的目镜视野，四周是黑的；视野里是染色的细胞——粉色的胞质、紫色的细胞核、细细的胞膜，
 * 在液体里微微漂动；对焦从模糊到清晰，倍率一档档放大；画面上有十字分划线、比例尺和倍率读数。
 * 做法：细胞由着色器按 Voronoi 网格生成（每个格子一个细胞，位置随时间轻微晃动），正在分裂的细胞单独画在上面；
 * 目镜遮罩、分划线、读数用 2D 画在最上层。长度都已乘 s.u；"样本坐标"与画面像素一致（zoom = 1 时）。
 */
(function () {
  'use strict';
  const S = (wk.scope = {});

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = { plasma: '#F3EEE6', cyto: '#EE9FBE', nucleus: '#6A3F98', membrane: '#B5487A', chroma: '#3B1F66', black: '#050506', reticle: '#1E1A22', label: '#F2EEE8', accent: '#FFCF4A' };
  const P = S.palette;

  const FRAG = `
uniform vec2 u_full;
uniform vec3 u_view;
uniform float u_time;
uniform float u_cell;
uniform vec3 u_div;
uniform float u_divk;
uniform vec3 u_cyto; uniform vec3 u_nuc; uniform vec3 u_mem; uniform vec3 u_plasma; uniform vec3 u_chr;
{{noise}}
vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
vec3 stain(float cellD, float nucD, float memW, vec2 q, float seed){
  // cellD、nucD：到胞膜、核膜的有符号距离（样本像素，负为内部）
  vec3 col = u_plasma;
  float grain = snoise(q * 0.08 + seed * 13.0) * 0.5 + snoise(q * 0.25 + seed) * 0.25;
  vec3 cy = u_cyto * (0.9 + 0.12 * grain + 0.06 * sin(seed * 40.0));
  col = mix(col, cy, smoothstep(1.5, -1.5, cellD));
  col = mix(col, u_mem, smoothstep(memW, 0.0, abs(cellD)) * 0.8);
  float chr = smoothstep(0.1, 0.5, snoise(q * 0.18 + seed * 7.0)) * 0.6;
  vec3 nu = mix(u_nuc, u_chr, chr);
  col = mix(col, nu, smoothstep(1.5, -1.5, nucD));
  return col;
}
void main(){
  vec2 frag = v_uv * u_full;
  vec2 q = (frag - 0.5 * u_full) / u_view.z + u_view.xy;
  vec2 g = q / u_cell, id0 = floor(g);
  float f1 = 9.0, f2 = 9.0; vec2 c1 = vec2(0.0), i1 = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 id = id0 + vec2(float(x), float(y)), h = h2(id);
    vec2 c = id + 0.5 + 0.28 * vec2(sin(h.x * 6.28 + u_time * 0.35), cos(h.y * 6.28 + u_time * 0.3));
    float d = length(g - c);
    if (d < f1) { f2 = f1; f1 = d; c1 = c; i1 = id; } else if (d < f2) f2 = d;
  }
  vec2 hh = h2(i1);
  float wob = 0.03 * snoise(g * 3.0 + hh * 9.0 + u_time * 0.2);
  float rc = (0.38 + 0.06 * hh.x) + wob;
  float edge = (f2 - f1) * 0.5;
  float cellD = max(f1 - rc, 0.05 - edge) * u_cell;
  vec2 no = 0.08 * (hh - 0.5);
  float nucD = (length(g - c1 - no) - (0.16 + 0.03 * hh.y) - wob * 0.6) * u_cell;
  // 分裂中的细胞附近不画普通细胞（按细胞中心整颗去掉，不切开）
  float keep = step(2.3, length(c1 * u_cell - u_div.xy) / u_div.z);
  if (u_div.z <= 0.0) keep = 1.0;
  cellD = mix(1e3, cellD, keep); nucD = mix(1e3, nucD, keep);
  vec3 col = stain(cellD, nucD, 2.2, q, hh.x);
  if (u_div.z > 0.0) {
    float sep = u_divk * 0.95 * u_div.z;
    vec2 ax = vec2(0.94, 0.34);
    vec2 a = u_div.xy + ax * sep, b = u_div.xy - ax * sep;
    float r = u_div.z * (1.0 - 0.22 * u_divk);
    float dd = smin(length(q - a), length(q - b), u_div.z * mix(1.4, 0.25, u_divk)) - r + 0.05 * u_div.z * snoise(q * 0.03 + u_time * 0.2);
    float nr = u_div.z * mix(0.42, 0.34, u_divk);
    float nd = min(length(q - a - ax * 0.15 * r), length(q - b + ax * 0.15 * r)) - nr;
    // 分裂中途：染色体排成一条线（中期）再分到两边
    float mid = smoothstep(0.0, 0.25, u_divk) * (1.0 - smoothstep(0.35, 0.6, u_divk));
    vec2 rel = q - u_div.xy; float along = dot(rel, ax), across = dot(rel, vec2(-ax.y, ax.x));
    float plate = abs(along) - u_div.z * 0.08 - 2.0 * snoise(vec2(across * 0.08, 3.0));
    plate = max(plate, abs(across) - u_div.z * 0.55);
    nd = mix(nd, plate, mid);
    vec3 dc = stain(dd, nd, 3.0, q, 0.71);
    col = mix(col, dc, smoothstep(2.0, -2.0, dd - 3.0));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

  /**
   * 样本：画一帧染色细胞（铺满画面，未加目镜遮罩）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{t:number, view?:{cx:number,cy:number,zoom:number}, cell?:number, div?:{x:number,y:number,r:number,k:number}, blur?:number, quality?:number}} o
   *   cell 细胞的平均间距（样本像素）；div 正在分裂的细胞（k 0..1 分裂进度）；blur 失焦的模糊半径（画面像素）
   */
  S.sample = function (ctx, s, o) {
    const q = o.quality ?? 0.5, fx = wk.gl.shader(FRAG, { width: s.W * q, height: s.H * q }), v = o.view || { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, d = o.div;
    const cv = fx.render({
      u_full: [s.W, s.H], u_view: [v.cx, v.cy, v.zoom], u_time: o.t, u_cell: o.cell ?? 110 * s.u,
      u_div: d ? [d.x, d.y, d.r] : [0, 0, 0], u_divk: d ? wk.clamp(d.k) : 0,
      u_cyto: wk.gl.color(P.cyto), u_nuc: wk.gl.color(P.nucleus), u_mem: wk.gl.color(P.membrane), u_plasma: wk.gl.color(P.plasma), u_chr: wk.gl.color(P.chroma),
    });
    ctx.save();
    if ((o.blur ?? 0) > 0.3) ctx.filter = `blur(${o.blur}px)`;
    ctx.drawImage(cv, 0, 0, s.W, s.H);
    ctx.restore();
  };

  /** 目镜遮罩：圆形视野外全黑，边缘一圈柔和的暗角与淡淡的彩边。r 为视野半径（画面像素）。 */
  S.eyepiece = function (ctx, s, r) {
    const cx = s.W / 2, cy = s.H / 2;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r);
    g.addColorStop(0, 'rgba(5,5,6,0)'); g.addColorStop(0.85, 'rgba(5,5,6,0.35)'); g.addColorStop(1, 'rgba(5,5,6,1)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r + 1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,160,255,0.18)'; ctx.lineWidth = 6 * s.u; ctx.beginPath(); ctx.arc(cx, cy, r * 0.965, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = P.black; ctx.beginPath(); ctx.rect(0, 0, s.W, s.H); ctx.arc(cx, cy, r, 0, Math.PI * 2, true); ctx.fill();
    ctx.restore();
  };

  /** 分划线：视野中的十字细线与刻度（随视野一起，不随样本移动）。 */
  S.reticle = function (ctx, s, r, alpha = 0.55) {
    const cx = s.W / 2, cy = s.H / 2, u = s.u;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = P.reticle; ctx.lineWidth = 1.6 * u;
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
    for (let i = -10; i <= 10; i++) { if (!i) continue; const L = i % 5 ? 8 : 16; ctx.beginPath(); ctx.moveTo(cx + i * r / 11, cy - L * u); ctx.lineTo(cx + i * r / 11, cy + L * u); ctx.moveTo(cx - L * u, cy + i * r / 11); ctx.lineTo(cx + L * u, cy + i * r / 11); ctx.stroke(); }
    ctx.restore();
  };

  /** 读数：视野外的左上倍率、右下比例尺（len 像素代表 label）。 */
  S.readout = function (ctx, s, o) {
    const u = s.u, a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = P.label; ctx.strokeStyle = P.label;
    ctx.font = wk.font('JetBrains Mono', Math.round(34 * u), '600'); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(o.mag, 90 * u, 90 * u);
    ctx.font = wk.font('JetBrains Mono', Math.round(20 * u), '500'); ctx.globalAlpha = a * 0.7;
    ctx.fillText(o.mode || 'BRIGHTFIELD · H&E', 90 * u, 132 * u);
    ctx.globalAlpha = a;
    const x1 = s.W - 90 * u, x0 = x1 - o.len, y = s.H - 90 * u;
    ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.moveTo(x0, y - 10 * u); ctx.lineTo(x0, y + 10 * u); ctx.moveTo(x1, y - 10 * u); ctx.lineTo(x1, y + 10 * u); ctx.stroke();
    ctx.font = wk.font('JetBrains Mono', Math.round(24 * u), '600'); ctx.textAlign = 'right'; ctx.fillText(o.label, x1, y - 30 * u);
    ctx.restore();
  };

  /** 标注：从样本里一点引出一条折线到文字（视野外的黑底上），k 画出进度。 */
  S.callout = function (ctx, s, from, to, text, k) {
    k = wk.clamp(k);
    if (k <= 0) return;
    const u = s.u;
    ctx.save(); ctx.strokeStyle = P.accent; ctx.fillStyle = P.accent; ctx.lineWidth = 2.5 * u;
    ctx.beginPath(); ctx.arc(from[0], from[1], 7 * u, 0, Math.PI * 2); ctx.stroke();
    const mx = to[0], my = to[1], q = Math.min(1, k * 1.5);
    ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(from[0] + (mx - from[0]) * q, from[1] + (my - from[1]) * q); ctx.stroke();
    if (k > 0.6) {
      ctx.globalAlpha = (k - 0.6) / 0.4;
      ctx.font = wk.font('Noto Sans SC', Math.round(30 * u), '500'); ctx.textBaseline = 'middle'; ctx.textAlign = mx > from[0] ? 'left' : 'right';
      ctx.fillText(text, mx + (mx > from[0] ? 14 : -14) * u, my);
    }
    ctx.restore();
  };

  /** 片名：视野下方黑底上的浅色字。 */
  S.title = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = o.color || P.label;
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '500'); ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
    if (o.tracking) ctx.letterSpacing = `${o.tracking * o.size}px`;
    ctx.fillText(text, o.x, o.y); ctx.restore();
  };
})();
