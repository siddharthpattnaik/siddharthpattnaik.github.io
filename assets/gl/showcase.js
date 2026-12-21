// 3D showcase of store screenshots (Three.js).
// Host: <div class="showcase" data-layout="trio|fan" data-a="url,url" data-b="..." data-c="...">
// Each data-* list is one floating card that cross-fades through its screenshots.
import * as THREE from '../vendor/three.module.min.js';

// x, y, z, rotationY, rotationZ, height (world units), bob phase
const LAYOUTS = {
  trio: [ // one landscape card behind, two portrait cards in front
    { key: 'a', x: 0.05, y: 0.28, z: -0.6, ry: -0.2, rz: 0, h: 2.35, ph: 0 },
    { key: 'b', x: -1.85, y: -0.42, z: 0.75, ry: 0.36, rz: -0.03, h: 2.5, ph: 2.1 },
    { key: 'c', x: 1.7, y: -0.55, z: 0.95, ry: -0.42, rz: 0.03, h: 2.15, ph: 4.2 },
  ],
  fan: [ // three portrait cards
    { key: 'a', x: 0, y: 0, z: 0.7, ry: 0, rz: 0, h: 3.5, ph: 0 },
    { key: 'b', x: -1.75, y: -0.1, z: -0.25, ry: 0.5, rz: 0.05, h: 3.0, ph: 2.1 },
    { key: 'c', x: 1.75, y: -0.1, z: -0.25, ry: -0.5, rz: -0.05, h: 3.0, ph: 4.2 },
  ],
};

