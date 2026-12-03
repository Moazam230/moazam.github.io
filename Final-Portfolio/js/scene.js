/* ==========================================================================
   Luxury 3D Portfolio — WebGL scene (Three.js)
   One gold-and-glass centrepiece per section, stacked downward in 3D space.
   As the page scrolls, js/main.js moves window.__cam.f from 0 (hero) to 5
   (contact) and the camera glides down through the scene.

   CUSTOMIZE
   - Colours:   the COLORS block below
   - 3D objects: each "piece" is built in its own block further down; edit the
                 geometry there, or reorder / remove pieces
   - Placement: the LAYOUT table (side, height, depth and size per section)
   ========================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const COLORS = {
  background: 0x000000,
  gold: 0xd3e2f2,        // polished ice-silver metal
  goldLight: 0x80b8e6,   // light blue glow and dust
  glassTint: 0xe6f3ff,   // blue-tinted glass
  emerald: 0x1a7cc9,     // AM Estate royal blue: lines, lights, glass depth (key keeps its old name)
  dark: 0x0b1220,
};

const canvas = document.getElementById('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = reduce ? 0.15 : 1;
const small = () => innerWidth < 700;
const GAP = 10; // vertical distance between section "stations"

try {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.background);
  scene.fog = new THREE.FogExp2(COLORS.background, 0.034);
  // soft studio lighting + reflections come from a neutral room environment
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);

  /* ---------- materials ---------- */
  const lite = small(); // phones get cheaper materials
  const gold = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 1, roughness: 0.2, flatShading: true });
  const goldSmooth = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 1, roughness: 0.28, envMapIntensity: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: COLORS.dark, metalness: 0.9, roughness: 0.35 });
  const glass = lite
    ? new THREE.MeshStandardMaterial({ color: COLORS.glassTint, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.22 })
    : new THREE.MeshPhysicalMaterial({ color: COLORS.glassTint, metalness: 0, roughness: 0.06, transmission: 1, thickness: 1.1, ior: 1.45, attenuationColor: new THREE.Color(COLORS.emerald), attenuationDistance: 3.5, flatShading: true });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.goldLight).multiplyScalar(2.2) });
  const line = new THREE.LineBasicMaterial({ color: COLORS.emerald, transparent: true, opacity: 0.34 });
  const lineHot = new THREE.LineBasicMaterial({ color: new THREE.Color(COLORS.goldLight).multiplyScalar(1.5), transparent: true, opacity: 0.85 });
  const edges = (geo, mat = line) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat);
  const ring = (r, t = 0.012, mat = goldSmooth) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 200), mat);
  const ball = (r, mat = glow) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 20), mat);

  /* ---------- centrepieces: one per section ---------- */
  const pieces = [];

  // 0 HERO: glass shell around a gold gem, with orbiting rings (the photo sits at its centre on desktop)
  (() => {
    const g = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), gold); g.add(gem);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 0), glass); g.add(shell);
    const wire = edges(new THREE.IcosahedronGeometry(1.95, 1)); g.add(wire);
    const rs = [[2.4, 0.3, 0.2], [2.75, 1.2, 0.8], [3.1, -0.7, 1.9]].map(([r, rx, ry], i) => {
      const m = ring(r, 0.016 - i * 0.004); m.rotation.set(rx, ry, 0);
      const b = ball(0.06); b.position.x = r; m.add(b); g.add(m); return m;
    });
    pieces.push({ group: g, tick: t => { gem.rotation.y = -t * 0.4; gem.rotation.x = t * 0.2; shell.rotation.y = t * 0.12; wire.rotation.z = t * 0.06; rs[0].rotation.z = t * 0.4; rs[1].rotation.z = -t * 0.28; rs[2].rotation.z = t * 0.2; } });
  })();

  // 1 ABOUT: polished gold knot in a wire cage
  (() => {
    const g = new THREE.Group();
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.05, 0.3, 220, 32, 2, 3), goldSmooth); g.add(knot);
    const cage = edges(new THREE.IcosahedronGeometry(2.4, 2)); cage.material = line.clone(); cage.material.opacity = 0.14; g.add(cage);
    const halo = ring(2.75, 0.008, glow); halo.rotation.x = 1.25; g.add(halo);
    pieces.push({ group: g, tick: t => { knot.rotation.x = t * 0.25; knot.rotation.y = t * 0.35; cage.rotation.y = -t * 0.05; } });
  })();

  // 2 WORK: a small skyline of gold and glass towers (a nod to the real-estate platform)
  (() => {
    const g = new THREE.Group(); const tips = [];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) {
      const d = Math.hypot(x - 2, z - 2), h = 0.35 + rnd() * 1.1 + Math.max(0, 2.2 - d) * 0.75;
      const geo = new THREE.BoxGeometry(0.42, h, 0.42), pick = rnd();
      const m = new THREE.Mesh(geo, pick > 0.8 ? glass : pick > 0.45 ? gold : dark);
      m.position.set((x - 2) * 0.62, h / 2 - 1.2, (z - 2) * 0.62); m.add(edges(geo)); g.add(m);
      if (h > 1.9) { const tip = ball(0.05); tip.position.y = h / 2 + 0.16; m.add(tip); tips.push(tip); }
    }
    const padGeo = new THREE.BoxGeometry(3.6, 0.08, 3.6), pad = new THREE.Mesh(padGeo, goldSmooth); pad.position.y = -1.25; pad.add(edges(padGeo, lineHot)); g.add(pad);
    g.rotation.x = 0.42;
    pieces.push({ group: g, spin: 0.2, tick: t => tips.forEach((p, i) => p.scale.setScalar(1 + Math.sin(t * 2 + i * 1.7) * 0.35)) });
  })();

  // 3 SERVICES: atom with glass nucleus
  (() => {
    const g = new THREE.Group();
    const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), glass); g.add(nucleus);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), gold); g.add(core);
    const orbits = [0, 1, 2, 3].map(i => {
      const o = new THREE.Group(); o.rotation.set(Math.PI / 2 + (i - 1.5) * 0.75, i * 0.8, 0);
      const r = 1.9 + i * 0.28; o.add(ring(r, 0.008));
      const p = new THREE.Group(); const e = ball(0.085); e.position.x = r; p.add(e); o.add(p); g.add(o); return p;
    });
    pieces.push({ group: g, tick: t => { nucleus.rotation.y = t * 0.4; core.rotation.x = -t * 0.8; orbits.forEach((p, i) => p.rotation.z = t * (0.9 + i * 0.25) * (i % 2 ? -1 : 1)); } });
  })();

  // 4 TESTIMONIALS: nested slow rings
  (() => {
    const g = new THREE.Group();
    const rs = [1.5, 2.0, 2.5, 3.0, 3.5].map((r, i) => { const m = ring(r, 0.02 - i * 0.003); g.add(m); return m; });
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), glass); g.add(heart);
    const spark = ball(0.12); g.add(spark);
    pieces.push({ group: g, spin: 0.05, tick: t => { rs.forEach((m, i) => { m.rotation.x = t * (0.18 + i * 0.05) + i; m.rotation.y = t * (0.12 + i * 0.04) + i * 0.6; }); heart.rotation.y = t * 0.5; } });
  })();

  // 5 CONTACT: connected globe
  (() => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1.55, 48, 32), dark));
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1.62, 22, 14)), line); g.add(wire);
    const N = 240, p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(1.66); p.set([v.x, v.y, v.z], i * 3); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: new THREE.Color(COLORS.goldLight).multiplyScalar(2), size: 0.05 })));
    const sats = [[2.3, 1.1, 0.3], [2.75, -0.5, 1.2]].map(([r, rx, ry]) => {
      const o = new THREE.Group(); o.rotation.set(rx, ry, 0); o.add(ring(r, 0.009));
      const pv = new THREE.Group(); const b = ball(0.085); b.position.x = r; pv.add(b); o.add(pv); g.add(o); return pv;
    });
    pieces.push({ group: g, tick: t => { wire.rotation.y = t * 0.06; sats[0].rotation.z = t * 0.8; sats[1].rotation.z = -t * 0.55; } });
  })();

  /* where each piece sits:   side (-1 left, 0 centre, 1 right), y offset, depth, size */
  const LAYOUT = [
    [ 1, 0.0,  0.0, 1.00],  // hero
    [ 1, 2.4, -7.0, 0.90],  // about (kept high and far back so it never sits behind the text)
    [ 1, 1.4, -4.0, 1.00],  // work
    [ 1, 1.2, -3.5, 0.85],  // services
    [ 0, 0.0, -5.0, 1.10],  // testimonials
    [ 1, 0.2, -4.0, 0.95],  // contact
  ];
  pieces.forEach((p, i) => { p.holder = new THREE.Group(); p.holder.add(p.group); scene.add(p.holder); });

  /* ---------- background: slow, flowing black waves below and above the camera ----------
     No particles: nothing appears or disappears suddenly. The far edge fades into the black fog. */
  const TW = lite ? 36 : 64, TD = lite ? 24 : 44;
  const terrainGeo = new THREE.PlaneGeometry(70, 46, TW, TD);
  // solid black "liquid" surfaces: no grid lines, only moving light on glossy black waves
  const silk = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, metalness: 1, roughness: 0.2, envMapIntensity: 1.25 });
  const terrain = new THREE.Mesh(terrainGeo, silk);
  terrain.rotation.x = -Math.PI / 2; terrain.position.set(0, -3.0, -15);
  const ceiling = new THREE.Mesh(terrainGeo, silk);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, 6.2, -15);

  /* ---------- lights that travel with the camera ---------- */
  const rig = new THREE.Group(); scene.add(rig); rig.add(terrain); rig.add(ceiling);
  const key = new THREE.DirectionalLight(0xf2f8ff, 2.0); key.position.set(4, 6, 8); rig.add(key); rig.add(key.target);
  const warm = new THREE.PointLight(COLORS.emerald, 90, 30); warm.position.set(-6, -2, 4); rig.add(warm);
  const rim = new THREE.PointLight(0xffffff, 30, 30); rim.position.set(7, 4, 2); rig.add(rim);

  /* ---------- post-processing: soft bloom on the brightest gold (desktop only) ---------- */
  let composer = null;
  if (!lite) {
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.6, 0.9));
      composer.addPass(new OutputPass());
    } catch (e) { composer = null; }
  }

  /* ---------- sizing (pixel ratio is capped to protect frame rate) ---------- */
  let vw = 1, vh = 1, offX = 3, fit = 1, camZ = 9;
  function resize() {
    vw = innerWidth; vh = innerHeight;
    const pr = Math.min(devicePixelRatio, small() ? 1.25 : 1.6);
    renderer.setPixelRatio(pr); renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    camZ = small() ? 12 : 9;
    const visW = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(20)) * camera.aspect;
    offX = small() ? 0 : visW * 0.25;
    fit = small() ? 0.8 : THREE.MathUtils.clamp(camera.aspect / 1.7, 0.6, 1);
    if (composer) { composer.setPixelRatio(pr); composer.setSize(vw, vh); }
  }
  addEventListener('resize', resize); resize();

  const mouse = { x: 0, y: 0 }, m = { x: 0, y: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / vw - 0.5; mouse.y = e.clientY / vh - 0.5; });

  const clock = new THREE.Clock();
  let f = 0, lastT = 0, running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { lastT = clock.getElapsedTime(); frame(); } });

  function frame() {
    if (!running) return;
    const t = clock.getElapsedTime(), dt = Math.min(t - lastT, 0.1); lastT = t;
    const target = (window.__cam && window.__cam.f) || 0;
    f += (target - f) * (reduce ? 1 : 1 - Math.exp(-dt * 4));           // eased scroll position
    m.x += (mouse.x - m.x) * 0.05; m.y += (mouse.y - m.y) * 0.05;       // eased mouse parallax
    const scrollSpin = (window.scrollY || 0) * 0.0009;

    // camera glides down through the stations, swaying slightly between them
    const between = Math.sin((f % 1) * Math.PI);
    camera.position.set(Math.sin(f * 1.4) * 0.5 + m.x * 0.7, -f * GAP - m.y * 0.45, camZ + between * 2.2);
    camera.rotation.set(-m.y * 0.05 + between * -0.06, -m.x * 0.07, Math.sin(f * Math.PI) * 0.025);
    rig.position.set(0, -f * GAP, 0);

    pieces.forEach((p, i) => {
      const [side, y, z, size] = LAYOUT[i], near = Math.max(0, 1 - Math.abs(f - i));
      p.holder.position.set(side * offX, -i * GAP + (small() ? 0.6 : y) + Math.sin(t * 0.8 + i) * 0.09 * SPEED, small() ? -2 : z);
      p.holder.scale.setScalar(size * fit * (0.75 + near * 0.25));
      p.holder.rotation.y = t * (p.spin || 0.16) * SPEED + scrollSpin + m.x * 0.9 * near;
      p.holder.rotation.x = m.y * 0.5 * near + Math.sin(t * 0.3 + i) * 0.08 * SPEED;
      p.tick(t * SPEED);
    });

    // landscape: gentle travelling waves; scrolling pushes the pattern forward
    const tp = terrainGeo.attributes.position, tt = t * SPEED, drift = f * 2.2;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), y = tp.getY(i);
      tp.setZ(i, Math.sin(x * 0.3 + tt * 0.45) * 0.75 + Math.cos(y * 0.28 + tt * 0.38 + drift) * 0.75 + Math.sin((x + y) * 0.13 + tt * 0.25) * 0.6);
    }
    tp.needsUpdate = true;
    terrainGeo.computeVertexNormals(); // keeps the highlights sliding across the waves

    if (composer) composer.render(); else renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
} catch (err) {
  // WebGL unavailable: the CSS gradient on <body> remains as the static fallback
  console.warn('3D scene unavailable:', err);
  canvas.style.display = 'none';
}
