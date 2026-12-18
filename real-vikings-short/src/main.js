import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SHOTS, FADES } from './shots.js';
import { PHRASES, DURATION } from './captions_data.js';

const W = 720, H = 1280;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.id = 'gl';
document.getElementById('stage').prepend(renderer.domElement);

const fxCanvas = document.getElementById('fx');
const fxCtx = fxCanvas.getContext('2d');

// ---------- Warm Pixar café/campus studio sky dome ----------
const SKY_FRAG = `
  uniform vec3 top, mid, horizon, floorC; varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir);
    float y = d.y;
    vec3 c = y > 0.0 ? mix(mix(horizon, mid, smoothstep(0.0,0.28,y)), top, smoothstep(0.20,0.85,y))
                     : mix(horizon, floorC, smoothstep(0.0,-0.35,y));
    gl_FragColor = vec4(c,1.0);
    #include <colorspace_fragment>
  }`;

export function skyMaterial(palette) {
  const p = palette || { top: 0x1e2c3a, mid: 0x3b4d5e, horizon: 0x6f8191, floorC: 0x18212b };
  return new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(p.top) },
      mid: { value: new THREE.Color(p.mid) },
      horizon: { value: new THREE.Color(p.horizon) },
      floorC: { value: new THREE.Color(p.floorC) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = (modelMatrix*vec4(position,1.)).xyz - cameraPosition; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, toneMapped: false,
  });
}

// Warm studio environment reflection map
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
{
  const s = new THREE.Mesh(
    new THREE.SphereGeometry(20, 48, 24),
    skyMaterial({ top: 0xfff0d6, mid: 0xf7cca0, horizon: 0xd99e73, floorC: 0x4b3324 })
  );
  s.material.toneMapped = true;
  envScene.add(s);
  const panel = (w, h, pos, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(10, 6, [-5, 7, 5], new THREE.Color(3.2, 2.6, 1.9));  // warm sunlit window key
  panel(6, 10, [7, 4, -4], new THREE.Color(1.4, 1.8, 2.2));  // subtle cool-blue fill bounce
  panel(10, 4, [0, 6, -8], new THREE.Color(2.4, 1.8, 1.1));  // warm Edison rim
}
const envTex = pmrem.fromScene(envScene, 0.02).texture;

export function makeStage({
  shadowSize = 7.0,
  sunDir = [-4.0, 7.0, 5.0],
  sun = 1.85,
  sunColor = 0xdbe6f0,
  hemiSky = 0x9ab0c4,
  hemiGround = 0x262e36,
  hemiInt = 0.85,
  rimColor = 0x8cb3d4,
  rimInt = 0.9,
  palette = null,
  fogColor = 0x4e6070,
  fogDensity = 0.022,
  motes = false,
} = {}) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.environmentIntensity = 0.85;
  scene.fog = new THREE.FogExp2(fogColor, fogDensity);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 40, 20), skyMaterial(palette));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  scene.userData.sky = sky;

  if (motes) {
    const nM = 55;
    const pos = new Float32Array(nM * 3);
    for (let i = 0; i < nM; i++) {
      pos[i * 3] = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 4.0;
      pos[i * 3 + 1] = 0.5 + Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * 2.5;
      pos[i * 3 + 2] = ((Math.sin(i * 45.164) * 43758.5453) % 1) * 4.0 - 1.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffe6b3, size: 0.028, transparent: true, opacity: 0.45, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    scene.userData.motes = pts;
  }

  const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiInt);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(sunColor, sun);
  key.position.set(...sunDir);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const c = key.shadow.camera;
  c.left = c.bottom = -shadowSize;
  c.right = c.top = shadowSize;
  c.near = 0.5;
  c.far = 26;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2.5;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(rimColor, rimInt);
  rim.position.set(4, 3, -5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xcbe0f5, 0.55);
  fill.position.set(4, 2, 4);
  scene.add(fill);

  scene.userData.key = key;
  return scene;
}