const CARD_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const CARD_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA, uB; uniform float uMix, uAspect, uRadius, uSheen, uFade;
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 p = (vUv - .5) * vec2(uAspect, 1.);
  float d = box(p, vec2(uAspect, 1.) * .5, uRadius);
  float aa = fwidth(d);
  float alpha = 1. - smoothstep(-aa, aa, d);
  // wipe between screenshots with a soft diagonal edge
  float w = smoothstep(uMix * 1.4 - .4, uMix * 1.4, vUv.x * .7 + (1. - vUv.y) * .3);
  vec3 col = mix(texture2D(uA, vUv).rgb, texture2D(uB, vUv).rgb, w);
  col += vec3(1.) * smoothstep(.012, 0., abs(d + .006)) * .22;                       // rim light
  float s = vUv.x * .8 + vUv.y * .6 - uSheen;
  col += vec3(1.) * exp(-s * s * 90.) * .1;                                           // travelling sheen
  gl_FragColor = vec4(col, alpha * uFade);
}`;
const GLOW_FRAG = `
precision highp float;
varying vec2 vUv; uniform vec3 uColor; uniform float uAspect, uFade;
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 p = (vUv - .5) * vec2(uAspect, 1.) * 1.6;
  float d = box(p, vec2(uAspect, 1.) * .5, .08);
  vec2 e = smoothstep(.5, .3, abs(vUv - .5));                 // fade out before the quad's own edge
  float a = exp(-max(d, 0.) * 9.) * .5 * e.x * e.y;
  gl_FragColor = vec4(uColor, a * uFade);                   // additive
}`;

export default function initShowcase(host) {
  const layout = LAYOUTS[host.dataset.layout];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // draw one still frame instead of animating
  if (!layout) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { return; }
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const rig = new THREE.Group();
  scene.add(rig);

  const accent = new THREE.Color(getComputedStyle(host).getPropertyValue('--accent').trim() || '#8b7bff');
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loadTex = (url) => new Promise((res, rej) => loader.load(url, (t) => {
    t.anisotropy = Math.min(8, maxAniso); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; res(t);
  }, undefined, rej));

  const geo = new THREE.PlaneGeometry(1, 1);
  const cards = [];
  layout.forEach((slot, i) => {
    const urls = (host.dataset[slot.key] || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!urls.length) return;
    const mat = new THREE.ShaderMaterial({
      vertexShader: CARD_VERT, fragmentShader: CARD_FRAG, transparent: true, depthWrite: true,
      uniforms: { uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uAspect: { value: 1 }, uRadius: { value: .045 }, uSheen: { value: -1 }, uFade: { value: 0 } },
    });
    const glow = new THREE.ShaderMaterial({
      vertexShader: CARD_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: accent }, uAspect: { value: 1 }, uFade: { value: 0 } },
    });
    const mesh = new THREE.Mesh(geo, mat), halo = new THREE.Mesh(geo, glow);
    const group = new THREE.Group();
    halo.position.z = -0.08; halo.renderOrder = -1;
    group.add(halo, mesh);
    group.position.set(slot.x, slot.y, slot.z);
    group.rotation.set(0, slot.ry, slot.rz);
    group.visible = false;
    rig.add(group);
    const card = { slot, urls, mat, glow, mesh, halo, group, tex: [], at: 0, next: 4 + i * 1.6, mixing: 0, born: 0 };
    cards.push(card);
    loadTex(urls[0]).then((t) => {
      card.tex[0] = t;
      const asp = t.image.width / t.image.height;
      mat.uniforms.uA.value = mat.uniforms.uB.value = t;
      mat.uniforms.uAspect.value = glow.uniforms.uAspect.value = asp;
      mesh.scale.set(slot.h * asp, slot.h, 1);
      halo.scale.set(slot.h * asp * 1.6, slot.h * 1.6, 1);
      group.visible = true; card.born = clock.getElapsedTime();
      host.classList.add('on');
      kick();
    }).catch(() => {});
  });
  if (!cards.length) { canvas.remove(); return; }

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole composition in frame whatever the canvas shape
    const fit = host.dataset.layout === 'fan' ? 5.4 : 6.0;
    const halfW = fit / 2, halfH = 2.0;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.z = Math.max(halfH / t, halfW / (t * camera.aspect)) + 1;
    camera.updateProjectionMatrix();
    kick();
  };

  const target = { x: 0, y: 0 }, ptr = { x: 0, y: 0 };
  if (!still) addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    target.x = THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / innerWidth * 2, -1, 1);
    target.y = THREE.MathUtils.clamp((e.clientY - (r.top + r.height / 2)) / innerHeight * 2, -1, 1);
  }, { passive: true });

  const t0 = performance.now();
  const clock = { getElapsedTime: () => (performance.now() - t0) / 1000 };
  let visible = true, raf = 0, last = 0;
  const ease = (x) => x * x * (3 - 2 * x);
  const frame = () => {
    raf = 0;
    if (!visible || document.hidden) return;
    const t = clock.getElapsedTime(), dt = Math.min(t - last, .05); last = t;
    ptr.x += (target.x - ptr.x) * .05; ptr.y += (target.y - ptr.y) * .05;
    const r = host.getBoundingClientRect();
    const scroll = still ? 0 : THREE.MathUtils.clamp((innerHeight / 2 - (r.top + r.height / 2)) / innerHeight, -1, 1);
    const tt = still ? 0 : t;
    rig.rotation.y = ptr.x * .32 + Math.sin(tt * .25) * .05;
    rig.rotation.x = ptr.y * .16 - scroll * .22;
    rig.position.y = scroll * .35;
    for (const c of cards) {
      if (!c.group.visible) continue;
      const s = c.slot, intro = still ? 1 : ease(Math.min((t - c.born) / 1.4, 1));
      c.mat.uniforms.uFade.value = c.glow.uniforms.uFade.value = intro;
      c.group.position.y = s.y + Math.sin(tt * .7 + s.ph) * .07 - (1 - intro) * .7;
      c.group.position.x = s.x + ptr.x * s.z * .18;
      c.group.rotation.y = s.ry * (2 - intro) + Math.sin(tt * .5 + s.ph) * .03;
      c.group.rotation.z = s.rz + Math.cos(tt * .45 + s.ph) * .012;
      c.mat.uniforms.uSheen.value = still ? -1 : ((t * .28 + s.ph * .3) % 4) - 1;
      // cycle screenshots: load the next one lazily, then wipe to it
      if (!still && c.urls.length > 1 && !c.mixing && t > c.next) {
        const n = (c.at + 1) % c.urls.length;
        c.next = Infinity;
        (c.tex[n] ? Promise.resolve(c.tex[n]) : loadTex(c.urls[n])).then((tx) => {
          c.tex[n] = tx; c.mat.uniforms.uB.value = c.mat.uniforms.uA.value; c.mat.uniforms.uA.value = tx;
          c.mat.uniforms.uMix.value = 0; c.mixing = 1; c.at = n;
        }).catch(() => { c.next = clock.getElapsedTime() + 6; });
      }
      if (c.mixing) {
        const u = c.mat.uniforms.uMix;
        u.value = Math.min(u.value + dt / 1.1, 1);
        if (u.value >= 1) { c.mixing = 0; c.mat.uniforms.uB.value = c.mat.uniforms.uA.value; c.next = t + 4.8; }
      } else if (c.mat.uniforms.uMix.value !== 1) c.mat.uniforms.uMix.value = 1;
    }
    renderer.render(scene, camera);
    if (!still) raf = requestAnimationFrame(frame);
  };
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new ResizeObserver(resize).observe(canvas);
  resize();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); visible = false; host.classList.remove('on'); });
}
