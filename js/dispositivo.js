// Test epigenético — animated 3D model of the hair scanner, in four steps
// (Three.js r149, global THREE). Everything is built in code: no model files.
(() => {
  'use strict';

  const stage = document.getElementById('device-stage');
  if (!stage) return;

  const canvas = document.getElementById('device-canvas');
  const label = document.getElementById('device-label');
  const fallback = stage.querySelector('.stage-fallback');
  const playBtn = document.getElementById('play-toggle');
  const stepBtns = [...document.querySelectorAll('#device-steps .step-btn')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const STEP_DUR = [6, 5.5, 6, 6.5]; // seconds per step
  const LABELS = ['4 cabellos con raíz', 'Placa de lectura en espiral', 'Laboratorio · Alemania', 'Informe por áreas'];
  const CAT_COLORS = ['#FFC94D', '#C7D6E6', '#B79CFF', '#FFA36C', '#7BE0A0', '#FF7F96', '#8EC9FF'];

  let step = 0;
  let stepT = 0;
  let playing = !reduceMotion;

  // ---------- Step UI ----------
  function setStep(i) {
    step = i;
    stepT = reduceMotion ? STEP_DUR[i] - 0.01 : 0; // reduced motion: jump to each step's end state
    stepBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    label.style.opacity = '0';
  }
  stepBtns.forEach((b, i) => b.addEventListener('click', () => setStep(i)));

  const setPlaying = (p) => {
    playing = p;
    playBtn.classList.toggle('is-paused', !p);
    playBtn.setAttribute('aria-label', p ? 'Pausar animación' : 'Reproducir animación');
  };
  playBtn.addEventListener('click', () => setPlaying(!playing));
  setPlaying(playing);
  setStep(0);

  // ---------- 3D setup ----------
  let renderer = null;
  if (window.THREE) {
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (e) { renderer = null; }
  }
  if (!renderer) {
    canvas.hidden = true;
    fallback.hidden = false;
    stage.classList.add('no-3d');
  }

  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const lerp = (a, b, f) => a + (b - a) * f;

  let scene, camera, world, parts;
  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    parts = buildScene();
  }

  function buildScene() {
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd9ccb6, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 0.75);
    sun.position.set(5, 9, 6);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbfe6ec, 0.35);
    fill.position.set(-6, 3, -4);
    scene.add(fill);

    world = new THREE.Group();
    scene.add(world);

    // Soft contact shadow
    const shadowTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(128, 128, 20, 128, 128, 128);
      grd.addColorStop(0, 'rgba(15,43,71,.35)');
      grd.addColorStop(1, 'rgba(15,43,71,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    })();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ toneMapped: false, map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.005;
    world.add(shadow);

    // --- Scanner body: a soft white puck (lathe profile)
    const profile = [
      [0, 0], [2.15, 0], [2.36, 0.06], [2.46, 0.22], [2.46, 0.46], [2.38, 0.62], [2.2, 0.7], [0, 0.7],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(profile, 128),
      new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.38, metalness: 0 }),
    );
    world.add(body);

    // Reading plate + rim
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 0.04, 96),
      new THREE.MeshStandardMaterial({ color: 0xb4bec8, roughness: 0.5 }),
    );
    plate.position.y = 0.715;
    world.add(plate);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.045, 12, 96), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.72;
    world.add(rim);

    // Concentric coil rings (light up during the scan)
    const rings = [];
    for (let i = 0; i < 9; i++) {
      const r = 0.2 + i * 0.135;
      const mat = new THREE.MeshStandardMaterial({ color: 0x2f8c99, emissive: 0x45a9b8, emissiveIntensity: 0.15, roughness: 0.4 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 8, 96), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.742;
      world.add(ring);
      rings.push(ring);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), rings[0].material);
    core.position.y = 0.745;
    world.add(core);

    // Status LEDs near the front edge
    const leds = [];
    for (let j = 0; j < 6; j++) {
      const a = -0.25 + j * 0.11;
      const mat = new THREE.MeshStandardMaterial({ color: 0x39d98a, emissive: 0x39d98a, emissiveIntensity: 0.2 });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), mat);
      led.position.set(Math.cos(a) * 1.9, 0.705, Math.sin(a) * 1.9);
      world.add(led);
      leds.push(led);
    }

    // Port + cable at the back
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6 });
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.3), dark);
    port.position.set(0, 0.32, -2.42);
    world.add(port);
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.32, -2.55), new THREE.Vector3(0, 0.16, -3.3),
      new THREE.Vector3(1.2, 0.06, -4.3), new THREE.Vector3(3.6, 0.06, -4.9), new THREE.Vector3(6, 0.06, -5.2),
    ]);
    world.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 80, 0.07, 10, false), dark));

    // Clear lid resting beside the scanner
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 0.05, 72),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.28 }),
    );
    lid.position.set(-3.3, 0.03, 1.3);
    world.add(lid);

    // --- Hair sample: 4 strands with follicle bulbs
    const hair = new THREE.Group();
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3a2a21, roughness: 0.55, emissive: 0x45a9b8, emissiveIntensity: 0 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xead9c6, roughness: 0.5 });
    [-0.13, -0.045, 0.045, 0.13].forEach((z0, i) => {
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const x = -0.95 + (1.9 * k) / 10;
        pts.push(new THREE.Vector3(x, 0.012 + Math.sin(k * 0.7 + i) * 0.006, z0 + Math.sin(k * 0.85 + i * 1.7) * 0.035));
      }
      hair.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.014, 6, false), hairMat));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), bulbMat);
      bulb.position.copy(pts[0]);
      hair.add(bulb);
    });
    world.add(hair);

    // Tweezers (tips at the group's origin)
    const tweezers = new THREE.Group();
    const twMat = new THREE.MeshStandardMaterial({ color: 0x1f6f5a, roughness: 0.35, metalness: 0.1, transparent: true });
    const armGeo = new THREE.BoxGeometry(2.4, 0.035, 0.09);
    armGeo.translate(1.2, 0, 0);
    const armA = new THREE.Mesh(armGeo, twMat);
    const armB = new THREE.Mesh(armGeo, twMat);
    tweezers.add(armA, armB);
    tweezers.rotation.set(0, -0.5, 0.95);
    world.add(tweezers);

    // Scan sweep ring
    const sweep = new THREE.Mesh(
      new THREE.RingGeometry(0.93, 1, 96),
      new THREE.MeshBasicMaterial({ toneMapped: false, color: 0x5fd4dd, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    sweep.rotation.x = -Math.PI / 2;
    sweep.position.y = 0.76;
    world.add(sweep);

    // --- Lab globe
    const globe = new THREE.Group();
    globe.position.set(3.1, 3.3, -1.6);
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.82, 32, 24), new THREE.MeshStandardMaterial({ color: 0xfbf8f3, roughness: 0.6 })));
    globe.add(new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.9, 2),
      new THREE.MeshBasicMaterial({ toneMapped: false, color: 0x1c6c79, wireframe: true, transparent: true, opacity: 0.55 }),
    ));
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.012, 6, 96), new THREE.MeshBasicMaterial({ toneMapped: false, color: 0x45a9b8 }));
    orbit.rotation.x = Math.PI / 2.4;
    globe.add(orbit);
    globe.scale.setScalar(0.001);
    world.add(globe);

    // Data particles flowing from the plate to the globe
    const dataCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.85, 0), new THREE.Vector3(0.6, 4.2, 0.2), globe.position.clone());
    const P = 34;
    const particles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false, color: 0x1c9aaa }), P);
    particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    world.add(particles);
    const phases = Array.from({ length: P }, (_, i) => i / P);

    // --- Report card (billboard)
    const card = new THREE.Group();
    card.position.set(2.5, 2.5, 0.8);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9), new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xffffff, side: THREE.DoubleSide }));
    const cardShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9), new THREE.MeshBasicMaterial({ toneMapped: false, color: 0x0f2b47, transparent: true, opacity: 0.12 }));
    cardShadow.position.set(0.08, -0.1, -0.03);
    card.add(cardShadow, paper);
    const titleBar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.13, 0.01), new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(0x0f2b47).convertSRGBToLinear() }));
    titleBar.position.set(-0.375, 1.1, 0.02);
    const subBar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.07, 0.01), new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(0xb4bec8).convertSRGBToLinear() }));
    subBar.position.set(-0.6, 0.9, 0.02);
    card.add(titleBar, subBar);
    const bars = [];
    const values = [0.78, 0.56, 0.86, 0.42, 0.68, 0.6, 0.5];
    const barGeo = new THREE.BoxGeometry(1, 0.15, 0.012);
    barGeo.translate(0.5, 0, 0);
    CAT_COLORS.forEach((c, i) => {
      const y = 0.6 - i * 0.27;
      const track = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xede5d8 }));
      track.position.set(-0.85, y, 0.015);
      track.scale.x = 1.7;
      const bar = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(c) }));
      bar.position.set(-0.85, y, 0.025);
      bar.scale.x = 0.001;
      card.add(track, bar);
      bars.push({ bar, value: values[i] });
    });
    card.scale.setScalar(0.001);
    world.add(card);

    return { rings, leds, hair, hairMat, tweezers, armA, armB, twMat, sweep, globe, particles, dataCurve, phases, card, bars };
  }

  // ---------- Camera choreography ----------
  const CAMS = [
    { pos: [0.8, 5.2, 8.6], look: [0, 1.3, 0] },
    { pos: [0.3, 7.4, 4.6], look: [0, 0.5, 0] },
    { pos: [-2, 5.2, 10.8], look: [1.3, 1.8, -0.6] },
    { pos: [0.4, 4, 9.4], look: [1.5, 2, 0.4] },
  ];
  const camPos = renderer ? new THREE.Vector3(...CAMS[0].pos) : null;
  const camLook = renderer ? new THREE.Vector3(...CAMS[0].look) : null;
  const tmpA = renderer ? new THREE.Vector3() : null;
  const tmpB = renderer ? new THREE.Vector3() : null;
  let distScale = 1;

  // ---------- Drag to orbit ----------
  let yaw = 0, yawTarget = 0, drag = null;
  if (renderer) {
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); stage.classList.add('grabbing'); });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      yawTarget += (e.clientX - drag.x) * 0.008;
      drag.x = e.clientX;
    });
    const end = () => { drag = null; stage.classList.remove('grabbing'); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  // ---------- Size ----------
  let W = 1, H = 1;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    if (!renderer) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    distScale = camera.aspect < 0.7 ? 1.45 : camera.aspect < 1.15 ? 1.2 : 1;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  // ---------- Per-frame scene state ----------
  const dummy = renderer ? new THREE.Object3D() : null;
  const labelAnchor = renderer ? new THREE.Vector3() : null;

  function updateScene(dt, time) {
    const p = parts;
    const f = 1 - Math.pow(0.002, dt);

    // Hair descent + tweezers (step 0); resting otherwise
    const drop = step === 0 ? ease((stepT - 0.4) / 2.2) : 1;
    p.hair.position.y = lerp(3.2, 0.74, drop);
    p.hair.rotation.y = lerp(0.6, 0.15, drop);
    const release = step === 0 ? ease((stepT - 2.8) / 1.2) : 1;
    p.tweezers.visible = step === 0 && release < 1;
    if (p.tweezers.visible) {
      p.tweezers.position.set(0.45, p.hair.position.y + 0.03 + release * 2.4, 0.05 - release * 0.4);
      const open = 0.045 + release * 0.08;
      p.armA.rotation.y = open; p.armB.rotation.y = -open;
      p.armA.position.z = 0.02; p.armB.position.z = -0.02;
      p.twMat.opacity = 1 - release;
    }

    // Coil rings + LEDs
    p.rings.forEach((ring, i) => {
      let target = 0.15;
      if (step === 1) target = 0.25 + Math.pow(Math.max(0, Math.sin(time * 5 - i * 0.9)), 2) * 1.6;
      else if (step === 2) target = 0.75;
      else if (step === 3) target = 0.35;
      ring.material.emissiveIntensity = lerp(ring.material.emissiveIntensity, target, step === 1 ? 0.5 : f);
    });
    p.leds.forEach((led, j) => {
      let target = j === 0 ? 0.9 : 0.12;
      if (step === 1) target = Math.floor(time * 7) % 6 === j ? 2.2 : 0.25;
      if (step === 2) target = (Math.floor(time * 3) + j) % 2 ? 1.2 : 0.3;
      led.material.emissiveIntensity = target;
    });
    p.hairMat.emissiveIntensity = step === 1 ? 0.25 + Math.sin(time * 6) * 0.2 : lerp(p.hairMat.emissiveIntensity, 0, f);

    // Scan sweep
    if (step === 1) {
      const c = (time % 1.6) / 1.6;
      p.sweep.scale.setScalar(0.15 + c * 1.35);
      p.sweep.material.opacity = (1 - c) * 0.75;
    } else {
      p.sweep.material.opacity = lerp(p.sweep.material.opacity, 0, f);
    }

    // Globe + data particles (step 2)
    const globeOn = step === 2 ? 1 : step === 3 ? 0.45 : 0.001;
    p.globe.scale.setScalar(lerp(p.globe.scale.x, globeOn, f));
    p.globe.rotation.y += dt * 0.4;
    const flow = step === 2 ? clamp01((stepT - 0.6) / 0.6) : 0;
    p.phases.forEach((ph, i) => {
      const u = (time * 0.32 + ph) % 1;
      p.dataCurve.getPoint(u, dummy.position);
      const s = flow * Math.sin(u * Math.PI) * (0.7 + 0.3 * Math.sin(i * 12.9));
      dummy.scale.setScalar(Math.max(s, 0.0001));
      dummy.updateMatrix();
      p.particles.setMatrixAt(i, dummy.matrix);
    });
    p.particles.instanceMatrix.needsUpdate = true;

    // Report card (step 3)
    const cardOn = step === 3 ? 1 : 0.001;
    p.card.scale.setScalar(lerp(p.card.scale.x, cardOn, f));
    p.card.quaternion.copy(camera.quaternion);
    p.bars.forEach((b, i) => {
      const grow = step === 3 ? ease((stepT - 0.6 - i * 0.18) / 0.9) : 0;
      b.bar.scale.x = Math.max(0.001, 1.7 * b.value * grow);
    });

    // Camera: lerp toward this step's framing (scaled out on narrow screens)
    const cam = CAMS[step];
    tmpA.set(...cam.look);
    tmpB.set(...cam.pos).sub(tmpA).multiplyScalar(distScale).add(tmpA);
    camPos.lerp(tmpB, 1 - Math.pow(0.08, dt));
    camLook.lerp(tmpA, 1 - Math.pow(0.08, dt));
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    // Orbit: user drag + gentle idle sway
    yaw = lerp(yaw, yawTarget, 1 - Math.pow(0.001, dt));
    world.rotation.y = yaw + (reduceMotion ? 0 : Math.sin(time * 0.35) * 0.12);

    // Floating label for the current step
    if (step === 0) labelAnchor.set(-0.95, p.hair.position.y + 0.05, 0);
    else if (step === 1) labelAnchor.set(-1.0, 0.78, 0.4);
    else if (step === 2) labelAnchor.set(p.globe.position.x - 0.6, p.globe.position.y + 0.7, p.globe.position.z);
    else labelAnchor.set(p.card.position.x - 0.9, p.card.position.y + 1.3, p.card.position.z);
    world.localToWorld(labelAnchor);
    labelAnchor.project(camera);
    const x = (labelAnchor.x * 0.5 + 0.5) * W;
    const y = (-labelAnchor.y * 0.5 + 0.5) * H;
    label.textContent = LABELS[step];
    label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    label.style.opacity = stepT > 0.9 || reduceMotion ? '1' : '0';
  }

  // ---------- Loop: timeline always; 3D only while visible ----------
  let visible = true;
  let last = performance.now();
  let time = 0;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '80px' }).observe(stage);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden) return;

    time += dt;
    if (playing) {
      stepT += dt;
      if (stepT >= STEP_DUR[step]) setStep((step + 1) % STEP_DUR.length);
    } else if (!reduceMotion) {
      stepT = Math.min(stepT + dt, STEP_DUR[step] - 0.01); // finish the current step's motion, then hold
    }
    const pct = reduceMotion ? 100 : Math.min(100, (stepT / STEP_DUR[step]) * 100);
    stepBtns[step].style.setProperty('--progress', `${pct.toFixed(1)}%`);

    if (renderer) {
      updateScene(dt, time);
      renderer.render(scene, camera);
    }
  }
  requestAnimationFrame(frame);
})();
