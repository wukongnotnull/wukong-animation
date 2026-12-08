/* 光线行进抽象 · 风格积木 —— 挂在 wk.ray 下。依赖 wk.gl（webgl）。
 * 光线行进的画面：一个柔和的无限影棚（地面与背景连成一片），几个光滑的几何体——球、圆环、圆角方块——
 * 彼此靠近时像软糖一样平滑地融在一起，又分开；柔和的阴影、接触处的暗角、一圈边缘光，配色是低饱和的糖果色。
 * 做法：整幅画面由一个片元着色器光线行进距离场得到；几何体的位置、大小、融合程度都作为 uniform 由时间给出。
 */
(function () {
  'use strict';
  const R = (wk.ray = {});

  /** 色板（STYLE.md「2. 色彩」） */
  R.palette = { studio: '#EDE6F2', floor: '#E4DCEA', peach: '#FF9E80', lilac: '#A98BFF', mint: '#7FE0C4', butter: '#FFD66B', ink: '#2B2540' };
  const P = R.palette;

  const FRAG = `
uniform vec3 u_cam;
uniform vec3 u_look;
uniform float u_fov;
uniform vec4 u_sph[4];
uniform vec4 u_tor;
uniform vec4 u_tora;
uniform vec4 u_box;
uniform vec4 u_boxa;
uniform float u_k;
uniform vec3 u_c0; uniform vec3 u_c1; uniform vec3 u_c2; uniform vec3 u_c3; uniform vec3 u_ct; uniform vec3 u_cb;
uniform vec3 u_studio;
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
// 返回 (距离, 颜色混合权重用的材质 id 连续值)
vec4 objs(vec3 p){
  float d = 1e5; vec3 col = vec3(0.0); float wsum = 0.0;
  vec3 cs[4]; cs[0] = u_c0; cs[1] = u_c1; cs[2] = u_c2; cs[3] = u_c3;
  for (int i = 0; i < 4; i++) {
    vec4 s = u_sph[i]; if (s.w <= 0.0) continue;
    float di = length(p - s.xyz) - s.w;
    float w = exp(-max(di, 0.0) * 6.0); col += cs[i] * w; wsum += w;
    d = smin(d, di, u_k);
  }
  if (u_tor.w > 0.0) {
    vec3 q = p - u_tor.xyz; q.yz = rot(u_tora.x) * q.yz; q.xy = rot(u_tora.y) * q.xy;
    float di = sdTorus(q, vec2(u_tor.w, u_tora.z));
    float w = exp(-max(di, 0.0) * 6.0); col += u_ct * w; wsum += w;
    d = smin(d, di, u_k);
  }
  if (u_box.w > 0.0) {
    vec3 q = p - u_box.xyz; q.xz = rot(u_boxa.x) * q.xz; q.xy = rot(u_boxa.y) * q.xy;
    float di = sdRBox(q, vec3(u_box.w), u_box.w * 0.3);
    float w = exp(-max(di, 0.0) * 6.0); col += u_cb * w; wsum += w;
    d = smin(d, di, u_k);
  }
  return vec4(d, col / max(wsum, 1e-4));
}
float map(vec3 p){ return min(objs(p).x, p.y + 1.0); }
vec3 normal(vec3 p){ vec2 e = vec2(0.002, 0.0); return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }
float shadow(vec3 ro, vec3 rd){ float r = 1.0, t = 0.03; for (int i = 0; i < 32; i++) { float h = map(ro + rd * t); r = min(r, 10.0 * h / t); t += clamp(h, 0.02, 0.25); if (r < 0.001 || t > 6.0) break; } return clamp(r, 0.0, 1.0); }
float ao(vec3 p, vec3 n){ float o = 0.0, s = 1.0; for (int i = 1; i <= 5; i++) { float h = 0.04 * float(i); o += (h - map(p + n * h)) * s; s *= 0.7; } return clamp(1.0 - 2.5 * o, 0.0, 1.0); }
void main(){
  vec2 q = (v_uv - 0.5) * vec2(u_res.x / u_res.y, -1.0);
  vec3 f = normalize(u_look - u_cam), r = normalize(cross(f, vec3(0.0, 1.0, 0.0))), u = cross(r, f);
  vec3 rd = normalize(f * u_fov + q.x * r + q.y * u), ro = u_cam;
  float t = 0.0, hit = 0.0;
  for (int i = 0; i < 90; i++) { float h = map(ro + rd * t); if (h < 0.001) { hit = 1.0; break; } t += h; if (t > 30.0) break; }
  vec3 bg = mix(u_studio, u_studio * 0.82, clamp(-q.y * 0.6 + 0.3, 0.0, 1.0));
  vec3 col = bg;
  if (hit > 0.5) {
    vec3 p = ro + rd * t, n = normal(p), L = normalize(vec3(-0.5, 0.9, 0.4));
    vec4 o = objs(p);
    bool isFloor = p.y + 1.0 < o.x;
    vec3 alb = isFloor ? u_studio * 0.7 : o.yzw;
    float sh = shadow(p + n * 0.01, L), oc = ao(p, n);
    float dif = max(dot(n, L), 0.0);
    vec3 lin = vec3(1.0, 0.97, 0.94) * dif * (0.35 + 0.65 * sh) * 1.05 + vec3(0.62, 0.66, 0.8) * (0.5 + 0.5 * n.y) * 0.55 * oc;
    col = alb * lin;
    if (!isFloor) {
      col += pow(max(dot(reflect(rd, n), L), 0.0), 32.0) * 0.35 * sh;
      col += alb * pow(1.0 - max(dot(-rd, n), 0.0), 3.0) * 0.45;
    }
    col = mix(col, bg, smoothstep(8.0, 22.0, t));
  }
  col = pow(col, vec3(0.92));
  gl_FragColor = vec4(col, 1.0);
}`;

  /**
   * 出片：画一帧光线行进场景（铺满画面）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{cam:number[], look:number[], fov?:number, spheres?:number[][], torus?:{pos:number[], R:number, r:number, rx?:number, rz?:number}, box?:{pos:number[], size:number, ry?:number, rz?:number}, blend?:number, colors?:string[], quality?:number}} o
   *   spheres 每项 [x, y, z, 半径]（最多 4 个，地面在 y = -1）；blend 为平滑融合的距离（0.05 硬接、0.6 很软）；colors 依次给 4 个球、圆环、方块
   */
  R.render = function (ctx, s, o) {
    const q = o.quality ?? 0.5, fx = wk.gl.shader(FRAG, { width: s.W * q, height: s.H * q }), sph = [], c = o.colors || [P.peach, P.lilac, P.mint, P.butter, P.lilac, P.mint];
    for (let i = 0; i < 4; i++) sph.push(o.spheres && o.spheres[i] && o.spheres[i][3] > 0 ? o.spheres[i] : [0, 0, 0, 0]);
    const tr = o.torus, bx = o.box;
    ctx.drawImage(fx.render({
      u_cam: o.cam, u_look: o.look, u_fov: o.fov ?? 1.8, u_sph: sph,
      u_tor: tr && tr.R > 0 ? [...tr.pos, tr.R] : [0, 0, 0, 0], u_tora: tr ? [tr.rx ?? 0, tr.rz ?? 0, tr.r, 0] : [0, 0, 0, 0],
      u_box: bx && bx.size > 0 ? [...bx.pos, bx.size] : [0, 0, 0, 0], u_boxa: bx ? [bx.ry ?? 0, bx.rz ?? 0, 0, 0] : [0, 0, 0, 0],
      u_k: o.blend ?? 0.35, u_c0: wk.gl.color(c[0]), u_c1: wk.gl.color(c[1]), u_c2: wk.gl.color(c[2]), u_c3: wk.gl.color(c[3]), u_ct: wk.gl.color(c[4]), u_cb: wk.gl.color(c[5]),
      u_studio: wk.gl.color(P.studio),
    }), 0, 0, s.W, s.H);
  };

  /** 绕 look 点转一圈的相机位置：angle 弧度、dist 距离、h 高度。 */
  R.orbit = (look, angle, dist, h) => [look[0] + Math.sin(angle) * dist, look[1] + h, look[2] + Math.cos(angle) * dist];

  /** 标题：深色细体字，淡入上浮。 */
  R.title = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '300'); ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color || P.ink;
    if (o.tracking) ctx.letterSpacing = `${o.tracking * o.size}px`;
    ctx.fillText(text, o.x, o.y + (1 - a) * 16);
    ctx.restore();
  };
})();
