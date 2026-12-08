/* 液态金属 · 风格积木 —— 挂在 wk.metal 下。依赖 wk.c2d（canvas2d）、wk.gl（webgl）。
 * 液态金属的画面：暗色影棚里几滴水银一样的金属——镜面映着上亮下暗的环境和两道彩色灯带，
 * 靠近就粘在一起、融成一团，还能流成字的形状；表面有细微的起伏，高光跟着流动。
 * 做法：每一滴是一个"球"，许多球的影响叠加成一张高度图，shader 按高度图的坡度去反射一个假想的环境。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const M = (wk.metal = {});

  /** 色板（STYLE.md「2. 色彩」）：tint 是金属的色调 */
  M.palette = { bg: '#0A0B10', chrome: '#FFFFFF', gold: '#FFD68A', rose: '#FFC2B0', cool: '#BFD8FF', text: '#C9CED8' };
  const P = M.palette;

  const FRAG = `
uniform vec3 u_ball[12];
uniform sampler2D u_mask;
uniform float u_maskAmt;
uniform vec3 u_view;
uniform float u_time;
uniform float u_px;
uniform vec3 u_tint;
{{noise}}
float field(vec2 p){
  float f = 0.0;
  for (int i = 0; i < 12; i++) { vec3 b = u_ball[i]; if (b.z > 0.0) { vec2 d = p - b.xy; float rr = b.z * b.z; f += 1.25 * rr / (dot(d, d) + 0.25 * rr); } }
  if (u_maskAmt > 0.0) f += 3.0 * u_maskAmt * texture2D(u_mask, clamp(p / u_res, 0.0, 1.0)).r;
  return f;
}
float height(vec2 p){ return sqrt(clamp(1.0 - 1.0 / max(field(p), 1e-3), 0.0, 1.0)); }
vec3 env(vec3 r){
  float up = -r.y + 0.4 * r.z;
  vec3 sky = mix(vec3(0.86, 0.9, 1.0), vec3(0.16, 0.22, 0.42), smoothstep(0.0, 0.9, up));
  vec3 gnd = mix(vec3(0.015, 0.016, 0.022), vec3(0.3, 0.26, 0.24), smoothstep(0.0, -0.9, up));
  vec3 c = mix(gnd, sky, smoothstep(-0.03, 0.03, up));
  float a = atan(r.x, r.z + 1e-4);
  c += vec3(1.0, 0.72, 0.4) * smoothstep(0.75, 0.95, sin(a * 2.0 + 1.0 + u_time * 0.15)) * smoothstep(-0.2, 0.5, up) * 0.55;
  c += vec3(0.4, 0.8, 1.0) * smoothstep(0.8, 0.97, sin(a * 2.0 - 1.4 - u_time * 0.1)) * smoothstep(-0.6, 0.2, -up) * 0.45;
  return c;
}
void main(){
  vec2 frag = v_uv * u_res;
  vec2 p = (frag - 0.5 * u_res) / u_view.z + u_view.xy;
  float f = field(p);
  vec2 q = (frag - 0.5 * u_res) / u_res.y;
  vec3 col = mix(vec3(0.085, 0.09, 0.12), vec3(0.02, 0.022, 0.03), smoothstep(0.1, 0.9, length(q)));
  col *= 1.0 - 0.6 * smoothstep(0.3, 1.0, f);
  if (f > 0.96) {
    float e = 1.5 / u_view.z;
    float hx = height(p + vec2(e, 0.0)) - height(p - vec2(e, 0.0));
    float hy = height(p + vec2(0.0, e)) - height(p - vec2(0.0, e));
    vec3 n = normalize(vec3(-hx, -hy, 2.0 * e / (150.0 * u_px)));
    vec2 w = p * 0.004 / u_px;
    n.xy += 0.05 * vec2(snoise(w + vec2(u_time * 0.2, 0.0)), snoise(w + vec2(7.3, -u_time * 0.2)));
    n = normalize(n);
    vec3 m = env(reflect(vec3(0.0, 0.0, -1.0), n)) * u_tint;
    m += pow(1.0 - n.z, 3.0) * 0.25;
    m += pow(max(dot(n, normalize(vec3(-0.4, -0.6, 0.7))), 0.0), 60.0) * 1.2;
    col = mix(col, m, smoothstep(0.97, 1.03, f));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

  /**
   * 字形（或任意图形）的模具：draw(g) 在一张与画面等大的黑底画布上用白色画出形状，随后被模糊成软边。
   * 结果按 key 缓存；金属会流进白色的地方。blur 为软边的宽度（像素）。
   */
  M.mold = function (s, key, draw, blur) {
    return wk.c2d.cached(`metal-mold:${key}:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const sharp = wk.c2d.offscreen(w, h);
      sharp.ctx.fillStyle = '#000'; sharp.ctx.fillRect(0, 0, w, h);
      sharp.ctx.fillStyle = '#fff'; draw(sharp.ctx);
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.filter = `blur(${Math.max(1, blur)}px)`; g.drawImage(sharp.canvas, 0, 0); g.filter = 'none';
    });
  };

  /** 文字模具：把一个词做成模具（思源黑体特粗）。 */
  M.textMold = function (s, text, o) {
    return M.mold(s, `text:${text}:${Math.round(o.size)}:${Math.round(o.x)}:${Math.round(o.y)}`, (g) => {
      g.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '900'); g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.tracking) g.letterSpacing = `${o.tracking * o.size}px`;
      g.fillText(text, o.x, o.y);
    }, o.blur ?? o.size * 0.035);
  };

  /**
   * 出片：画一帧液态金属（铺满画面）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{balls:number[][], t:number, view?:{cx:number,cy:number,zoom:number}, mold?:HTMLCanvasElement, moldAmount?:number, tint?:string}} o
   *   balls 每项 [x, y, r]（最多 12 滴，r ≤ 0 的不画）；moldAmount 0..1 金属流进模具的程度
   */
  M.render = function (ctx, s, o) {
    const fx = wk.gl.shader(FRAG, { width: s.W, height: s.H }), balls = [], v = o.view || { cx: s.W / 2, cy: s.H / 2, zoom: 1 };
    for (let i = 0; i < 12; i++) balls.push(o.balls[i] && o.balls[i][2] > 0 ? o.balls[i] : [0, 0, 0]);
    const u = { u_ball: balls, u_maskAmt: o.mold ? wk.clamp(o.moldAmount ?? 0) : 0, u_view: [v.cx, v.cy, v.zoom], u_time: o.t, u_px: s.u, u_tint: wk.gl.color(o.tint || P.chrome) };
    if (o.mold) u.u_mask = o.mold;
    ctx.drawImage(fx.render(u), 0, 0);
  };

  /** 小字：Inter 宽字距的浅灰字，淡入。 */
  M.caption = function (ctx, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = wk.font(o.family || 'Inter', Math.round(o.size), o.weight || '600'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color || P.text;
    ctx.letterSpacing = `${(o.tracking ?? 0.4) * o.size}px`;
    ctx.fillText(text, o.x, o.y);
    ctx.restore();
  };
})();
