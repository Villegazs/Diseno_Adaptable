// Test epigenético — interactive 3D DNA explorer (Three.js r149, global THREE)
(() => {
  'use strict';

  // ---------- Content: what the test looks at ----------
  const CATS = [
    {
      name: 'Vitaminas', color: '#FFC94D',
      desc: 'Revisa cómo está respondiendo tu cuerpo a las vitaminas que obtienes de la alimentación.',
      items: ['Vitamina A', 'Complejo B', 'Vitamina C', 'Vitamina D', 'Vitamina E'],
      why: 'participan en la energía, las defensas, la piel y la recuperación muscular.',
    },
    {
      name: 'Minerales', color: '#C7D6E6',
      desc: 'Muestra el equilibrio de los minerales que tu organismo necesita para funcionar bien.',
      items: ['Magnesio', 'Zinc', 'Hierro', 'Selenio', 'Calcio'],
      why: 'son clave para la contracción muscular, los huesos y el descanso.',
    },
    {
      name: 'Aminoácidos', color: '#B79CFF',
      desc: 'Los componentes de las proteínas, que tu cuerpo usa para construir y reparar tejidos.',
      items: ['Triptófano', 'Glutamina', 'Lisina', 'Arginina'],
      why: 'influyen en la masa muscular, la reparación de tejidos y el estado de ánimo.',
    },
    {
      name: 'Ácidos grasos', color: '#FFA36C',
      desc: 'El balance de las grasas esenciales que solo obtienes a través de lo que comes.',
      items: ['Omega 3', 'Omega 6', 'Omega 9'],
      why: 'se relacionan con la regulación de la inflamación y la salud del corazón y el cerebro.',
    },
    {
      name: 'Antioxidantes', color: '#7BE0A0',
      desc: 'Las defensas de tus células frente al desgaste diario.',
      items: ['Coenzima Q10', 'Glutatión', 'Luteína', 'Licopeno'],
      why: 'protegen a las células del estrés oxidativo asociado al envejecimiento y al ejercicio intenso.',
    },
    {
      name: 'Sensibilidades alimentarias', color: '#FF7F96',
      desc: 'Alimentos y aditivos que podrían estar generando una carga para tu organismo. No es un test de alergias.',
      items: ['Lácteos', 'Gluten', 'Aditivos', 'Azúcares'],
      why: 'identificarlos ayuda a ajustar tu alimentación de forma más precisa.',
    },
    {
      name: 'Factores ambientales', color: '#8EC9FF',
      desc: 'Interferencias del entorno que pueden afectar tu equilibrio.',
      items: ['Metales pesados', 'Químicos', 'Radiación electromagnética', 'Contaminación'],
      why: 'conocerlos te permite reducir la exposición en casa y en el trabajo.',
    },
  ];

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Panel ----------
  const list = document.getElementById('cat-list');
  const detail = document.getElementById('cat-detail');
  const stage = document.getElementById('stage');
  const el = (id) => document.getElementById(id);

  let selected = 0;
  let userTookOver = false;
  const listeners = [];

  CATS.forEach((cat, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cat-btn';
    b.style.setProperty('--c', cat.color);
    b.innerHTML = `<span class="cat-dot"></span><span>${cat.name}</span>`;
    b.addEventListener('click', () => { userTookOver = true; select(i); });
    list.appendChild(b);
  });

  function select(i) {
    selected = i;
    const cat = CATS[i];
    [...list.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    detail.style.setProperty('--c', cat.color);
    stage.style.setProperty('--c', cat.color);
    el('cat-count').textContent = `${String(i + 1).padStart(2, '0')} / ${String(CATS.length).padStart(2, '0')}`;
    el('cat-title').textContent = cat.name;
    el('cat-desc').textContent = cat.desc;
    el('cat-why').textContent = cat.why.charAt(0).toUpperCase() + cat.why.slice(1);
    el('cat-items').innerHTML = cat.items.map((t) => `<li>${t}</li>`).join('');
    detail.classList.remove('swap');
    void detail.offsetWidth; // restart the swap animation
    detail.classList.add('swap');
    listeners.forEach((fn) => fn(i));
  }

  select(0);

  // Auto-cycle through areas until the visitor interacts
  if (!reduceMotion) {
    setInterval(() => {
      if (userTookOver || document.hidden) return;
      const r = stage.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      select((selected + 1) % CATS.length);
    }, 6500);
  }

  // ---------- 3D scene ----------
  const canvas = el('dna-canvas');
  const fallback = stage.querySelector('.stage-fallback');
  const showFallback = () => {
    canvas.hidden = true;
    fallback.hidden = false;
    stage.classList.add('no-3d');
  };

  if (!window.THREE) { showFallback(); return; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    showFallback();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 18);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.PointLight(0x5fd4dd, 1.2, 40);
  rim.position.set(-6, -4, 4);
  scene.add(rim);

  // scene > tiltG (diagonal + drag tilt) > spinG (spin + lift along the axis) > helix
  const helix = new THREE.Group();
  const spinG = new THREE.Group();
  const tiltG = new THREE.Group();
  tiltG.rotation.z = -0.3; // diagonal, more dynamic
  spinG.add(helix);
  tiltG.add(spinG);
  scene.add(tiltG);

  // Helix geometry
  const N = 34, TURNS = 2.75, R = 1.6, H = 11.2;
  const angleAt = (t, phase) => t * TURNS * Math.PI * 2 + phase;
  const pointAt = (t, phase) => {
    const a = angleAt(t, phase);
    return new THREE.Vector3(R * Math.cos(a), (t - 0.5) * H, R * Math.sin(a));
  };

  const strandMat = [
    new THREE.MeshStandardMaterial({ color: 0x5fd4dd, roughness: 0.35, metalness: 0.15, emissive: 0x0b3b40 }),
    new THREE.MeshStandardMaterial({ color: 0x6f8faf, roughness: 0.4, metalness: 0.15, emissive: 0x0e1c2c }),
  ];
  [0, Math.PI].forEach((phase, s) => {
    const pts = [];
    for (let k = 0; k <= 240; k++) pts.push(pointAt(k / 240, phase));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, 0.13, 12, false), strandMat[s]);
    helix.add(tube);
  });

  const UP = new THREE.Vector3(0, 1, 0);
  const cylBetween = (a, b, radius, mat) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
    return m;
  };

  const rungMats = [
    new THREE.MeshStandardMaterial({ color: 0x2e6f8e, roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: 0x9bb8d3, roughness: 0.5 }),
  ];
  const nodeGeo = new THREE.SphereGeometry(0.17, 16, 12);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const a = pointAt(t, 0), b = pointAt(t, Math.PI);
    const mid = a.clone().lerp(b, 0.5);
    const flip = i % 2;
    helix.add(cylBetween(a, mid, 0.07, rungMats[flip]));
    helix.add(cylBetween(mid, b, 0.07, rungMats[1 - flip]));
    const na = new THREE.Mesh(nodeGeo, strandMat[0]); na.position.copy(a); helix.add(na);
    const nb = new THREE.Mesh(nodeGeo, strandMat[1]); nb.position.copy(b); helix.add(nb);
  }

  // Soft glow texture for marks
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,255,255,.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  })();

  // Epigenetic marks: one per analysed item, spread along the helix
  const labelsLayer = el('stage-labels');
  const order = [];
  const maxItems = Math.max(...CATS.map((c) => c.items.length));
  for (let j = 0; j < maxItems; j++) CATS.forEach((c, k) => { if (c.items[j]) order.push([k, j]); });

  const marks = [];
  const headGeo = new THREE.SphereGeometry(0.26, 24, 16);
  order.forEach(([k, j], g) => {
    const cat = CATS[k];
    const i = Math.min(N - 1, Math.floor((g + 0.5) * N / order.length));
    const side = g % 2;
    const t = i / (N - 1);
    const phase = side ? Math.PI : 0;
    const base = pointAt(t, phase);
    const out = new THREE.Vector3(base.x, 0, base.z).normalize();
    const tip = base.clone().addScaledVector(out, 1.05);
    const color = new THREE.Color(cat.color);

    const group = new THREE.Group();
    const stalkMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, transparent: true });
    const stalk = cylBetween(base, tip, 0.035, stalkMat);
    const headMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.3, transparent: true });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.copy(tip);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.copy(tip);
    glow.scale.setScalar(1.6);
    group.add(stalk, head, glow);
    helix.add(group);

    const label = document.createElement('span');
    label.className = 'stage-label';
    label.textContent = cat.items[j];
    label.style.setProperty('--c', cat.color);
    labelsLayer.appendChild(label);

    head.userData.markIndex = marks.length;
    marks.push({ cat: k, head, stalk, glow, label, angle: angleAt(t, phase), y: base.y, s: 0.8, o: 1 });
  });

  // Floating particles
  const pCount = 260;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 22;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x5fd4dd, size: 0.06, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(particles);

  // ---------- Motion state ----------
  let rot = 0, rotTarget = 0, tilt = 0, tiltTarget = 0, lift = 0, liftTarget = 0;
  let lastInteraction = -Infinity;

  // Turn the helix so the selected area's first mark faces the viewer
  function focus(k) {
    const m = marks.find((mk) => mk.cat === k);
    if (!m) return;
    const want = m.angle - Math.PI / 2;
    rotTarget = want + Math.PI * 2 * Math.round((rotTarget - want) / (Math.PI * 2));
    liftTarget = -m.y * 0.4;
  }
  listeners.push(focus);
  focus(selected);

  // ---------- Pointer: drag to rotate, tap a mark to select ----------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const heads = marks.map((m) => m.head);
  let drag = null;
  let hovered = -1;

  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(heads, false)[0];
    return hit ? hit.object.userData.markIndex : -1;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    drag = { x: ev.clientX, y: ev.clientY, moved: 0, id: ev.pointerId };
    canvas.setPointerCapture(ev.pointerId);
    lastInteraction = performance.now();
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (drag) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = ev.clientX; drag.y = ev.clientY;
      rotTarget -= dx * 0.01;
      tiltTarget = Math.max(-0.45, Math.min(0.45, tiltTarget + dy * 0.004));
      lastInteraction = performance.now();
      if (drag.moved > 6) { userTookOver = true; stage.classList.add('grabbing'); }
    } else if (ev.pointerType === 'mouse') {
      hovered = pick(ev);
      canvas.style.cursor = hovered >= 0 ? 'pointer' : 'grab';
    }
  });
  const endDrag = (ev) => {
    if (!drag) return;
    if (drag.moved <= 6) {
      const idx = pick(ev);
      if (idx >= 0) { userTookOver = true; select(marks[idx].cat); }
    }
    drag = null;
    stage.classList.remove('grabbing');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { drag = null; stage.classList.remove('grabbing'); });
  canvas.addEventListener('pointerleave', () => { hovered = -1; });

  // ---------- Size ----------
  let W = 1, Hh = 1;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); Hh = Math.max(1, r.height);
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    camera.position.z = camera.aspect < 0.85 ? 23.5 : camera.aspect < 1.1 ? 21 : 19.5;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  // ---------- Loop (only while visible) ----------
  let running = false;
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }, { rootMargin: '100px' }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

  const v = new THREE.Vector3();
  const clock = new THREE.Clock();
  const lerp = (a, b, f) => a + (b - a) * f;

  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    const f = 1 - Math.pow(0.0025, dt); // frame-rate independent easing

    // Gentle idle spin a few seconds after the last interaction
    if (!reduceMotion && !drag && performance.now() - lastInteraction > 4000) rotTarget += dt * 0.12;

    rot = lerp(rot, rotTarget, f);
    tilt = lerp(tilt, tiltTarget, f);
    lift = lerp(lift, liftTarget, f);
    spinG.rotation.y = rot;
    spinG.position.y = lift;
    tiltG.rotation.x = tilt;
    if (!reduceMotion) {
      particles.rotation.y = time * 0.02;
      particles.position.y = Math.sin(time * 0.3) * 0.2;
    }

    marks.forEach((m, idx) => {
      const on = m.cat === selected;
      const hot = idx === hovered;
      const pulse = on && !reduceMotion ? Math.sin(time * 3 + idx) * 0.08 : 0;
      m.s = lerp(m.s, on ? 1.6 + pulse : hot ? 1.2 : 0.62, f);
      m.o = lerp(m.o, on || hot ? 1 : 0.18, f);
      m.head.scale.setScalar(m.s);
      m.head.material.opacity = m.o;
      m.head.material.emissiveIntensity = on ? 0.9 : 0.4;
      m.stalk.material.opacity = m.o;
      m.glow.material.opacity = lerp(m.glow.material.opacity, on ? 0.85 : hot ? 0.4 : 0, f);
      m.glow.scale.setScalar(1.8 * m.s);

      // HTML label for the selected area (and hovered mark)
      if (on || hot) {
        m.head.getWorldPosition(v);
        const facing = v.z; // toward camera = positive
        v.project(camera);
        const x = (v.x * 0.5 + 0.5) * W;
        const y = (-v.y * 0.5 + 0.5) * Hh;
        const alpha = Math.max(0, Math.min(1, (facing + 1.4) / 1.8));
        m.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        m.label.style.opacity = alpha.toFixed(2);
        m.label.style.zIndex = String(Math.round(facing * 10) + 50);
      } else if (m.label.style.opacity !== '0') {
        m.label.style.opacity = '0';
      }
    });

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(frame);
  }
  start();
})();
