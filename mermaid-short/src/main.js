import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SHOTS, CAPTIONS, DURATION, FADES } from './shots.js';

const W = 720, H = 1280;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.id = 'gl';
document.getElementById('stage').prepend(renderer.domElement);

const fxCanvas = document.getElementById('fx');
const fxCtx = fxCanvas.getContext('2d');

// ---------- shared underwater ocean sky dome ----------
const SKY_FRAG = `
  uniform vec3 top, mid, horizon, floorC; varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir);
    float y = d.y;
    vec3 c = y > 0.0 ? mix(mix(horizon, mid, smoothstep(0.0,0.22,y)), top, smoothstep(0.18,0.85,y))
                     : mix(horizon, floorC, smoothstep(0.0,-0.35,y));
    gl_FragColor = vec4(c,1.0);
    #include <colorspace_fragment>
  }`;
export function skyMaterial(palette) {
  const p = palette || { top: 0x0e6e96, mid: 0x074066, horizon: 0x04233d, floorC: 0x02101e };
  return new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(p.top) }, mid: { value: new THREE.Color(p.mid) },
      horizon: { value: new THREE.Color(p.horizon) }, floorC: { value: new THREE.Color(p.floorC) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = (modelMatrix*vec4(position,1.)).xyz - cameraPosition; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, toneMapped: false,
  });
}

const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
{
  const s = new THREE.Mesh(new THREE.SphereGeometry(20, 64, 32), skyMaterial({ top: 0x3ec8e8, mid: 0x16648c, horizon: 0x0a3854, floorC: 0x041524 }));
  s.material.toneMapped = true; envScene.add(s);
  const panel = (w, h, pos, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(10, 6, [-4, 10, 5], new THREE.Color(2.4, 3.4, 4.0)); // caustic surface light
  panel(5, 10, [8, 3, -3], new THREE.Color(0.8, 1.8, 2.4));  // cyan rim
  panel(10, 4, [0, 4, -9], new THREE.Color(0.5, 1.1, 1.6));
}
const envTex = pmrem.fromScene(envScene, 0.02).texture;

export function makeStage({ shadowSize = 4, sunDir = [-2, 8, 4], sun = 2.4, palette = null, fogColor = 0x04243e, fogDensity = 0.065 } = {}) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.environmentIntensity = 1.0;
  scene.fog = new THREE.FogExp2(fogColor, fogDensity);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), skyMaterial(palette));
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky); scene.userData.sky = sky;

  // Volumetric underwater light shafts (subtle additive cones from above)
  const rays = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0x45d6ff, transparent: true, opacity: 0.055,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4 + (i % 3) * 0.5, 14, 12, 1, true), rayMat);
    cone.position.set(-3.2 + i * 1.35, 3.8, -2.5 - (i % 2) * 2.2);
    cone.rotation.z = -0.18 + (i % 3) * 0.04;
    rays.add(cone);
  }
  scene.add(rays);
  scene.userData.rays = rays;

  // Floating ocean snow / bubbles
  const nBub = 90;
  const pos = new Float32Array(nBub * 3);
  for (let i = 0; i < nBub; i++) {
    pos[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 5.5;
    pos[i * 3 + 1] = ((Math.sin(i * 78.233) * 43758.5453 % 1) + 0.5) * 4.5 - 1.2;
    pos[i * 3 + 2] = (Math.sin(i * 45.164) * 43758.5453 % 1) * 5.5 - 1.0;
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const bMat = new THREE.PointsMaterial({ color: 0xaef0ff, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false });
  const bubbles = new THREE.Points(bGeo, bMat);
  scene.add(bubbles);
  scene.userData.bubbles = bubbles;

  const hemi = new THREE.HemisphereLight(0x7be4ff, 0x0b2540, 0.95); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xcff6ff, sun);
  key.position.set(...sunDir); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const c = key.shadow.camera; c.left = c.bottom = -shadowSize; c.right = c.top = shadowSize; c.near = 0.5; c.far = 30;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x00e5ff, 1.35); rim.position.set(4, 2, -5); scene.add(rim);
  const under = new THREE.DirectionalLight(0x164e78, 0.7); under.position.set(0, -5, 3); scene.add(under);
  scene.userData.key = key;
  return scene;
}

