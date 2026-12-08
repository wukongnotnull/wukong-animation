/* 晶体宝石 · 风格积木 —— 挂在 wk.gem 下。依赖 wk.gl（webgl）。
 * 晶体宝石的画面：深色天鹅绒背景前，一颗明亮式切割的宝石缓缓转动——冠部、台面、亭部的刻面各自反光，
 * 光在内部折返后从刻面射出，分成彩色的火彩；转到某个角度时，刻面闪出星芒。下方一圈淡淡的倒影。
 * 做法：宝石是许多平面相交得到的距离场；光线先打到表面，取反射，再折射进内部、行进到另一面射出，三种颜色用三个折射率。
 */
(function () {
  'use strict';
  const G = (wk.gem = {});

  /** 色板（STYLE.md「2. 色彩」）：tint 为宝石的颜色 */
  G.palette = { velvet: '#0B0A12', diamond: '#FFFFFF', sapphire: '#4F7BFF', ruby: '#FF3B5C', emerald: '#2FD39A', gold: '#E8C27A', text: '#E9E4F2' };
  const P = G.palette;

  // 明亮式切割的刻面法线与距离：台面 1 + 冠部 8 + 亭部 8，腰部用圆柱。
  const planes = [];
  planes.push([0, 1, 0, 0.36]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, c = 0.6, sn = Math.sqrt(1 - c * c); planes.push([Math.cos(a) * c, sn, Math.sin(a) * c, 0.78]); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2, c = 0.77, sn = Math.sqrt(1 - c * c); planes.push([Math.cos(a) * c, -sn, Math.sin(a) * c, 0.77]); }

  const FRAG = `
uniform vec4 u_pl[17];
uniform vec2 u_ang;
uniform vec3 u_tint;
uniform float u_dist;
uniform float u_light;
uniform float u_time;
float gem(vec3 p){
  float d = length(p.xz) - 1.0;
  for (int i = 0; i < 17; i++) d = max(d, dot(p, u_pl[i].xyz) - u_pl[i].w);
  return d;
}
float map(vec3 p){
  float cy = cos(u_ang.x), sy = sin(u_ang.x), cx = cos(u_ang.y), sx = sin(u_ang.y);
  p = vec3(p.x, cx * p.y + sx * p.z, -sx * p.y + cx * p.z);
  p = vec3(cy * p.x - sy * p.z, p.y, sy * p.x + cy * p.z);
  return gem(p);
}
vec3 nrm(vec3 p){ vec2 e = vec2(0.0015, 0.0); return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }
vec3 env(vec3 d){
  vec3 c = vec3(0.03, 0.028, 0.045) + vec3(0.22, 0.21, 0.28) * smoothstep(-0.2, 1.0, d.y);
  float a = atan(d.x, d.z) + u_light;
  float panels = smoothstep(0.55, 0.75, sin(a * 3.0)) * smoothstep(-0.1, 0.4, d.y);
  float top = smoothstep(0.85, 0.97, d.y);
  float rim = smoothstep(0.9, 0.99, sin(a * 5.0 + 1.0)) * smoothstep(0.3, 0.0, abs(d.y - 0.15));
  return c + vec3(1.0, 0.98, 0.95) * (panels * 2.4 + top * 1.8 + rim * 1.4);
}
vec3 inside(vec3 p, vec3 rd, float ior){
  vec3 d = refract(rd, nrm(p), 1.0 / ior);
  if (dot(d, d) < 0.01) d = reflect(rd, nrm(p));
  vec3 q = p - nrm(p) * 0.004;
  for (int b = 0; b < 3; b++) {
    float t = 0.01;
    for (int i = 0; i < 40; i++) { float h = -map(q + d * t); if (h < 0.0015) break; t += max(h, 0.004); }
    q += d * t;
    vec3 n = -nrm(q);
    vec3 o = refract(d, n, ior);
    if (dot(o, o) > 0.01) return env(o) * (b == 0 ? 1.1 : 0.95);
    d = reflect(d, n); q += d * 0.006;
  }
  return env(d) * 0.6;
}
void main(){
  vec2 uv = (v_uv - 0.5) * vec2(u_res.x / u_res.y, -1.0);
  vec3 ro = vec3(0.0, -0.22 * u_dist / 4.6, u_dist), rd = normalize(vec3(uv, -1.9));
  float t = 0.0, hit = 0.0;
  for (int i = 0; i < 80; i++) { float h = map(ro + rd * t); if (h < 0.0008) { hit = 1.0; break; } t += h; if (t > 20.0) break; }
  float vg = smoothstep(1.1, 0.1, length(uv));
  vec3 col = vec3(0.04, 0.035, 0.06) * vg;
  // 下方的倒影
  if (hit < 0.5 && rd.y < 0.0) {
    float tf = (-1.35 - ro.y) / rd.y; vec3 fp = ro + rd * tf;
    vec3 r2 = reflect(rd, vec3(0.0, 1.0, 0.0)); float t2 = 0.0, h2 = 0.0;
    for (int i = 0; i < 48; i++) { float h = map(fp + r2 * t2); if (h < 0.002) { h2 = 1.0; break; } t2 += h; if (t2 > 6.0) break; }
    if (h2 > 0.5) col += u_tint * 0.12 * smoothstep(2.5, 0.0, length(fp.xz));
  }
  if (hit > 0.5) {
    vec3 p = ro + rd * t, n = nrm(p);
    float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
    vec3 rf = env(reflect(rd, n));
    vec3 tr = vec3(inside(p, rd, 2.38).r, inside(p, rd, 2.42).g, inside(p, rd, 2.47).b);
    col = mix(tr * u_tint, rf, fr) ;
    col += pow(max(dot(reflect(rd, n), normalize(vec3(0.3, 0.8, 0.5))), 0.0), 200.0) * 2.0;
  }
  col = col / (1.0 + col * 0.35);
  gl_FragColor = vec4(pow(col, vec3(0.9)), 1.0);
}`;

  /**
   * 出片：画一帧宝石（铺满画面）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{yaw:number, tilt?:number, dist?:number, tint?:string, light?:number, t:number, quality?:number}} o
   *   yaw 绕竖轴转的角度；tilt 前倾（弧度，默认 0.35，能看到台面）；dist 相机距离（默认 4.6，越小越近）；light 灯光绕转的角度
   */
  G.render = function (ctx, s, o) {
    const q = o.quality ?? 0.5, fx = wk.gl.shader(FRAG, { width: s.W * q, height: s.H * q });
    const canvas = fx.render({ u_pl: planes, u_ang: [o.yaw, o.tilt ?? 0.35], u_tint: wk.gl.color(o.tint || P.diamond), u_dist: o.dist ?? 4.6, u_light: o.light ?? 0, u_time: o.t });
    ctx.drawImage(canvas, 0, 0, s.W, s.H);
  };

  /** 星芒：一个四角加两道细长光线的闪光，k 0..1 亮度。 */
  G.sparkle = function (ctx, x, y, r, k, color) {
    if (k <= 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
    g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color ? wk.c2d.rgba(color, k) : `rgba(255,255,255,${k})`;
    for (const [a, L, w] of [[0, 1, 0.05], [Math.PI / 2, 1, 0.05], [Math.PI / 4, 0.45, 0.035], [-Math.PI / 4, 0.45, 0.035]]) {
      ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-r * L, 0); ctx.quadraticCurveTo(0, -r * w, r * L, 0); ctx.quadraticCurveTo(0, r * w, -r * L, 0); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  };

  /** 一组闪烁的星芒：n 个点散在半径 R 的圆内（按 seed 固定），每个按自己的节奏闪。 */
  G.glints = function (ctx, cx, cy, R, t, o = {}) {
    const r = wk.rng(o.seed ?? 3), n = o.n ?? 6;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R, sp = r.range(1.2, 2.2), ph = r() * 10, k = Math.pow(Math.max(0, Math.sin(t * sp + ph)), 18) * (o.k ?? 1);
      G.sparkle(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, (o.size ?? 90) * r.range(0.6, 1.2), k, o.color);
    }
  };

  /** 文字：浅色细体字，淡入。 */
  G.title = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = wk.font(o.family || 'ZCOOL XiaoWei', Math.round(o.size), o.weight || ''); ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color || P.text;
    if (o.tracking) ctx.letterSpacing = `${o.tracking * o.size}px`;
    ctx.fillText(text, o.x, o.y);
    ctx.restore();
  };
})();
