// Animated aurora background. Plain WebGL, no library.
// Host: <div class="gl-bg">. Colours come from the --gl1/--gl2/--gl3 custom properties.
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uPointer; uniform float uScroll;
uniform vec3 uA, uB, uC, uBg;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  p += uPointer * .06; p.y += uScroll * .25;
  float t = uTime * .045;
  vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 4.2));
  vec2 r = vec2(fbm(p * 1.1 + q * 1.9 + vec2(1.7, 9.2) + t * 1.4), fbm(p * 1.1 + q * 1.9 + vec2(8.3, 2.8) - t));
  float f = fbm(p * 1.2 + r * 2.2);
  vec3 col = uBg;
  col = mix(col, uA, smoothstep(.25, .95, f) * .75);
  col = mix(col, uB, smoothstep(.35, 1., r.x * f * 1.9) * .7);
  col = mix(col, uC, smoothstep(.45, 1., r.y * q.x * 2.1) * .55);
  // light ribbons
  float rib = abs(sin((p.y + f * .9 + r.x * .5) * 5.5 + t * 3.));
  col += mix(uA, uB, uv.x) * pow(1. - rib, 14.) * .22;
  // keep the text side dark and fade the edges
  col *= mix(.42, 1., smoothstep(.0, .75, uv.x + f * .25));
  col *= 1. - .55 * dot(p * .8, p * .8);
  col = mix(uBg, col, smoothstep(0., .3, uv.y));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - .5) * .028;
  gl_FragColor = vec4(max(col, 0.), 1.);
}`;

const hex = (v, fb) => {
  const m = /^#?([0-9a-f]{6})$/i.exec((v || '').trim());
  const n = parseInt(m ? m[1] : fb, 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
};

export default function initHero(host) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // draw one still frame instead of animating
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const cs = getComputedStyle(host);
  gl.uniform3fv(U('uA'), hex(cs.getPropertyValue('--gl1'), '5b46ff'));
  gl.uniform3fv(U('uB'), hex(cs.getPropertyValue('--gl2'), 'ff4d2e'));
  gl.uniform3fv(U('uC'), hex(cs.getPropertyValue('--gl3'), '12b5c9'));
  gl.uniform3fv(U('uBg'), hex(cs.getPropertyValue('--bg'), '06070b'));
  const uRes = U('uRes'), uTime = U('uTime'), uPointer = U('uPointer'), uScroll = U('uScroll');

  host.append(canvas);
  const SCALE = 0.6; // the image is soft by nature, so render below native resolution
  const resize = () => {
    const d = Math.min(devicePixelRatio || 1, 2) * SCALE;
    const w = Math.max(2, Math.round(host.clientWidth * d)), h = Math.max(2, Math.round(host.clientHeight * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(uRes, w, h); if (still) kick(); }
  };
  const target = [0, 0], ptr = [0, 0];
  if (!still) addEventListener('pointermove', (e) => { target[0] = e.clientX / innerWidth - .5; target[1] = .5 - e.clientY / innerHeight; }, { passive: true });

  let visible = true, raf = 0, lost = false;
  const t0 = performance.now();
  const frame = (now) => {
    raf = 0;
    if (!visible || document.hidden || lost) return;
    ptr[0] += (target[0] - ptr[0]) * .04; ptr[1] += (target[1] - ptr[1]) * .04;
    gl.uniform1f(uTime, (now - t0) / 1000 + 20);
    gl.uniform2f(uPointer, ptr[0], ptr[1]);
    gl.uniform1f(uScroll, Math.min(scrollY / Math.max(innerHeight, 1), 2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still) raf = requestAnimationFrame(frame);
  };
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new ResizeObserver(resize).observe(host);
  resize();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; host.classList.remove('on'); });
  kick();
  requestAnimationFrame(() => host.classList.add('on'));
}