// ---------- post ----------
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
const dummyScene = new THREE.Scene(), dummyCam = new THREE.PerspectiveCamera();
const renderPass = new RenderPass(dummyScene, dummyCam);
const bokeh = new BokehPass(dummyScene, dummyCam, { focus: 2, aperture: 0.002, maxblur: 0.01 });
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.32, 0.45, 1.15);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.34 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5; q.x *= 0.5625;
      c.rgb *= 1.0 - uVig * smoothstep(0.18, 0.65, length(q));
      c.rgb += (h(vUv*1280.0) - 0.5) * 0.014;
      gl_FragColor = c; }`,
});
composer.addPass(renderPass);
composer.addPass(bokeh);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.addPass(grade);

// ---------- timeline ----------
const capEl = document.getElementById('cap');
const fadeEl = document.getElementById('fade');
const flashEl = document.getElementById('flash');
const hud = document.getElementById('hud');
const built = new Map();
function getShot(i) {
  if (!built.has(i)) built.set(i, SHOTS[i].build({ makeStage, W, H }));
  return built.get(i);
}

window.DURATION = DURATION;
window.renderAt = (t) => {
  let idx = SHOTS.findIndex(s => t >= s.start && t < s.end);
  if (idx < 0) idx = SHOTS.length - 1;
  const def = SHOTS[idx];
  const shot = getShot(idx);
  const lt = t - def.start;
  const r = shot.update(lt, t) || {};
  const cam = shot.camera;
  cam.aspect = W / H; cam.updateProjectionMatrix();
  shot.scene.userData.sky.position.copy(cam.position);
  if (shot.scene.userData.bubbles) {
    shot.scene.userData.bubbles.position.y = (t * 0.28) % 2.2 - 1.1;
  }
  renderPass.scene = bokeh.scene = shot.scene;
  renderPass.camera = bokeh.camera = cam;
  const dof = r.dof || { focus: 3, aperture: 0, maxblur: 0 };
  bokeh.enabled = dof.aperture > 0;
  bokeh.uniforms.focus.value = dof.focus;
  bokeh.uniforms.aperture.value = dof.aperture;
  bokeh.uniforms.maxblur.value = dof.maxblur ?? 0.012;
  bokeh.uniforms.nearClip.value = cam.near; bokeh.uniforms.farClip.value = cam.far;
  bloom.strength = (r.bloom ?? 0.45) * 0.65;
  renderer.toneMappingExposure = r.exposure ?? 1.08;
  grade.uniforms.uTime.value = t;
  composer.render();

  // optional CSS blur (murky underwater POV)
  renderer.domElement.style.filter = r.blur > 0 ? `blur(${r.blur.toFixed(1)}px)` : '';

  // 2D HUD / FX canvas overlay
  fxCtx.clearRect(0, 0, W, H);
  if (r.drawFx) r.drawFx(fxCtx, lt, t);

  // white impact flash
  flashEl.style.opacity = r.flash ?? 0;

  // captions: [start, text, endOrStyle?, style?]
  // style: 'red' (#FF3B30 problem), 'cyan' (#00E5FF upgrade), or default white
  const c = CAPTIONS.filter(c => t >= c[0]).pop();
  if (c && (typeof c[2] !== 'number' || t < c[2])) {
    const dt = t - c[0];
    // 3-frame (0.10s) elastic pop: 115% -> 100%
    const p = Math.min(1, dt / 0.10);
    const scale = 1.15 - 0.15 * (1 - Math.pow(1 - p, 3));
    const style = typeof c[2] === 'string' ? c[2] : (c[3] || 'white');
    capEl.textContent = c[1];
    capEl.style.color = style === 'red' ? '#FF3B30' : style === 'cyan' ? '#00E5FF' : '#FFFFFF';
    capEl.style.transform = `scale(${scale.toFixed(3)})`;
  } else {
    capEl.textContent = '';
  }

  let f = 0;
  for (const [a, b, c2, d] of FADES) {
    if (t >= a && t < d) f = Math.max(f, t < b ? (t - a) / (b - a) : t < c2 ? 1 : (d - t) / (d - c2));
  }
  fadeEl.style.opacity = f;
  hud.textContent = `t=${t.toFixed(2)} shot ${idx}`;
  return idx;
};

const qs = new URLSearchParams(location.search);
window.ready = document.fonts.ready.then(() => true);
if (qs.has('t')) window.ready.then(() => window.renderAt(parseFloat(qs.get('t'))));
else if (!qs.has('render')) {
  const audio = new Audio('./audio/audio.m4a');
  let t0 = null;
  document.body.addEventListener('click', () => { audio.currentTime = 0; audio.play(); t0 = performance.now(); });
  const loop = () => { const t = t0 ? ((performance.now() - t0) / 1000) % DURATION : 0; window.renderAt(t); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
