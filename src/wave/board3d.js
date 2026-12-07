/* ============================================================
   弦板驻波的 3D 层
   ------------------------------------------------------------
   完全复用 scene3d.js 的棋盘 / 天穹 / 渲染管线 / 棋子模型：
   本文件只做四件事——
     1) 往盘面加一层波场着色器（复包络贴图 → 金色波腹 / 湛蓝波节）
     2) 给 16 枚棋子套一层「外壳」，用来做振动、倾倒、发光
     3) 边框的屏幕拾取（拉弓的手指要能抓住边框）
     4) 拉弓点的可视标记
   棋子的走法、格子、高亮一律不用，经典模式也不受影响。
   ============================================================ */
import * as THREE from '../../vendor/three.module.min.js';
import { createBoardScene } from '../scene3d.js';
import { HALF, EDGES } from './field.js';
import { FIELD_RES } from './config.js';

const SIDE_COLOR = { w: 0xf3c463, b: 0x8fd0ff };

/* 地面光晕贴图（加性混合），一次性生成 */
function haloTex() {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  rg.addColorStop(0, 'rgba(255,255,255,0.95)');
  rg.addColorStop(0.28, 'rgba(255,236,190,0.42)');
  rg.addColorStop(0.62, 'rgba(255,210,130,0.12)');
  rg.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export function createWaveBoard(canvas, opts = {}) {
  const quality = opts.quality || 'high';
  const S = createBoardScene(canvas, {
    antialias: quality === 'high',
    shadows: quality === 'high',
    quality,
    stars: quality === 'high' ? 620 : 380,
  });
  if (opts.sky !== false) S.setSkyTexture('./assets/sky.jpg', './assets/impasto.jpg');

  /* ---------------- 波场贴图 ---------------- */
  const data = new Uint8Array(FIELD_RES * FIELD_RES * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const envTex = new THREE.DataTexture(data, FIELD_RES, FIELD_RES, THREE.RGBAFormat);
  envTex.minFilter = THREE.LinearFilter;
  envTex.magFilter = THREE.LinearFilter;
  envTex.wrapS = envTex.wrapT = THREE.ClampToEdgeWrapping;
  envTex.needsUpdate = true;

  const fieldMat = new THREE.ShaderMaterial({
    uniforms: {
      uEnv: { value: envTex },
      uT: { value: 0 },
      uGain: { value: 0 },
      uSeam: { value: 0.72 },
      uRef: { value: 1.7 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform sampler2D uEnv;
      uniform float uT;
      uniform float uGain;
      uniform float uSeam;
      uniform float uRef;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 uv = vUv;
        // 解码复包络：R = 实部，G = 虚部，范围 ±1.4
        vec2 e = (texture2D(uEnv, uv).rg - 0.5) * 6.0;
        float env = length(e) / uRef;
        float lvl = smoothstep(0.09, 0.78, env);          // 0 = 波节，1 = 波腹

        // 瞬时相位：包络在动，但整体是同一个频率在推着板子走
        float inst = e.x * cos(uT) + e.y * sin(uT);
        float rip = 0.5 + 0.5 * inst / max(env, 0.085);
        float ang = atan(e.y, e.x);
        // 波腹里翻涌的金色漩涡
        float swirl = 0.5 + 0.5 * sin(ang * 2.0 + uT * 0.55 + env * 7.0);

        vec3 gold = mix(vec3(0.76, 0.44, 0.07), vec3(1.0, 0.90, 0.58), pow(rip, 1.4));
        gold *= 0.68 + 0.66 * swirl;
        gold += 0.10 * pow(rip, 6.0);                     // 波峰的一点高光
        vec3 seam = vec3(0.02, 0.09, 0.36);               // 湛蓝静默暗缝

        float seamA = (1.0 - lvl) * uSeam;
        float goldA = lvl * (0.30 + 0.66 * pow(rip, 0.8));
        vec3 col = mix(seam, gold, lvl);
        float a = mix(seamA, goldA, lvl) * uGain;

        // 边缘收一点，波不溢出棋盘
        float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
        a *= smoothstep(0.0, 0.055, edge);

        // 厚涂颗粒
        float g = hash(gl_FragCoord.xy * 0.9);
        a *= 0.90 + 0.18 * g;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const fieldPlane = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF - 0.02, 2 * HALF - 0.02), fieldMat);
  fieldPlane.rotation.x = -Math.PI / 2;
  fieldPlane.position.y = 0.007;
  fieldPlane.renderOrder = 1;
  S.scene.add(fieldPlane);

  /* ---------------- 棋子 ---------------- */
  const pieces = new Map();     // id -> 视觉条目
  const haloT = haloTex();

  function ensurePieces(list) {
    // syncPieces 需要国际象棋式的 piece 描述，这里只借用「模型 + 材质克隆」
    const fake = list.map((p, i) => ({
      id: p.id, type: p.type, color: p.side, sq: 0, alive: true,
    }));
    S.syncPieces(fake);

    for (const p of list) {
      const n = S.nodes.get(p.id);
      if (!n || pieces.has(p.id)) continue;
      // 外壳：所有「活起来」的变换都挂在它身上，
      // 因为 scene3d 的 update() 每帧会重置 group.position.y / scale
      const shell = new THREE.Group();
      const mesh = n.mesh;
      n.group.remove(mesh);
      n.group.add(shell);
      shell.add(mesh);

      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({
          map: haloT, color: SIDE_COLOR[p.side], transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true,
        }),
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.02;
      halo.renderOrder = 2;
      n.group.add(halo);

      const crit = new THREE.Mesh(
        new THREE.RingGeometry(0.34, 0.40, 40),
        new THREE.MeshBasicMaterial({
          color: 0xff5a5a, transparent: true, opacity: 0,
          side: THREE.DoubleSide, depthWrite: false,
        }),
      );
      crit.rotation.x = -Math.PI / 2;
      crit.position.y = 0.025;
      crit.renderOrder = 3;
      n.group.add(crit);

      pieces.set(p.id, {
        id: p.id, type: p.type, side: p.side, node: n, shell, halo, crit,
        mats: n.mats, tilt: 0, tiltDir: 0, bob: Math.random() * 6.28,
        amp: 0, critAmp: 0, lastType: p.type,
      });
    }
  }

  function syncPieces(list) {
    ensurePieces(list);
    const alive = new Set(list.map((p) => p.id));
    for (const [id, v] of pieces) {
      if (!alive.has(id)) {
        v.node.group.visible = false;
        continue;
      }
      const p = list.find((q) => q.id === id);
      v.node.group.visible = true;
      v.node.group.position.x = p.x;
      v.node.group.position.z = p.z;
      if (p.type !== v.lastType) {
        // 不需要升变，但留着以防后面加「棋种进化」
        v.lastType = p.type;
      }
    }
  }

  /* ---------------- 拉弓标记 ---------------- */
  function makeGrip(color) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.30, 0.395, 48),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);

    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.115, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }),
    );
    dot.rotation.x = -Math.PI / 2;
    g.add(dot);

    // 指向盘内的箭头：触边位置决定波的方向
    const dir = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.055),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    );
    shaft.position.x = 0.42;
    dir.add(shaft);
    const head = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.24, 4),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }),
    );
    head.rotation.z = -Math.PI / 2;
    head.position.x = 0.86;
    dir.add(head);
    g.add(dir);

    g.position.y = 0.03;
    g.renderOrder = 4;
    S.scene.add(g);
    return { g, ring, dot, shaft, head, dir };
  }

  const grips = { w: makeGrip(SIDE_COLOR.w), b: makeGrip(SIDE_COLOR.b) };

  /* 把 (edge,u,phase,amp) 摆到场上 */
  function setBow(side, st) {
    const G = grips[side];
    if (!st || st.amp < 0.01) {
      G.ring.material.opacity = 0;
      G.dot.material.opacity = 0;
      G.shaft.material.opacity = 0;
      G.head.material.opacity = 0;
      return;
    }
    const e = EDGES[st.edge];
    // 边框上的点：按 u 取（u 是沿边的世界坐标）
    let x;
    let z;
    if (st.edge === 0) { x = -HALF; z = st.u; }
    else if (st.edge === 1) { x = HALF; z = st.u; }
    else if (st.edge === 2) { x = st.u; z = -HALF; }
    else { x = st.u; z = HALF; }
    G.g.position.set(x, 0.03, z);
    // 箭头朝盘内
    const inward = { 0: 0, 1: Math.PI, 2: -Math.PI / 2, 3: Math.PI / 2 }[st.edge];
    G.dir.rotation.y = inward;

    const a = Math.min(1, st.amp);
    const inv = st.phase ? 1 : 0;
    const col = inv ? SIDE_COLOR.b : SIDE_COLOR.w;
    G.ring.material.color.setHex(side === 'b' ? SIDE_COLOR.b : col);
    G.ring.material.opacity = 0.35 + 0.55 * a;
    G.dot.material.opacity = inv ? 0 : 0.85 * a;
    G.dot.visible = !inv;
    G.shaft.material.opacity = 0.22 + 0.4 * a;
    G.head.material.opacity = 0.22 + 0.4 * a;
    G.ring.scale.setScalar(1 + 0.06 * Math.sin(performance.now() * 0.004));
    return e;
  }

  /* ---------------- 每帧 ---------------- */
  let time = 0;

  function frame(dt, state) {
    time += dt;
    fieldMat.uniforms.uT.value = time * 3.1;
    fieldMat.uniforms.uGain.value = state.fieldGain;

    for (const [, v] of pieces) {
      const p = state.pieces.get(v.id);
      if (!p) continue;
      const amp = p.amp;
      v.amp += (amp - v.amp) * (1 - Math.exp(-dt * 12));

      // 振动：振幅越大抖得越明显（频率取棋子固有频率的 1/6，肉眼才看得见）
      const f = p.freq || 2;
      v.bob += dt * 6.283 * (1.2 + f * 0.55);
      const shake = v.amp * 0.022;
      v.shell.position.y = Math.sin(v.bob) * shake;
      v.shell.scale.setScalar(1 + v.amp * 0.012 * Math.sin(v.bob * 1.7));

      // 倾倒 / 扶正
      const aim = p.tilt || 0;
      v.tilt += (aim - v.tilt) * (1 - Math.exp(-dt * 9));
      v.tiltDir = p.tiltDir != null ? p.tiltDir : v.tiltDir;
      v.shell.rotation.set(Math.cos(v.tiltDir) * v.tilt, 0, Math.sin(v.tiltDir) * v.tilt);

      // 光晕
      v.halo.material.opacity = 0.05 + v.amp * 0.85;
      v.halo.scale.setScalar(0.62 + v.amp * 0.85);
      v.halo.material.color.setHex(SIDE_COLOR[v.side]);

      // 发光：材质自发光跟着振幅走（复制过的材质，不影响别的棋子）
      const glow = v.amp * (v.side === 'w' ? 1.5 : 1.25);
      for (const m of v.mats) {
        m.m.emissiveIntensity = m.e * (0.55 + glow * 2.4);
      }

      // 临界闪红
      const c = Math.max(0, (v.amp - 0.82) / 0.18);
      v.critAmp += (c - v.critAmp) * (1 - Math.exp(-dt * 10));
      v.crit.material.opacity = v.critAmp * (0.45 + 0.35 * Math.sin(time * 14));
      v.crit.scale.setScalar(1 + 0.10 * Math.sin(time * 11));
    }

    setBow('w', state.bow.w);
    setBow('b', state.bow.b);
    S.update(dt, {});
  }

  /* ---------------- 复包络上传 ---------------- */
  function uploadEnv(reArr, imArr) {
    const n = FIELD_RES * FIELD_RES;
    const d = envTex.image.data;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      let r = reArr[i] / 3.0;
      let m = imArr[i] / 3.0;
      if (r > 1) r = 1; else if (r < -1) r = -1;
      if (m > 1) m = 1; else if (m < -1) m = -1;
      d[j] = (r * 0.5 + 0.5) * 255;
      d[j + 1] = (m * 0.5 + 0.5) * 255;
    }
    envTex.needsUpdate = true;
  }

  /* ---------------- 屏幕拾取 ----------------
     把棋盘四边投到屏幕上，每次 pointerdown 找最近的一条边。
     比射线求交稳：镜头很低的时候远边的射线会打到天上。 */
  const _v = new THREE.Vector3();
  const SAMPLES = 20;

  function projectBorder() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const out = [];
    for (const e of EDGES) {
      const pts = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const t = i / SAMPLES;
        _v.set(e.ax + (e.bx - e.ax) * t, 0, e.az + (e.bz - e.az) * t);
        _v.project(S.camera);
        pts.push({ x: (_v.x * 0.5 + 0.5) * w, y: (-_v.y * 0.5 + 0.5) * h });
      }
      out.push({ edge: e.id, pts });
    }
    return out;
  }

  /* 屏幕点 → { edge, u, dist } */
  function pickBorder(px, py) {
    const proj = projectBorder();
    let best = null;
    for (const line of proj) {
      for (let i = 0; i < line.pts.length - 1; i++) {
        const a = line.pts[i];
        const b = line.pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const L2 = dx * dx + dy * dy || 1;
        let t = ((px - a.x) * dx + (py - a.y) * dy) / L2;
        t = Math.max(0, Math.min(1, t));
        const cx = a.x + dx * t;
        const cy = a.y + dy * t;
        const d = Math.hypot(px - cx, py - cy);
        if (!best || d < best.dist) {
          const tt = (i + t) / SAMPLES;
          best = { edge: line.edge, u: -HALF + 2 * HALF * tt, dist: d };
        }
      }
    }
    return best;
  }

  /* 屏幕上沿某条边的偏移 → u（拖动时用） */
  function projectOnEdge(edge, px, py) {
    const proj = projectBorder();
    const line = proj.find((l) => l.edge === edge);
    let best = null;
    for (let i = 0; i < line.pts.length - 1; i++) {
      const a = line.pts[i];
      const b = line.pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const L2 = dx * dx + dy * dy || 1;
      let t = ((px - a.x) * dx + (py - a.y) * dy) / L2;
      t = Math.max(0, Math.min(1, t));
      const cx = a.x + dx * t;
      const cy = a.y + dy * t;
      const d = Math.hypot(px - cx, py - cy);
      if (!best || d < best.dist) best = { dist: d, u: -HALF + 2 * HALF * ((i + t) / SAMPLES) };
    }
    return best.u;
  }

  function resize(w, h, dpr) {
    S.setSize(w, h, dpr);
  }

  return {
    S, scene: S.scene, camera: S.camera,
    syncPieces, uploadEnv, frame, setBow,
    pickBorder, projectOnEdge, projectBorder,
    resize,
    get quality() { return quality; },
    debug: () => ({ pieces: pieces.size, nodes: S.nodes.size }),
  };
}