// ---------- post-processing ----------
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
const dummyScene = new THREE.Scene(), dummyCam = new THREE.PerspectiveCamera();
const renderPass = new RenderPass(dummyScene, dummyCam);
const bokeh = new BokehPass(dummyScene, dummyCam, { focus: 2.5, aperture: 0.001, maxblur: 0.01 });
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.25, 0.4, 1.1);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.34 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5; q.x *= 0.5625;
      c.rgb *= 1.0 - uVig * smoothstep(0.18, 0.66, length(q));
      // Subtle Nordic slate cinema grade + fine 35mm film grain
      c.rgb = mix(vec3(dot(c.rgb, vec3(0.299, 0.587, 0.114))), c.rgb, 0.88);
      c.rgb += (h(vUv*1280.0) - 0.5) * 0.020;
      gl_FragColor = c; }`,
});
composer.addPass(renderPass);
composer.addPass(bokeh);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.addPass(grade);

function renderView(scene, camera, opts = {}, t = 0) {
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  if (scene.userData.sky) scene.userData.sky.position.copy(camera.position);
  if (scene.userData.motes) {
    scene.userData.motes.position.y = Math.sin(t * 0.6) * 0.08;
  }
  renderPass.scene = bokeh.scene = scene;
  renderPass.camera = bokeh.camera = camera;
  const dof = opts.dof || { focus: 3.0, aperture: 0, maxblur: 0 };
  bokeh.enabled = dof.aperture > 0;
  bokeh.uniforms.focus.value = dof.focus;
  bokeh.uniforms.aperture.value = dof.aperture;
  bokeh.uniforms.maxblur.value = dof.maxblur ?? 0.01;
  bokeh.uniforms.nearClip.value = camera.near;
  bokeh.uniforms.farClip.value = camera.far;
  bloom.strength = (opts.bloom ?? 0.35) * 0.55;
  renderer.toneMappingExposure = opts.exposure ?? 1.06;
  grade.uniforms.uTime.value = t;
  composer.render();
}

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

function updateCaptions(t) {
  // Find active phrase covering t
  const ph = PHRASES.find(p => t >= p.s && t < p.e);
  if (!ph) {
    capEl.innerHTML = '';
    return;
  }
  const html = ph.w.map(wd => {
    const started = t >= wd.s;
    const isNow = t >= wd.s && t < wd.e;
    const dt = Math.max(0, t - wd.s);
    const pop = started ? (isNow ? 1.08 - 0.04 * Math.min(1, dt / 0.08) : 1.0) : 0.96;
    const cls = ['w', wd.c, started ? '' : 'dim'].filter(Boolean).join(' ');
    return `<span class="${cls}" style="transform:scale(${pop.toFixed(3)})">${wd.t}</span>`;
  }).join('');
  capEl.innerHTML = html;
}

window.DURATION = DURATION;
window.renderAt = (t) => {
  let idx = SHOTS.findIndex(s => t >= s.start && t < s.end);
  if (idx < 0) idx = SHOTS.length - 1;
  const def = SHOTS[idx];
  const shot = getShot(idx);
  const lt = t - def.start;
  const r = shot.update(lt, t) || {};

  fxCtx.clearRect(0, 0, W, H);

  if (r.split) {
    const sx = Math.round(r.split.splitX ?? 360);
    // Render Left panel centered -> copy center strip into [0..sx]
    renderView(r.split.left.scene, r.split.left.camera, r.split.left.opts, t);
    const lw = sx;
    if (lw > 0) {
      fxCtx.drawImage(renderer.domElement, Math.round((W - lw) / 2), 0, lw, H, 0, 0, lw, H);
    }
    // Render Right panel centered -> copy center strip into [sx..W]
    renderView(r.split.right.scene, r.split.right.camera, r.split.right.opts, t);
    const rw = W - sx;
    if (rw > 0) {
      fxCtx.drawImage(renderer.domElement, Math.round((W - rw) / 2), 0, rw, H, sx, 0, rw, H);
    }
    if (r.split.drawOverlay) r.split.drawOverlay(fxCtx, lt, t);
  } else {
    renderView(shot.scene, shot.camera, r, t);
    if (r.drawFx) r.drawFx(fxCtx, lt, t);
  }

  flashEl.style.opacity = r.flash ?? 0;
  updateCaptions(t);

  let f = 0;
  for (const [a, b, c2, d] of FADES) {
    if (t >= a && t < d) {
      f = Math.max(f, t < b ? (t - a) / (b - a) : t < c2 ? 1 : (d - t) / (d - c2));
    }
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
