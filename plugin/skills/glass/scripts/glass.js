/* 玻璃折射 · 风格积木 —— 挂在 wk.glass 下。依赖 wk.c2d（canvas2d）、wk.gl（webgl）。
 * 玻璃的画面：一幅流动的彩色渐变底图加大字，上面放几块玻璃——圆形的透镜把字放大、边缘把光掰弯并分出彩边，
 * 磨砂的卡片把背后的东西化成柔光；每块玻璃有一道亮边、一道暗边和一片投影。
 * 做法：先把底图画在一张 2D 画布上，再交给 shader 按玻璃的形状去折射它。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const G = (wk.glass = {});

  /** 色板（STYLE.md「2. 色彩」） */
  G.palette = { bg: '#0B1030', indigo: '#5B5BFF', pink: '#FF4F9A', amber: '#FFB547', teal: '#22D3C5', violet: '#A855F7', white: '#FFFFFF' };
  const P = G.palette;

  const FRAG = `
uniform sampler2D u_scene;
uniform vec4 u_box[6];
uniform vec4 u_opt[6];
uniform vec4 u_tint[6];
uniform float u_px;
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 scene(vec2 p){ return texture2D(u_scene, clamp(p / u_res, 0.0, 1.0)).rgb; }
void main(){
  vec2 p = v_uv * u_res;
  vec3 col = scene(p);
  for (int i = 0; i < 6; i++) {
    vec4 b = u_box[i]; vec4 o = u_opt[i];
    if (b.z <= 0.0) continue;
    vec2 q = p - b.xy;
    float d = sdBox(q, b.zw, o.x);
    float ds = sdBox(q - vec2(0.0, 18.0 * u_px), b.zw, o.x);
    col *= 1.0 - 0.3 * smoothstep(36.0 * u_px, -6.0 * u_px, ds) * smoothstep(-1.0, 1.0, d);
    if (d > 1.0) continue;
    vec2 e = vec2(1.0, 0.0);
    vec2 n = normalize(vec2(sdBox(q + e.xy, b.zw, o.x) - sdBox(q - e.xy, b.zw, o.x), sdBox(q + e.yx, b.zw, o.x) - sdBox(q - e.yx, b.zw, o.x)) + 1e-5);
    float tt = clamp(-d / o.y, 0.0, 1.0);
    float slope = min((1.0 - tt) / sqrt(max(1.0 - (1.0 - tt) * (1.0 - tt), 0.02)), 3.0);
    vec2 off = -n * slope * o.z;
    vec3 g = vec3(0.0);
    if (o.w > 0.5) {
      float rot = hash(p) * 6.2831;
      for (int k = 0; k < 12; k++) {
        float a = float(k) * 2.399963 + rot;
        vec2 j = vec2(cos(a), sin(a)) * o.w * sqrt((float(k) + 0.5) / 12.0);
        g += vec3(scene(p + off * 0.88 + j).r, scene(p + off + j).g, scene(p + off * 1.12 + j).b);
      }
      g /= 12.0;
    } else {
      g = vec3(scene(p + off * 0.84).r, scene(p + off).g, scene(p + off * 1.16).b);
    }
    vec4 t = u_tint[i];
    g = mix(g, t.rgb, t.a) + 0.04;
    float rim = 1.0 - tt;
    vec2 L = normalize(vec2(-0.6, -0.8));
    g += pow(max(dot(n, L), 0.0), 2.0) * pow(rim, 3.0) * 0.6;
    g *= 1.0 - pow(max(dot(n, -L), 0.0), 2.0) * pow(rim, 2.0) * 0.4;
    g += 0.16 * smoothstep(2.0 * u_px + 1.0, 0.0, abs(d + 2.0 * u_px));
    col = mix(col, g, smoothstep(1.0, -1.0, d));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

  /** 新建一张与画面等大的底图画布：返回 { canvas, ctx }，在上面画要被折射的内容。 */
  G.layer = (s) => wk.c2d.offscreen(s.W, s.H);

  /** 流动的渐变底：深色底上几团缓慢漂移的彩色光。画在底图画布上。 */
  G.backdrop = function (g, s, t) {
    g.fillStyle = P.bg; g.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    const blobs = [[0.18, 0.28, 0.5, P.indigo], [0.82, 0.22, 0.46, P.pink], [0.72, 0.82, 0.5, P.amber], [0.22, 0.86, 0.42, P.teal], [0.5, 0.55, 0.3, P.violet]];
    g.save(); g.globalCompositeOperation = 'lighter';
    blobs.forEach(([x, y, r, c], i) => {
      const cx = (x + 0.06 * Math.sin(t * 0.4 + i * 1.7)) * s.W, cy = (y + 0.08 * Math.cos(t * 0.33 + i * 2.3)) * s.H, R = r * s.W;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
      gr.addColorStop(0, wk.c2d.rgba(c, 0.6)); gr.addColorStop(0.5, wk.c2d.rgba(c, 0.22)); gr.addColorStop(1, wk.c2d.rgba(c, 0));
      g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    });
    g.restore();
  };

  /** 细网格：给底图加一层淡淡的白线格，折射时能看出线被掰弯。 */
  G.grid = function (g, s, step, alpha = 0.1) {
    g.save(); g.strokeStyle = `rgba(255,255,255,${alpha})`; g.lineWidth = Math.max(1, 1.5 * s.u); g.beginPath();
    for (let x = 0; x <= s.W; x += step) { g.moveTo(x, 0); g.lineTo(x, s.H); }
    for (let y = 0; y <= s.H; y += step) { g.moveTo(0, y); g.lineTo(s.W, y); }
    g.stroke(); g.restore();
  };

  /** 文字：粗体字（中文思源黑体、英文 Inter）。画在底图上就会被折射，画在主画布上就浮在玻璃表面。 */
  G.text = function (g, text, o) {
    const a = o.alpha ?? 1;
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    g.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '900');
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillStyle = o.color || P.white;
    if (o.tracking) g.letterSpacing = `${o.tracking * o.size}px`;
    g.fillText(text, o.x, o.y);
    g.restore();
  };

  /** 透镜：圆形的凸玻璃，mag 为放大倍数。返回一块玻璃的描述。 */
  G.lens = (x, y, r, o = {}) => ({ x, y, w: r * 2, h: r * 2, r, bevel: r, power: r * (1 - 1 / (o.mag ?? 1.6)), frost: 0, tint: o.tint, tintAmount: o.tintAmount ?? 0.03 });

  /** 玻璃板：圆角矩形。frost 为磨砂半径（0 为透明），bevel 为边缘斜面的宽度，power 为边缘折射的强度。 */
  G.panel = (x, y, w, h, o = {}) => ({ x, y, w, h, r: o.r, bevel: o.bevel, power: o.power, frost: o.frost ?? 0, tint: o.tint, tintAmount: o.tintAmount ?? 0.1 });

  /** 取景换算：把按原始坐标描述的一块玻璃换成推拉之后的位置和大小（v 为 { cx, cy, zoom }）。 */
  G.project = function (sh, v, s) {
    const z = v.zoom, k = (n) => (n === undefined ? undefined : n * z);
    return { ...sh, x: (sh.x - v.cx) * z + s.W / 2, y: (sh.y - v.cy) * z + s.H / 2, w: sh.w * z, h: sh.h * z, r: k(sh.r), bevel: k(sh.bevel), power: k(sh.power), frost: k(sh.frost) };
  };

  /**
   * 出片：把底图按玻璃（最多 6 块，后面的压在前面的上面）折射后画到 ctx。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {HTMLCanvasElement} scene 底图画布
   * @param {{x:number,y:number,w:number,h:number,r?:number,bevel?:number,power?:number,frost?:number,tint?:string,tintAmount?:number}[]} shapes
   */
  G.render = function (ctx, s, scene, shapes) {
    const fx = wk.gl.shader(FRAG, { width: s.W, height: s.H }), box = [], opt = [], tint = [];
    for (let i = 0; i < 6; i++) {
      const sh = shapes[i];
      if (!sh || sh.w <= 1 || sh.h <= 1) { box.push([0, 0, 0, 0]); opt.push([0, 0, 0, 0]); tint.push([0, 0, 0, 0]); continue; }
      const hw = sh.w / 2, hh = sh.h / 2;
      box.push([sh.x, sh.y, hw, hh]);
      opt.push([Math.min(sh.r ?? 40 * s.u, hw, hh), sh.bevel ?? 22 * s.u, sh.power ?? 28 * s.u, sh.frost ?? 0]);
      tint.push([...wk.gl.color(sh.tint || P.white), sh.tintAmount ?? 0.06]);
    }
    ctx.drawImage(fx.render({ u_scene: scene, u_box: box, u_opt: opt, u_tint: tint, u_px: s.u }), 0, 0);
  };
})();
