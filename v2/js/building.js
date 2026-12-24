// The building at blue hour. Every bay is a real room: a box whose back wall is a project
// photograph and whose side walls, floor and ceiling carry the edges of that photograph forward.
import * as THREE from '../../vendor/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const W = 3.24, H = 2.16, D = 2.3, SLAB = 0.34, FIN = 0.16; // one bay, in metres-ish units
const CW = W + FIN, CH = H + SLAB;
const FOV = 26;

export function createBuilding(canvas, { rooms, target, base, onHover, onReady }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  const bld = new THREE.Group(); scene.add(bld);

  const rows = rooms.length, cols = rooms[0].length;
  const cx = (c) => (c - (cols - 1) / 2) * CW;
  const cy = (r) => -r * CH; // row 0 is the top floor

  /* light: cool sky from above, a last warm edge from the west */
  scene.add(new THREE.HemisphereLight(0xc4d2f0, 0x47557c, 2.1));
  const west = new THREE.DirectionalLight(0xffd9bd, 1.1); west.position.set(-30, 9, 22); scene.add(west);

  /* rooms */
  const vert = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
  const frag = `
    uniform sampler2D map; uniform float lit; uniform float has; uniform float strip; varying vec3 vP;
    const vec3 S = vec3(${W.toFixed(3)}, ${H.toFixed(3)}, ${D.toFixed(3)});
    void main(){
      vec3 q = vP / S + 0.5;            // 0..1 inside the room, z = 1 at the glass
      float t = q.z;                    // 0 at the back wall
      vec2 uv = q.xy; float shade = 1.0;
      if (t > 0.002) {
        float k = t * strip;            // mirror a strip of the photo onto the adjoining surface
        if (q.x < 0.002) { uv.x = k; shade = 0.72; }
        else if (q.x > 0.998) { uv.x = 1.0 - k; shade = 0.66; }
        else if (q.y > 0.998) { uv.y = 1.0 - k; shade = 0.6; }
        else { uv.y = k; shade = 0.82; }
        shade *= 1.0 - 0.45 * t;
      }
      vec3 c = texture2D(map, uv).rgb;
      float corner = smoothstep(0.0, 0.10, t) * 0.12 + 0.88;
      if (t > 0.002) shade *= corner;
      float g = dot(c, vec3(0.3, 0.59, 0.11));
      vec3 off = mix(vec3(0.045,0.075,0.15), vec3(0.16,0.22,0.36), g) * (0.7 + 0.3 * shade);
      vec3 on = c * shade * vec3(1.08, 1.03, 0.96);
      gl_FragColor = vec4(mix(off, on, lit * has), 1.0);
      #include <colorspace_fragment>
    }`;
  const loader = new THREE.TextureLoader();
  const roomGeo = new THREE.BoxGeometry(W, H, D);
  const blank = new THREE.DataTexture(new Uint8Array([60, 80, 120, 255]), 1, 1); blank.needsUpdate = true;
  const cells = [];
  let loaded = 0; const total = rows * cols;
  rooms.forEach((line, r) => line.forEach((room, c) => {
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: blank }, lit: { value: 0 }, has: { value: 0 }, strip: { value: room.img.endsWith('design-1') ? 0.012 : 0.16 } }, vertexShader: vert, fragmentShader: frag, side: THREE.BackSide });
    const m = new THREE.Mesh(roomGeo, mat);
    m.position.set(cx(c), cy(r), -D / 2);
    bld.add(m);
    const isT = r === target[0] && c === target[1];
    const cell = { m, r, c, room, lit: 0, goal: 0, on: room.on !== false, at: 0, isT };
    m.userData.cell = cell; cells.push(cell);
    const set = (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; mat.uniforms.map.value = tex; mat.uniforms.has.value = 1; };
    const done = () => { loaded++; if (loaded === total) onReady && onReady(); };
    loader.load(`${base}thumb/${room.img}.webp`, (t) => { set(t); done(); if (isT) loader.load(`${base}img/${room.img}.webp`, set); }, undefined, done);
  }));

  /* structure: slabs, fins, roof, side wall */
  const conc = new THREE.MeshLambertMaterial({ color: 0xaebbd2 });
  const concD = new THREE.MeshLambertMaterial({ color: 0x7788ab });
  const BW = cols * CW + FIN, box = (w, h, d, x, y, z, mat = conc) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); bld.add(m); return m; };
  for (let r = 0; r <= rows; r++) {
    const y = cy(r) + H / 2 + SLAB / 2;
    box(BW + 1.1, SLAB - 0.05, D + 9, 0, y, -(D + 9) / 2 + 0.55);
  }
  for (let c = 0; c <= cols; c++) box(FIN, rows * CH, 0.5, (c - cols / 2) * CW, cy(0) + H / 2 - (rows * CH) / 2, 0.06);
  for (let c = 0; c <= cols; c++) box(FIN - 0.05, rows * CH, D, (c - cols / 2) * CW, cy(0) + H / 2 - (rows * CH) / 2, -D / 2 - 0.2, concD);
  // flank walls, set back from the slab edge
  [-1, 1].forEach((s) => box(0.3, rows * CH, 8.4, s * (BW / 2 + 0.02), cy(0) + H / 2 - (rows * CH) / 2, -D - 4.2, concD));
  // balustrades: a thin rail across every floor
  const railMat = new THREE.MeshBasicMaterial({ color: 0xc6d2ee, transparent: true, opacity: 0.5 });
  for (let r = 0; r < rows; r++) box(BW + 0.9, 0.025, 0.025, 0, cy(r) - H / 2 + 0.44, 0.5, railMat);
  // roof: parapet, plant room, a terrace of trees
  const top = cy(0) + H / 2 + SLAB;
  box(BW + 1.1, 0.03, 0.03, 0, top + 0.5, 0.45, railMat);
  box(5.4, 1.5, 4, cx(cols - 2) + 0.4, top + 0.75, -5.5, concD);
  box(6.2, 0.14, 4.8, cx(cols - 2) + 0.4, top + 1.56, -5.5);
  const leaf = new THREE.MeshLambertMaterial({ color: 0x55806f }), trunk = new THREE.MeshLambertMaterial({ color: 0x33405c });
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9; i++) {
    const x = cx(0) - 1.2 + i * 1.75 + rnd() * 0.7, z = -1.2 - rnd() * 2.6, h = 0.55 + rnd() * 0.5;
    box(0.05, h, 0.05, x, top + h / 2, z, trunk);
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 + rnd() * 0.2, 2), leaf); s.position.set(x + (rnd() - 0.5) * 0.5, top + h + rnd() * 0.4, z + (rnd() - 0.5) * 0.5); bld.add(s); }
  }

  /* the city behind: hazed blocks with a few windows on */
  const cityTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#5f73a3'; g.fillRect(0, 0, 128, 256);
    for (let y = 6; y < 250; y += 12) for (let x = 6; x < 120; x += 11) { const q = rnd(); g.fillStyle = q > 0.86 ? '#ffd58c' : q > 0.6 ? '#7387b6' : '#52669a'; g.fillRect(x, y, 6, 7); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  for (let i = 0; i < 26; i++) {
    const w = 5 + rnd() * 9, h = 22 + rnd() * 30, z = -45 - rnd() * 60;
    const t = cityTex.clone(); t.needsUpdate = true; t.repeat.set(w / 7, h / 13); t.offset.set(rnd(), 0);
    const far = clamp((-z - 45) / 60);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0x8b98bd).lerp(new THREE.Color(0xc4bfd0), far), transparent: true, opacity: 0.46 - 0.2 * far }));
    m.position.set(-75 + i * 6 + rnd() * 4, -20 + h * 0.5 - rnd() * 5, z); scene.add(m);
  }

  /* camera: a shift lens, so verticals stay vertical like an architectural photograph */
  const a = { p: new THREE.Vector3(), yaw: 0, sx: 0, sy: 0 }, b = { p: new THREE.Vector3() };
  let w = 1, h = 1, progress = 0, active = true, clock = 0, last = 0, started = false, mx = 0, my = 0, tx = 0, ty = 0;
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const T = cells.find((k) => k.isT);
  function resize() {
    w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const wide = camera.aspect > 1;
    const span = wide ? BW * 1.02 : CW * 3.5; // how much building the opening frame holds
    const d = span / (2 * tan * camera.aspect);
    const mid = wide ? 0 : T.m.position.x;
    a.yaw = wide ? 0.3 : 0.22;
    a.p.set(mid + Math.sin(a.yaw) * d, cy(2) + 0.2, Math.cos(a.yaw) * d);
    // put the roof line a set way down the frame
    const roof = wide ? -0.02 : 0.02; // in clip space, +1 is the top edge
    a.sy = (top - a.p.y) / (d * tan) - roof;
    b.p.set(T.m.position.x, T.m.position.y, -D + Math.min(H / 2 / tan, W / 2 / (tan * camera.aspect)));
  }

  /* pointer: rooms you pass over switch on */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9); let hov = null, inside = false;
  const move = (e) => { const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / w) * 2 - 1, -((e.clientY - r.top) / h) * 2 + 1); tx = ptr.x; ty = ptr.y; inside = true; move.x = e.clientX; move.y = e.clientY; };
  canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', () => { inside = false; });

  function place(k) {
    const e = ease(k);
    camera.position.lerpVectors(a.p, b.p, e);
    // come round to the room early, then travel straight in
    const turn = ease(clamp(k * 1.25));
    camera.position.x = lerp(a.p.x, b.p.x, turn) + mx * 1.1 * (1 - e);
    camera.position.y = lerp(a.p.y, b.p.y, turn) + my * 0.5 * (1 - e);
    camera.rotation.set(0, lerp(a.yaw, 0, turn), 0);
    camera.updateProjectionMatrix();
    const s = a.sy * (1 - turn);
    camera.projectionMatrix.elements[9] = s;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function frame(now, still) {
    if (!active && !still) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (started) clock += dt;
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    place(progress);
    if (inside && progress < 0.35) {
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(cells.map((c) => c.m), false)[0];
      const n = hit ? hit.object.userData.cell : null;
      if (n !== hov) { hov = n; }
      if (hov) hov.goal = 1;
      onHover && onHover(hov && hov.room.cap ? { ...hov.room, x: move.x, y: move.y } : null);
    } else if (hov) { hov = null; onHover && onHover(null); }
    canvas.style.cursor = hov && hov.room.href ? 'pointer' : '';
    for (const c of cells) {
      if (c.on && clock > c.at) c.goal = 1;
      let g = c.goal; if (c === hov) g = 1.12;
      c.lit = still ? (c.on ? 1 : 0) : c.lit + (g - c.lit) * Math.min(1, dt * (c === hov ? 9 : 3.6));
      c.m.material.uniforms.lit.value = c.lit;
    }
    renderer.render(scene, camera);
  }
  canvas.addEventListener('click', () => { if (hov && hov.room.href) location.href = hov.room.href; });

  // lights come on outwards from the room we are going to enter
  cells.forEach((c) => { c.at = c.isT ? 0.15 : 0.5 + Math.hypot(c.r - T.r, (c.c - T.c) * 0.8) * 0.2 + rnd() * 0.7; });
  resize();
  return { frame, resize, start() { started = true; }, setProgress(p) { progress = clamp(p); }, setActive(v) { active = v; } };
}
