/* ============================================================
   Lab 场景：星空天穹 + 悬浮托盘 + 圆盘棋子 + 瞄准/撞击特效
   只依赖 three 核心。物理在 board 平面 (x,z) 上做，这里只负责画。
   ============================================================ */
import * as THREE from '../../vendor/three.module.min.js';

export const HALF = 4.0;          // 托盘半宽（棋盘坐标）
const TRAY = HALF + 0.34;         // 托盘外沿

const CREAM = 0xe9dcbe;
const INK = 0x161c31;
const GOLD = 0xd8b46a;

/* ---------------- 程序化贴图 ---------------- */
function trayTexture(size = 640) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  // 底色：夜蓝到墨黑的洗刷
  const bg = g.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#141c33');
  bg.addColorStop(0.45, '#0d1426');
  bg.addColorStop(1, '#101a30');
  g.fillStyle = bg;
  g.fillRect(0, 0, size, size);
  // 笔触
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const w = 26 + Math.random() * 90, h = 5 + Math.random() * 13;
    g.save();
    g.translate(x, y);
    g.rotate((Math.random() - 0.5) * 0.9);
    g.globalAlpha = 0.07 + Math.random() * 0.13;
    g.fillStyle = Math.random() < 0.55 ? '#3d6098' : '#0a1122';
    g.beginPath();
    g.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  // 淡金边框
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(232,199,132,0.5)';
  g.lineWidth = 4;
  g.strokeRect(12, 12, size - 24, size - 24);
  g.strokeStyle = 'rgba(232,199,132,0.16)';
  g.lineWidth = 1.4;
  g.strokeRect(28, 28, size - 56, size - 56);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const GLYPH = { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' };
const LETTER = { p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' };

function glyphTexture(type, side) {
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 ${size * 0.68}px "DejaVu Serif", "Songti SC", Georgia, serif`;
  const ch = GLYPH[type] || '?';
  if (g.measureText(ch).width < size * 0.2) g.font = `600 ${size * 0.56}px Georgia, serif`;
  const use = g.font.indexOf('Georgia') >= 0 ? LETTER[type] : ch;
  g.fillStyle = side === 'w' ? 'rgba(22,28,49,0.82)' : 'rgba(238,214,158,0.9)';
  g.fillText(use, size / 2, size * 0.54);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------------- 场景 ---------------- */
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: false, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x05070f, 1);
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  if ('toneMapping' in renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1024, 0.016);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 220);

  /* 天穹 */
  const skyTex = new THREE.TextureLoader().load('./assets/sky.jpg');
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(90, 40, 26),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);

  /* 光 */
  scene.add(new THREE.HemisphereLight(0x6f8dd0, 0x0a0f1e, 0.95));
  const key = new THREE.DirectionalLight(0xffe9c2, 1.7);
  key.position.set(3.4, 9.5, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -7; key.shadow.camera.right = 7;
  key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
  key.shadow.bias = -0.0012;
  key.shadow.radius = 2;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x7fa6e8, 0.5);
  fill.position.set(-5, 4.5, -4);
  scene.add(fill);

  /* 托盘 */
  const root = new THREE.Group();
  scene.add(root);

  const trayTex = trayTexture();
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(TRAY * 2, 0.16, TRAY * 2),
    new THREE.MeshStandardMaterial({
      map: trayTex, roughness: 0.74, metalness: 0.08, color: 0xb9c4dd,
      emissive: new THREE.Color(0x0b1428), emissiveIntensity: 1,
    }),
  );
  top.position.y = -0.08;
  top.receiveShadow = true;
  root.add(top);

  const under = new THREE.Mesh(
    new THREE.BoxGeometry(TRAY * 2 - 0.5, 0.5, TRAY * 2 - 0.5),
    new THREE.MeshStandardMaterial({ color: 0x080d19, roughness: 0.95, metalness: 0.1 }),
  );
  under.position.y = -0.41;
  root.add(under);

  /* 托盘边缘：一圈淡金光 */
  const edgeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-TRAY, 0.012, -TRAY), new THREE.Vector3(TRAY, 0.012, -TRAY),
    new THREE.Vector3(TRAY, 0.012, TRAY), new THREE.Vector3(-TRAY, 0.012, TRAY),
    new THREE.Vector3(-TRAY, 0.012, -TRAY),
  ]);
  const edge = new THREE.Line(edgeGeo, new THREE.LineBasicMaterial({
    color: 0xf0cf90, transparent: true, opacity: 0.62, fog: false,
  }));
  root.add(edge);

  /* 棋盘网格（很淡，只为读距离） */
  const grid = new THREE.Group();
  const gridMat = new THREE.LineBasicMaterial({ color: 0x9db6e8, transparent: true, opacity: 0.13 });
  for (let i = -4; i <= 4; i++) {
    const a = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(i, 0.006, -HALF), new THREE.Vector3(i, 0.006, HALF)]);
    const b = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-HALF, 0.006, i), new THREE.Vector3(HALF, 0.006, i)]);
    grid.add(new THREE.Line(a, gridMat), new THREE.Line(b, gridMat));
  }
  root.add(grid);

  /* 棋子 */
  const pieces = new THREE.Group();
  root.add(pieces);

  const bodyGeo = {};
  const rimGeo = {};
  const capGeo = {};
  const whiteMat = new THREE.MeshStandardMaterial({
    color: CREAM, roughness: 0.52, metalness: 0.18,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x18203a, roughness: 0.4, metalness: 0.35,
    emissive: new THREE.Color(0x1b2d55), emissiveIntensity: 0.32,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: GOLD, roughness: 0.28, metalness: 0.9,
    emissive: new THREE.Color(0x6b4a12), emissiveIntensity: 0.5,
  });

  const glyphCache = new Map();
  function getGlyph(type, side) {
    const k = type + side;
    if (!glyphCache.has(k)) glyphCache.set(k, glyphTexture(type, side));
    return glyphCache.get(k);
  }

  function makeDisc({ type, side, r, h = 0.19 }) {
    const g = new THREE.Group();
    if (!bodyGeo[r]) {
      bodyGeo[r] = new THREE.CylinderGeometry(r, r * 1.04, h, 34);
      rimGeo[r] = new THREE.TorusGeometry(r * 0.99, 0.014, 8, 44);
      capGeo[r] = new THREE.CircleGeometry(r * 0.95, 34);
    }
    const body = new THREE.Mesh(bodyGeo[r], side === 'w' ? whiteMat : blackMat);
    body.castShadow = true;
    body.receiveShadow = true;
    body.position.y = h / 2;
    g.add(body);

    const rim = new THREE.Mesh(rimGeo[r], rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = h;
    g.add(rim);

    const cap = new THREE.Mesh(capGeo[r], new THREE.MeshBasicMaterial({
      map: getGlyph(type, side), transparent: true, depthWrite: false,
    }));
    cap.rotation.x = -Math.PI / 2;
    cap.position.y = h + 0.002;
    g.add(cap);

    // 落地影
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(r * 1.25, 24),
      new THREE.MeshBasicMaterial({
        color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.008;
    g.add(shadow);

    g.userData = { type, side, r, h, shadow };
    pieces.add(g);
    return g;
  }

  /* 号令：地上的发光符文 */
  const haloTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.30, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.16)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();

  const runeCache = new Map();
  function runeTexture(glyph) {
    if (runeCache.has(glyph)) return runeCache.get(glyph);
    const size = 128;
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `600 ${size * 0.62}px "DejaVu Serif", "Songti SC", Georgia, serif`;
    if (g.measureText(glyph).width < size * 0.2) g.font = `700 ${size * 0.5}px Georgia, serif`;
    g.shadowColor = 'rgba(255,255,255,0.9)';
    g.shadowBlur = 18;
    g.fillStyle = '#ffffff';
    g.fillText(glyph, size / 2, size * 0.54);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    runeCache.set(glyph, tex);
    return tex;
  }

  function makeToken({ glyph, color, r = 0.34 }) {
    const g = new THREE.Group();
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 6.2, r * 6.2),
      new THREE.MeshBasicMaterial({
        map: haloTex, color, transparent: true, opacity: 0.62,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.016;
    g.add(halo);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.86, r * 1.0, 44),
      new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.95,
        side: THREE.DoubleSide, depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);

    const rune = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 1.9, r * 1.9),
      new THREE.MeshBasicMaterial({
        map: runeTexture(glyph), color, transparent: true,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.032;
    g.add(rune);

    g.userData = { halo, ring, rune, color };
    pieces.add(g);
    return g;
  }

  /* 选中环 */
  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.44, 40),
    new THREE.MeshBasicMaterial({
      color: GOLD, transparent: true, opacity: 0.9,
      side: THREE.DoubleSide, depthWrite: false,
    }),
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.position.y = 0.02;
  selRing.visible = false;
  root.add(selRing);

  /* 瞄准：一串点 + 箭头 */
  const dotGeo = new THREE.CircleGeometry(0.095, 14);
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xffeec2, transparent: true, opacity: 0.85, depthWrite: false,
  });
  const dots = [];
  for (let i = 0; i < 18; i++) {
    const d = new THREE.Mesh(dotGeo, dotMat.clone());
    d.rotation.x = -Math.PI / 2;
    d.position.y = 0.03;
    d.visible = false;
    root.add(d);
    dots.push(d);
  }
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.52, 18),
    new THREE.MeshBasicMaterial({ color: 0xffeec2, transparent: true, opacity: 0.9, depthWrite: false }),
  );
  head.visible = false;
  root.add(head);

  /* 撞击环 */
  const rings = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.62, 36),
      new THREE.MeshBasicMaterial({
        color: 0xffe6b0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    root.add(m);
    rings.push({ mesh: m, t: 1 });
  }

  /* 地面标记（晨线 / 目标格） */
  const marks = new THREE.Group();
  root.add(marks);

  /* ---------------- 对外 API ---------------- */
  let W = 1, H = 1;

  const TILT = 0.42;
  let camShift = 0;
  const _v = new THREE.Vector3();

  function placeCam(R, shift) {
    camera.position.set(0, R * Math.cos(TILT) + shift, R * Math.sin(TILT));
    camera.lookAt(0, shift, 0.05);
    camera.updateMatrixWorld(true);
  }

  function measure() {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        _v.set(sx * TRAY, 0, sz * TRAY).project(camera);
        const px = (_v.x * 0.5 + 0.5) * W;
        const py = (-_v.y * 0.5 + 0.5) * H;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px);
        y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
    }
    return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0, cy: (y0 + y1) / 2 };
  }

  function resize(w, h) {
    W = w; H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const narrow = w < 560;
    const topPad = narrow ? 104 : 132;
    const bottomPad = narrow ? 206 : 150;
    const sidePad = narrow ? 6 : 26;
    const availW = Math.max(120, w - sidePad * 2);
    const availH = Math.max(120, h - topPad - bottomPad);
    const vfov = (camera.fov * Math.PI) / 180;

    let R = 26, shift = 0;
    for (let it = 0; it < 16; it++) {
      placeCam(R, shift);
      const b = measure();
      const sc = Math.max(b.w / availW, b.h / availH);
      const dy = (topPad + availH / 2) - b.cy;
      const wpp = (2 * R * Math.tan(vfov / 2)) / H;
      R *= 1 + (sc - 1) * 0.75;
      shift += dy * wpp * 0.85;
      if (Math.abs(sc - 1) < 0.004 && Math.abs(dy) < 0.5) break;
    }
    placeCam(R, shift);
    camShift = shift;
    const bb = measure();
    try {
      document.documentElement.style.setProperty('--bt', bb.y0.toFixed(0) + 'px');
      document.documentElement.style.setProperty('--bb', bb.y1.toFixed(0) + 'px');
    } catch (e) { /* 小游戏环境无 document */ }
  }

  function rayToBoard(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return { x: hit.x, z: hit.z };
  }

  function setAim(fromX, fromZ, dirX, dirZ, power, steps = 18) {
    const len = 0.3 + power * 5.8;
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      const on = i < steps;
      d.visible = on;
      if (!on) continue;
      const t = (i + 1) / steps;
      const dist = 0.32 + t * len;
      d.position.x = fromX + dirX * dist;
      d.position.z = fromZ + dirZ * dist;
      d.material.opacity = 0.9 * (1 - t * 0.65);
      const s = 1 - t * 0.45;
      d.scale.set(s, s, s);
    }
    const hx = fromX + dirX * (0.32 + len + 0.2);
    const hz = fromZ + dirZ * (0.32 + len + 0.2);
    head.visible = true;
    head.position.set(hx, 0.07, hz);
    head.rotation.set(Math.PI / 2, 0, -Math.atan2(dirZ, dirX));
    const hc = power > 0.82 ? 0xff9f6a : power > 0.5 ? 0xffd58a : 0xffeec2;
    head.material.color.setHex(hc);
    for (const d of dots) d.material.color.setHex(hc);
  }

  function hideAim() {
    for (const d of dots) d.visible = false;
    head.visible = false;
  }

  function burst(x, z, strength = 1) {
    const r = rings.find((k) => k.t >= 1) || rings[0];
    r.t = 0;
    r.strength = strength;
    r.mesh.position.set(x, 0.03, z);
  }

  function setSelect(x, z, r, on) {
    selRing.visible = on;
    if (!on) return;
    selRing.position.set(x, 0.02, z);
    const s = r / 0.4;
    selRing.scale.set(s, s, s);
  }

  let markKey = '';
  function setMarks(list) {
    const key = list.map((m) => `${m.kind}:${m.x.toFixed(2)}:${m.z.toFixed(2)}`).join('|');
    if (key === markKey) return;
    markKey = key;
    marks.clear();
    for (const m of list) {
      const col = m.color || 0xffe6b0;
      const mesh = new THREE.Mesh(
        m.kind === 'line'
          ? new THREE.PlaneGeometry(m.w, m.h || 0.09)
          : m.kind === 'rect'
            ? new THREE.PlaneGeometry(m.w, m.h)
            : new THREE.CircleGeometry(m.r || 0.4, 34),
        new THREE.MeshBasicMaterial({
          color: col, transparent: true, opacity: m.alpha == null ? 0.35 : m.alpha,
          side: THREE.DoubleSide, depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(m.x, m.y == null ? 0.016 : m.y, m.z);
      marks.add(mesh);
    }
  }

  function setGridVisible(on) { grid.visible = on; }

  let t = 0;
  function render(dt) {
    t += dt;
    selRing.material.opacity = 0.55 + 0.35 * Math.sin(t * 4);
    edge.material.opacity = 0.34 + 0.16 * Math.sin(t * 1.6);
    for (const r of rings) {
      if (r.t >= 1) continue;
      r.t = Math.min(1, r.t + dt * 2.4);
      const s = 0.35 + r.t * (1.5 + r.strength * 1.6);
      r.mesh.scale.set(s, s, s);
      r.mesh.material.opacity = (1 - r.t) * 0.55 * (r.strength || 1);
    }
    sky.rotation.y += dt * 0.004;
    renderer.render(scene, camera);
  }

  return {
    renderer, scene, camera, root, pieces,
    makeDisc, makeToken, resize, rayToBoard, setAim, hideAim, burst, setSelect, setMarks,
    setGridVisible, render, bounds: () => measure(),
    boardHalf: HALF,
    screenOf(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
    },
  };
}
