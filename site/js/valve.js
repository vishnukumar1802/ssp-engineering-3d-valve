/* =========================================================
   "Anatomy of assurance" — scroll-driven 3D gate valve.
   Scroll: the valve turns, comes apart, each part lights up
   with the SSP service that covers it, then it reassembles
   and an inspection ring passes over it.
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement;
const section = document.querySelector('.valve-sec');
const pin = section && section.querySelector('.valve-pin');
if (pin) init();

function init() {
  const stage = pin.querySelector('.valve-stage');
  const canvas = pin.querySelector('.valve-canvas');
  const cards = [...pin.querySelectorAll('.vcard')];
  const line = pin.querySelector('.valve-lead line');
  const dot = pin.querySelector('.valve-dot');
  const bar = pin.querySelector('.valve-progress span');
  const motion = !root.classList.contains('no-motion') && window.gsap && window.ScrollTrigger;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    pin.classList.add('valve-fallback'); root.classList.add('no-motion'); return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe2c0, 0.8); rim.position.set(-6, 3, -4); scene.add(rim);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const valve = new THREE.Group(); scene.add(valve);

  /* ---------- materials & helpers ---------- */
  const ORANGE = new THREE.Color('#f5901e');
  const groups = {};
  function group(name, part, off, spinAxis) {
    const g = new THREE.Group();
    groups[name] = { obj: g, part, off: new THREE.Vector3(...off), spinAxis, mats: [] };
    valve.add(g); return groups[name];
  }
  function mat(color, metalness = 0.85, roughness = 0.32) {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: true });
  }
  function add(G, geo, m, pos = [0, 0, 0]) {
    // each group gets its own copy of a material so parts can fade independently
    G.matMap = G.matMap || new Map();
    let mm = G.matMap.get(m);
    if (!mm) { mm = m.clone(); G.matMap.set(m, mm); G.mats.push(mm); }
    const mesh = new THREE.Mesh(geo, mm); mesh.position.set(...pos); G.obj.add(mesh);
    return mesh;
  }
  const cylX = (r1, r2, h, s = 64) => new THREE.CylinderGeometry(r1, r2, h, s).rotateZ(Math.PI / 2);
  const cylY = (r1, r2, h, s = 64) => new THREE.CylinderGeometry(r1, r2, h, s);
  const anchor = (G, pos) => { const a = new THREE.Object3D(); a.position.set(...pos); G.obj.add(a); return a; };

  /* ---------- body + weld seams (part 0: Inspection) ---------- */
  const body = group('body', 0, [0, 0, 0]);
  const castM = mat('#6b757a', 0.8, 0.38), flangeM = mat('#98a1a6', 0.9, 0.28);
  const bodyMesh = add(body, new THREE.SphereGeometry(1, 64, 48), castM); bodyMesh.scale.set(1.05, 0.95, 0.92);
  add(body, cylX(0.55, 0.55, 1.1), castM, [-1.15, 0, 0]);
  add(body, cylX(0.55, 0.55, 1.1), castM, [1.15, 0, 0]);
  add(body, cylX(1.0, 1.0, 0.2), flangeM, [-1.75, 0, 0]);
  add(body, cylX(1.0, 1.0, 0.2), flangeM, [1.75, 0, 0]);
  add(body, cylY(0.75, 0.75, 0.12), flangeM, [0, 0.85, 0]);
  const weldM = mat('#7a6a5c', 0.55, 0.7); weldM.emissive = ORANGE.clone(); weldM.emissiveIntensity = 0;
  [-0.98, 0.98].forEach(x => { const w = add(body, new THREE.TorusGeometry(0.565, 0.055, 16, 80), weldM, [x, 0, 0]); w.rotation.y = Math.PI / 2; });
  const bodyAnchor = anchor(body, [0.98, -0.42, 0.38]);

  /* ---------- flanged joints: mating pipes, gaskets, bolting (part 1: Consultancy) ---------- */
  const pipeM = mat('#8c959a', 0.88, 0.3), gasketM = mat('#f5901e', 0.05, 0.55), boltM = mat('#3b4043', 0.75, 0.42);
  const boltAnchors = [];
  [-1, 1].forEach(sd => {
    const P = group('pipe' + sd, 1, [1.7 * sd, 0, 0]);
    add(P, cylX(1.0, 1.0, 0.2), flangeM, [1.99 * sd, 0, 0]);
    add(P, cylX(0.55, 0.55, 1.4), pipeM, [2.8 * sd, 0, 0]);
    add(P, cylX(0.47, 0.47, 1.42, 48), mat('#2a2f31', 0.6, 0.6), [2.8 * sd, 0, 0]).scale.x = 1.001;
    const Gk = group('gasket' + sd, 1, [0.85 * sd, 0, 0]);
    add(Gk, cylX(0.92, 0.92, 0.04), gasketM, [1.87 * sd, 0, 0]);
    const B = group('bolts' + sd, 1, [1.25 * sd, 0, 0], 'x');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8, y = Math.cos(a) * 0.8, z = Math.sin(a) * 0.8;
      add(B, cylX(0.055, 0.055, 0.78, 12), boltM, [1.87 * sd, y, z]);
      add(B, cylX(0.11, 0.11, 0.1, 6), boltM, [(1.87 - 0.31) * sd, y, z]);
      add(B, cylX(0.11, 0.11, 0.1, 6), boltM, [(1.87 + 0.31) * sd, y, z]);
    }
    if (sd === 1) boltAnchors.push(anchor(B, [1.87, 0.8, 0.1]));
  });

  /* ---------- stem + handwheel (part 2: Manpower) ---------- */
  const stem = group('stem', 2, [0, 1.9, 0]);
  add(stem, cylY(0.07, 0.07, 2.1, 24), mat('#cfd6da', 1, 0.14), [0, 1.95, 0]);
  const wheel = group('wheel', 2, [0, 2.5, 0], 'y');
  wheel.obj.position.y = 2.75; wheel.base = 2.75;
  const wheelM = mat('#009100', 0.25, 0.42);
  const rimMesh = add(wheel, new THREE.TorusGeometry(0.72, 0.07, 20, 96), wheelM); rimMesh.rotation.x = Math.PI / 2;
  add(wheel, cylY(0.14, 0.14, 0.18, 32), wheelM);
  add(wheel, new THREE.BoxGeometry(1.44, 0.06, 0.08), wheelM);
  add(wheel, new THREE.BoxGeometry(0.08, 0.06, 1.44), wheelM);
  const wheelAnchor = anchor(wheel, [0.72, 0, 0.1]);

  /* ---------- bonnet + seals (part 3: Training) ---------- */
  const bonnetGasket = group('bonnetGasket', 3, [0, 0.55, 0]);
  add(bonnetGasket, cylY(0.72, 0.72, 0.035), gasketM, [0, 0.93, 0]);
  const bonnet = group('bonnet', 3, [0, 1.05, 0]);
  add(bonnet, cylY(0.75, 0.75, 0.12), flangeM, [0, 1.01, 0]);
  add(bonnet, cylY(0.36, 0.48, 0.95), castM, [0, 1.54, 0]);
  add(bonnet, cylY(0.24, 0.3, 0.18), flangeM, [0, 2.1, 0]);
  const bonnetAnchor = anchor(bonnet, [0.42, 1.5, 0.2]);
  const bb = group('bonnetBolts', 3, [0, 1.75, 0], 'y');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.62, z = Math.sin(a) * 0.62;
    add(bb, cylY(0.05, 0.05, 0.44, 12), boltM, [x, 0.93, z]);
    add(bb, cylY(0.1, 0.1, 0.09, 6), boltM, [x, 0.93 + 0.2, z]);
    add(bb, cylY(0.1, 0.1, 0.09, 6), boltM, [x, 0.93 - 0.2, z]);
  }

  const weldLive = groups.body.matMap.get(weldM);
  const anchors = [bodyAnchor, boltAnchors[0], wheelAnchor, bonnetAnchor];
  Object.values(groups).forEach(G => { G.base = G.base ?? 0; G.basePos = G.obj.position.clone(); });

  /* ---------- soft floor shadow + inspection ring ---------- */
  const sc = document.createElement('canvas'); sc.width = sc.height = 256;
  const sctx = sc.getContext('2d'); const grd = sctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(13,20,16,.38)'); grd.addColorStop(1, 'rgba(13,20,16,0)'); sctx.fillStyle = grd; sctx.fillRect(0, 0, 256, 256);
  const shadowM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 3.2), shadowM); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.22; valve.add(shadow);

  const ring = new THREE.Group(); valve.add(ring);
  const ringM = new THREE.MeshBasicMaterial({ color: '#19b819', transparent: true, opacity: 0 });
  const discM = new THREE.MeshBasicMaterial({ color: '#19b819', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.025, 12, 120), ringM));
  ring.add(new THREE.Mesh(new THREE.CircleGeometry(1.3, 80), discM));
  ring.rotation.y = Math.PI / 2;

  /* ---------- state ---------- */
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const WIN = [0, 1, 2, 3].map(k => [0.25 + 0.15 * k, 0.40 + 0.15 * k]);
  let target = 0, p = 0, W = 1, H = 1, active = -2, visible = true;
  const v3 = new THREE.Vector3();

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }

  function setCard(idx) {           // -1 intro, 0..3 parts, 4 final
    if (idx === active) return; active = idx;
    const key = idx === -1 ? 'intro' : idx === 4 ? 'final' : String(idx);
    cards.forEach(c => c.classList.toggle('is-active', c.dataset.step === key));
  }

  function frame(t, staticMode) {
    const e = staticMode ? 1 : sm(0.10, 0.25, p) * (1 - sm(0.85, 0.93, p));
    const w = WIN.map(([a, b]) => staticMode ? 0 : sm(a - 0.02, a + 0.03, p) * (1 - sm(b - 0.03, b + 0.02, p)));
    const focus = Math.min(1, w.reduce((s, x) => s + x, 0));

    // explode / reassemble
    Object.values(groups).forEach(G => {
      G.obj.position.copy(G.basePos).addScaledVector(G.off, e);
      if (G.spinAxis === 'x') G.obj.rotation.x = e * 1.3 * Math.sign(G.off.x || 1);
      if (G.spinAxis === 'y' && G !== groups.wheel) G.obj.rotation.y = e * 1.1;
      const wg = w[G.part] || 0;
      const op = 1 - focus * (1 - wg) * 0.84;
      G.mats.forEach(m => { m.opacity = op; m.depthWrite = op > 0.6; });
    });
    groups.wheel.obj.rotation.y = (staticMode ? 0.6 : p * Math.PI * 7);           // handwheel opens as you scroll
    weldLive.emissiveIntensity = w[0] * (0.55 + 0.45 * Math.sin(t * 0.008));     // weld seams glow while inspected

    // inspection ring sweep at the end
    const s = staticMode ? 0 : sm(0.88, 0.99, p);
    ring.position.x = -3.6 + s * 7.2;
    const ringOn = s > 0 && s < 1 ? Math.sin(s * Math.PI) : 0;
    ringM.opacity = ringOn * 0.95; discM.opacity = ringOn * 0.14;
    shadowM.opacity = 1 - e * 0.45;

    // turn the whole valve slowly
    valve.rotation.y = staticMode ? -0.42 : -0.62 + p * 1.05 + Math.sin(t * 0.0004) * 0.04;

    // camera framing that always fits the (exploded) valve
    const fovT = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = 3.8 + e * 2.2, halfH = 2.45 + e * 1.05, cy = 1.15 + e * 0.95;
    const dist = Math.max(halfH / fovT, halfW / (fovT * camera.aspect)) * 1.06 + 1.2;
    camera.position.set(0, cy + dist * 0.2, dist);
    camera.lookAt(0, cy + halfH * 0.12, 0);

    renderer.render(scene, camera);

    if (staticMode) return;
    // cards + hotspot leader line
    const idx = p < 0.25 ? -1 : p >= 0.85 ? 4 : Math.min(3, Math.floor((p - 0.25) / 0.15));
    setCard(idx);
    bar.style.width = (p * 100).toFixed(1) + '%';
    const showLead = idx >= 0 && idx <= 3 && w[idx] > 0.6 && window.innerWidth > 860;
    pin.classList.toggle('has-focus', showLead);
    if (showLead) {
      anchors[idx].getWorldPosition(v3).project(camera);
      const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H;
      dot.style.transform = `translate(${x}px, ${y}px)`;
      const sr = stage.getBoundingClientRect(), cr = cards[idx + 1].getBoundingClientRect();
      line.setAttribute('x1', x); line.setAttribute('y1', y);
      line.setAttribute('x2', cr.left - sr.left); line.setAttribute('y2', cr.top - sr.top + 48);
    }
  }

  resize();
  window.addEventListener('resize', () => { resize(); if (!motion) frame(0, true); });

  if (!motion) { frame(0, true); return; }

  const { ScrollTrigger } = window;
  ScrollTrigger.create({
    trigger: section, pin, start: 'top top', end: () => '+=' + window.innerHeight * 5,
    onUpdate: self => { target = self.progress; },
    onRefresh: resize
  });
  ScrollTrigger.refresh();

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: '200px' }).observe(section);
  function loop(t) {
    if (visible) { p += (target - p) * 0.12; frame(t, false); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
