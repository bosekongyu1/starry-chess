/* ============================================================
   3D 星夜棋盘：场景 / 棋盘 / 程序化棋子 / 相机 / 高亮
   只依赖 three 核心 + 传入的 canvas，可在浏览器与小游戏 canvas 上运行
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

export const SQ = 1;
const HALF = 4;          // 棋盘半宽
export const BOARD_Y = 0;

const TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];

/* ---------------- 程序化纹理（DataTexture，无需 DOM） ---------------- */
function noiseTexture(size, baseRgb, vary, alphaBase) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const n =
        Math.sin(x * 0.21 + Math.sin(y * 0.13) * 2.1) * 0.5 +
        Math.sin(y * 0.37 + Math.cos(x * 0.19) * 1.7) * 0.35 +
        Math.sin((x + y) * 0.09) * 0.15;
      data[i] = Math.max(0, Math.min(255, baseRgb[0] + n * vary));
      data[i + 1] = Math.max(0, Math.min(255, baseRgb[1] + n * vary));
      data[i + 2] = Math.max(0, Math.min(255, baseRgb[2] + n * vary));
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function dotTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c) / c;
      const a = Math.max(0, 1 - d);
      const i = (y * size + x) * 4;
      data[i] = 255;
      data[i + 1] = 250;
      data[i + 2] = 235;
      data[i + 3] = Math.round(a * a * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

/* ---------------- 棋子轮廓 ---------------- */
function profilePawn() {
  return [
    [0.0, 0.0], [0.235, 0.0], [0.235, 0.035], [0.2, 0.06], [0.155, 0.1],
    [0.115, 0.17], [0.1, 0.26], [0.115, 0.31], [0.155, 0.35], [0.165, 0.39],
    [0.14, 0.42], [0.115, 0.44], [0.15, 0.5], [0.175, 0.58], [0.16, 0.64],
    [0.115, 0.68], [0.075, 0.7], [0.0, 0.705],
  ];
}
function profileRook() {
  return [
    [0.0, 0.0], [0.265, 0.0], [0.265, 0.04], [0.225, 0.07], [0.18, 0.12],
    [0.16, 0.22], [0.152, 0.36], [0.158, 0.48], [0.175, 0.58], [0.215, 0.64],
    [0.245, 0.66], [0.245, 0.78], [0.205, 0.82], [0.19, 0.86], [0.0, 0.86],
  ];
}
function profileBishop() {
  return [
    [0.0, 0.0], [0.25, 0.0], [0.25, 0.04], [0.21, 0.07], [0.155, 0.13],
    [0.125, 0.24], [0.115, 0.4], [0.13, 0.52], [0.165, 0.58], [0.14, 0.62],
    [0.1, 0.65], [0.13, 0.72], [0.165, 0.8], [0.15, 0.9], [0.1, 0.97],
    [0.05, 1.0], [0.025, 1.03], [0.0, 1.04],
  ];
}
function profileQueen() {
  return [
    [0.0, 0.0], [0.28, 0.0], [0.28, 0.045], [0.235, 0.08], [0.17, 0.15],
    [0.14, 0.3], [0.13, 0.5], [0.145, 0.62], [0.19, 0.68], [0.155, 0.72],
    [0.115, 0.75], [0.14, 0.83], [0.185, 0.95], [0.2, 1.02], [0.16, 1.06],
    [0.1, 1.08], [0.055, 1.11], [0.0, 1.12],
  ];
}
function profileKing() {
  return [
    [0.0, 0.0], [0.29, 0.0], [0.29, 0.045], [0.24, 0.085], [0.175, 0.16],
    [0.145, 0.32], [0.135, 0.54], [0.15, 0.66], [0.195, 0.72], [0.16, 0.76],
    [0.12, 0.79], [0.145, 0.88], [0.175, 0.99], [0.155, 1.05], [0.09, 1.09],
    [0.06, 1.12], [0.0, 1.13],
  ];
}

function lathe(points, segs = 40) {
  const v = points.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(v, segs);
  g.computeVertexNormals();
  return g;
}

/* 马：侧影挤出 */
function knightGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.16, 0.0);
  s.lineTo(0.16, 0.0);
  s.lineTo(0.17, 0.1);
  s.bezierCurveTo(0.2, 0.22, 0.24, 0.3, 0.22, 0.42);
  s.bezierCurveTo(0.21, 0.52, 0.14, 0.56, 0.1, 0.62);
  s.bezierCurveTo(0.06, 0.68, 0.02, 0.74, -0.02, 0.8);
  s.bezierCurveTo(-0.06, 0.86, -0.14, 0.86, -0.18, 0.8);
  s.bezierCurveTo(-0.22, 0.74, -0.2, 0.66, -0.24, 0.6);
  s.bezierCurveTo(-0.3, 0.52, -0.3, 0.44, -0.24, 0.4);
  s.bezierCurveTo(-0.18, 0.36, -0.16, 0.3, -0.16, 0.24);
  s.lineTo(-0.17, 0.1);
  s.lineTo(-0.16, 0.0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.19, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2, curveSegments: 12,
  });
  g.translate(0, 0, -0.095);
  return g;
}

/* ---------------- 单枚棋子 ---------------- */
function buildPiece(type, mats) {
  const g = new THREE.Group();
  const mat = mats.body;
  const trim = mats.trim;

  if (type === 'n') {
    const base = lathe([[0, 0], [0.25, 0], [0.25, 0.05], [0.21, 0.09], [0.17, 0.14], [0.0, 0.15]], 32);
    const b = new THREE.Mesh(base, trim);
    b.castShadow = true; b.receiveShadow = true;
    g.add(b);
    const head = new THREE.Mesh(knightGeometry(), mat);
    head.position.y = 0.13;
    head.rotation.y = Math.PI / 2;
    head.castShadow = true;
    g.add(head);
    const mane = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 18, Math.PI * 0.9), trim);
    mane.position.set(0, 0.55, -0.1);
    mane.rotation.set(Math.PI / 2, 0, 0.4);
    g.add(mane);
    return g;
  }

  const prof = type === 'p' ? profilePawn()
    : type === 'r' ? profileRook()
      : type === 'b' ? profileBishop()
        : type === 'q' ? profileQueen()
          : profileKing();

  const body = new THREE.Mesh(lathe(prof), mat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 底座一圈亮线
  const ringR = type === 'p' ? 0.238 : type === 'k' || type === 'q' ? 0.288 : 0.262;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.011, 6, 44), trim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.022;
  g.add(ring);

  if (type === 'r') {
    for (let i = 0; i < 4; i++) {
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.075), trim);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      notch.position.set(Math.cos(a) * 0.19, 0.82, Math.sin(a) * 0.19);
      notch.castShadow = true;
      g.add(notch);
    }
  }
  if (type === 'b') {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), trim);
    finial.position.y = 1.07;
    g.add(finial);
  }
  if (type === 'q') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), trim);
      bead.position.set(Math.cos(a) * 0.165, 1.06, Math.sin(a) * 0.165);
      g.add(bead);
    }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), trim);
    orb.position.y = 1.17;
    g.add(orb);
  }
  if (type === 'k') {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.045), trim);
    v.position.y = 1.2;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.042, 0.045), trim);
    h.position.y = 1.23;
    g.add(v, h);
  }
  return g;
}

/* ---------------- 场景 ---------------- */
export function createBoardScene(canvas, opts = {}) {
  /* 画质：low 关阴影、渲染倍率封顶 1x */
  let quality = opts.quality === 'low' ? 'low' : 'high';
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: opts.antialias !== false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x05070f, 1);
  renderer.shadowMap.enabled = opts.shadows !== false && quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  if ('toneMapping' in renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1024, 0.022);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  /* ---- 夜空 ---- */
  const skyGeo = new THREE.SphereGeometry(60, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x0a1230) },
      mid: { value: new THREE.Color(0x123a66) },
      low: { value: new THREE.Color(0x2b6f7a) },
      glow: { value: new THREE.Color(0x59c6d6) },
    },
    vertexShader: `
      varying vec3 vP;
      void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,
    fragmentShader: `
      uniform vec3 top, mid, low, glow;
      varying vec3 vP;
      void main(){
        float h = clamp(vP.y * 1.6 + 0.25, -1.0, 1.0);
        vec3 c = h > 0.16 ? mix(mid, top, smoothstep(0.16, 0.95, h)) : mix(low, mid, smoothstep(-0.35, 0.16, h));
        float swirl = sin(vP.x * 3.1 + vP.z * 2.2) * sin(vP.z * 4.4 - vP.y * 3.0);
        c += glow * (0.055 + 0.045 * swirl) * smoothstep(-0.1, 0.7, h);
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  /* ---- 油画天穹：加载成功后接管整片夜空（失败则保留上面的程序化渐变） ---- */
  const skyDomeGroup = new THREE.Group();
  scene.add(skyDomeGroup);
  let painted = null;
  let paintedMat = null;

  const skyPaintVert = `
    varying vec2 vUv;
    void main(){
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const skyPaintFrag = `
    uniform sampler2D uMap;
    uniform sampler2D uBrush;
    uniform float uTime;
    uniform vec2 uOffset;
    uniform float uRepeat;
    uniform float uBrushScale;
    uniform float vScale;
    uniform float uTexel;
    uniform float uMistTop;
    uniform float uMistBot;
    varying vec2 vUv;

    float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

    void main(){
      vec2 uv = vec2(vUv.x * uRepeat + uOffset.x, vUv.y * vScale + uOffset.y);

      // 极慢的笔触流动：画面不是静止的，但看不出一块在动
      uv.x += sin(vUv.y * 7.0 + uTime * 0.045) * 0.0005;

      vec3 c0 = texture2D(uMap, uv).rgb;
      float l0 = luma(c0);
      vec3 cx = texture2D(uMap, uv + vec2(uTexel, 0.0)).rgb;
      vec3 cy = texture2D(uMap, uv + vec2(0.0, uTexel * 2.0)).rgb;
      float lx = luma(cx) - l0;
      float ly = luma(cy) - l0;

      // 画里亮度差就是笔触走向：用它反锐化，抵掉贴图放大后的糊
      vec2 grad = vec2(lx, ly);
      vec2 flow = length(grad) > 0.0008 ? normalize(vec2(-grad.y, grad.x)) : vec2(1.0, 0.0);
      vec2 d = flow * uTexel * 2.4;
      vec3 s1 = texture2D(uMap, uv + d).rgb;
      vec3 s2 = texture2D(uMap, uv - d).rgb;
      vec3 base = c0 + (c0 - 0.5 * (s1 + s2)) * 0.85;

      // 颜料脊线：亮度当高度场，侧光扫过 → 厚涂真的立起来
      vec3 nrm = normalize(vec3(-lx * 7.0, -ly * 7.0, 0.55));
      vec3 L = normalize(vec3(-0.42, 0.72, 0.55));
      float diff = max(dot(nrm, L), 0.0);
      base *= 0.86 + 0.34 * diff;
      base += pow(diff, 6.0) * 0.22 * vec3(1.0, 0.97, 0.88);

      // 细笔触颗粒，近看不是塑料
      vec2 buv = vec2(vUv.x * uRepeat, vUv.y) * uBrushScale;
      base *= 0.93 + 0.14 * texture2D(uBrush, buv).r;

      // 调色：钴蓝更深、星光更黄
      base = mix(vec3(luma(base)), base, 1.26) * 0.90;

      // 画布颗粒
      base += (hash(gl_FragCoord.xy * 0.85) - 0.5) * 0.018;

      // 地平线以下（画里没有内容）落进一层雾蓝，让棋盘像浮在夜里
      float below = smoothstep(uMistTop, uMistBot, vUv.y);
      vec3 lowMist = mix(vec3(0.055, 0.085, 0.155), vec3(0.012, 0.020, 0.045),
                         smoothstep(uMistTop, uMistBot - 0.10, vUv.y));
      base = mix(base, lowMist, below * 0.94);

      // 上下压暗，让 HUD 与棋盘更清楚
      float vig = smoothstep(0.0, 0.22, vUv.y) * smoothstep(0.0, 0.16, 1.0 - vUv.y);
      base *= (0.74 + 0.26 * vig) * 0.92;

      gl_FragColor = vec4(base, 1.0);
      #include <colorspace_fragment>
    }
  `;

  function setSkyTexture(url, brushUrl) {
    if (!url || typeof url !== 'string' || typeof document === 'undefined') return;
    const loader = new THREE.TextureLoader();
    let map = null;
    let brush = null;

    function build() {
      if (!map || !brush) return;
      const maxAniso = renderer.capabilities.getMaxAnisotropy
        ? renderer.capabilities.getMaxAnisotropy() : 4;
      map.colorSpace = THREE.SRGBColorSpace;
      // 镜像平铺：接缝处是镜像而不是硬切，360° 上永远看不出缝
      map.wrapS = THREE.MirroredRepeatWrapping;
      map.wrapT = THREE.MirroredRepeatWrapping;   // 上下越界也镜像，避免极区被拉成竖条
      map.anisotropy = Math.min(8, maxAniso);
      map.minFilter = THREE.LinearMipmapLinearFilter;
      map.generateMipmaps = true;
      brush.wrapS = brush.wrapT = THREE.MirroredRepeatWrapping;
      brush.anisotropy = Math.min(4, maxAniso);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: map },
          uBrush: { value: brush },
          uTime: { value: 0 },
          // 画幅沿 360° 铺 3 遍：这一档既能让笔触大小接近真迹，又不会让画面重复得太密
          uOffset: { value: new THREE.Vector2(-1.75, -1.03) },
          uRepeat: { value: 3 },
          vScale: { value: 4.2 },
          uBrushScale: { value: 34 },
          uTexel: { value: 1 / (map.image ? map.image.width || 2048 : 2048) },
          uMistTop: { value: 0.30 },
          uMistBot: { value: 0.10 },
        },
        vertexShader: skyPaintVert,
        fragmentShader: skyPaintFrag,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(skyGeo, mat);
      mesh.renderOrder = -10;
      skyDomeGroup.add(mesh);
      painted = mesh;
      paintedMat = mat;
      if (skyMesh) skyMesh.visible = false;
      stars.visible = false;
      moon.visible = false;
      moonGlow.visible = false;
    }

    map = loader.load(url, build, undefined, () => { /* 失败：保留程序化夜空 */ });
    brush = loader.load(brushUrl || './assets/impasto.jpg', build, undefined, () => {
      // 没有笔触图也要能跑：给一张 1x1 中性灰
      const d = new Uint8Array([128, 128, 128, 255]);
      brush = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat);
      brush.needsUpdate = true;
      build();
    });
  }

  // 星
  const starCount = opts.stars || 700;
  const pos = new Float32Array(starCount * 3);
  const size = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * 0.85 + 0.02;
    const r = 40 + Math.random() * 12;
    const y = Math.sin(v * Math.PI * 0.5);
    const rr = Math.cos(v * Math.PI * 0.5);
    pos[i * 3] = Math.cos(u) * rr * r;
    pos[i * 3 + 1] = y * r * 0.85 + 4;
    pos[i * 3 + 2] = Math.sin(u) * rr * r;
    size[i] = 0.35 + Math.random() * 0.9;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTex: { value: dotTexture(64) }, uTime: { value: 0 } },
    vertexShader: `
      attribute float aSize; varying float vS;
      void main(){ vS = aSize; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * 26.0 / -mv.z * 6.0; }
    `,
    fragmentShader: `
      uniform sampler2D uTex; uniform float uTime; varying float vS;
      void main(){ vec4 t = texture2D(uTex, gl_PointCoord); float a = t.a * (0.6 + 0.4 * sin(uTime * 1.3 + vS * 20.0)); gl_FragColor = vec4(t.rgb, a); }
    `,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // 月亮
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xf6e7b8 }),
  );
  moon.position.set(-10, 9.5, -16);
  scene.add(moon);
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: dotTexture(128), color: 0xffe9b0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  moonGlow.scale.set(14, 14, 1);
  moonGlow.position.copy(moon.position);
  scene.add(moonGlow);

  /* ---- 光 ---- */
  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x0a1020, 0.85));
  const moonLight = new THREE.DirectionalLight(0xd9e6ff, 1.5);
  moonLight.position.set(-7, 12, 5);
  moonLight.castShadow = opts.shadows !== false && quality === 'high';
  if (moonLight.shadow) {
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -7;
    moonLight.shadow.camera.right = 7;
    moonLight.shadow.camera.top = 7;
    moonLight.shadow.camera.bottom = -7;
    moonLight.shadow.bias = -0.0016;
    moonLight.shadow.normalBias = 0.02;
  }
  scene.add(moonLight);
  const warm = new THREE.PointLight(0xffc978, 12, 18, 2);
  warm.position.set(3.5, 3.4, 4.5);
  scene.add(warm);
  const rim = new THREE.PointLight(0x4fd2e8, 9, 20, 2);
  rim.position.set(-4.5, 2.6, -4.5);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe9c4, 0.95);
  fill.position.set(4, 6, 12);
  scene.add(fill);

  /* ---- 桌面 / 棋盘 ---- */
  // 棋盘下的「云台」：收得很小，让画里的村庄与山脊露在四周
  // 棋盘下只留一团柔和投影，四周直接是油画里的村庄与山脊
  const shadowTex = (() => {
    const s = 128;
    const d = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = (y * s + x) * 4;
        const dx = (x - s / 2) / (s / 2);
        const dy = (y - s / 2) / (s / 2);
        const r = Math.min(1, Math.hypot(dx, dy));
        const a = Math.pow(1 - r, 2.1);
        d[i] = 4; d[i + 1] = 6; d[i + 2] = 14; d[i + 3] = Math.round(a * 190);
      }
    }
    const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat);
    t.needsUpdate = true;
    return t;
  })();
  const table = new THREE.Mesh(
    new THREE.CircleGeometry(7.4, 64),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, fog: false }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.34;
  scene.add(table);

  const lightTex = noiseTexture(64, [226, 208, 178], 16);
  const darkTex = noiseTexture(64, [34, 52, 96], 22);
  lightTex.repeat.set(2, 2);
  darkTex.repeat.set(2, 2);

  const lightMat = new THREE.MeshStandardMaterial({ map: lightTex, color: 0xd2bb94, roughness: 0.6, metalness: 0.05 });
  const darkMat = new THREE.MeshStandardMaterial({ map: darkTex, color: 0x16233f, roughness: 0.46, metalness: 0.28 });

  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const squareGeo = new THREE.BoxGeometry(1, 0.16, 1);
  const squares = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const m = new THREE.Mesh(squareGeo, (f + r) % 2 === 0 ? darkMat : lightMat);
      m.position.set(f - 3.5, -0.08, 3.5 - r);
      m.receiveShadow = true;
      boardGroup.add(m);
      squares.push(m);
    }
  }

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x232a4a, roughness: 0.4, metalness: 0.5, emissive: 0x0a1030, emissiveIntensity: 0.5 });
  const frameGeo = new THREE.BoxGeometry(9.0, 0.28, 9.0);
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.position.y = -0.2;
  frame.receiveShadow = true;
  frame.castShadow = true;
  boardGroup.add(frame);

  const inlayMat = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.3, metalness: 0.9, emissive: 0x3a2a10, emissiveIntensity: 0.6 });
  const inlay = new THREE.Mesh(new THREE.TorusGeometry(6.44, 0.012, 6, 4), inlayMat);
  inlay.rotation.set(Math.PI / 2, 0, Math.PI / 4);
  inlay.position.y = 0.02;
  boardGroup.add(inlay);

  // 拾取平面
  const pickPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  pickPlane.rotation.x = -Math.PI / 2;
  pickPlane.position.y = 0.001;
  scene.add(pickPlane);

  /* ---- 材质：白子 / 黑子 ----
     深格底色是 0x16233f，黑子必须明显比它亮，否则整排黑子在深色格上糊成一片。
     除了提亮本体，还给黑子套一层金色外壳描边（BackSide 放大壳），
     这样即使背光、即使缩小，轮廓也能一眼分辨。 */
  const ivory = new THREE.MeshPhysicalMaterial({
    color: 0xfff4de, roughness: 0.3, metalness: 0.04,
    clearcoat: 0.7, clearcoatRoughness: 0.3,
    emissive: 0x3b2c14, emissiveIntensity: 0.5,
  });
  const ivoryTrim = new THREE.MeshStandardMaterial({ color: 0xd8bd8c, roughness: 0.28, metalness: 0.7, emissive: 0x2a1e08, emissiveIntensity: 0.35 });
  const onyx = new THREE.MeshPhysicalMaterial({
    color: 0x46608f, roughness: 0.38, metalness: 0.18,
    clearcoat: 0.55, clearcoatRoughness: 0.3,
    emissive: 0x1d3563, emissiveIntensity: 0.85,
  });
  const onyxTrim = new THREE.MeshStandardMaterial({
    color: 0xa9c8f2, roughness: 0.26, metalness: 0.75,
    emissive: 0x2b4a80, emissiveIntensity: 0.95,
  });
  // 描边壳：只给黑子用，金色细线让暗色轮廓在深格上也能读出来
  const hullMat = new THREE.MeshBasicMaterial({
    color: 0xf0d49a, side: THREE.BackSide, transparent: true, opacity: 0.5, depthWrite: false,
  });

  /* 给一枚棋子套上描边：每个 mesh 同几何、放大一点点、只画背面 */
  function addHull(group) {
    const add = [];
    group.traverse((o) => {
      if (o.isMesh && o.geometry) add.push(o);
    });
    for (const o of add) {
      const hull = new THREE.Mesh(o.geometry, hullMat);
      hull.scale.setScalar(1.055);
      hull.position.copy(o.position);
      hull.rotation.copy(o.rotation);
      hull.userData.hull = true;
      hull.renderOrder = -1;
      o.parent.add(hull);
    }
  }

  const proto = {};
  const tmpl = {};
  for (const t of TYPES) {
    proto[t] = {
      w: buildPiece(t, { body: ivory, trim: ivoryTrim }),
      b: buildPiece(t, { body: onyx, trim: onyxTrim }),
    };
    addHull(proto[t].b);
  }

  const piecesRoot = new THREE.Group();
  scene.add(piecesRoot);

  const nodes = new Map();     // pieceId -> { group, piece }

  function sqPos(sq) {
    const f = sq & 7;
    const r = sq >> 3;
    return new THREE.Vector3(f - 3.5, 0, 3.5 - r);
  }

  function syncPieces(pieces) {
    // 移除已阵亡
    for (const [id, n] of nodes) {
      const p = pieces.find((x) => x.id === id);
      if (!p || !p.alive) {
        piecesRoot.remove(n.group);
        nodes.delete(id);
      }
    }
    for (const p of pieces) {
      if (!p.alive) continue;
      let n = nodes.get(p.id);
      if (!n) {
        const group = new THREE.Group();
        const mesh = proto[p.type][p.color].clone(true);
        // 每枚棋子独立材质：用颜色明暗表达「不该它走」，不改尺寸
        const mats = [];
        mesh.traverse((o) => {
          if (o.isMesh && o.material && !o.userData.hull) {
            o.material = o.material.clone();
            mats.push({
              m: o.material,
              c: o.material.color.clone(),
              e: o.material.emissiveIntensity,
              ec: o.material.emissive ? o.material.emissive.clone() : null,
            });
          }
        });
        group.add(mesh);
        group.position.copy(sqPos(p.sq));
        group.userData.pieceId = p.id;
        piecesRoot.add(group);
        n = { group, mesh, type: p.type, color: p.color, mats, dim: 1, dimTo: 1, liftY: 0, hop: null };
        nodes.set(p.id, n);
      } else if (n.type !== p.type) {
        // 升变
        const parent = n.mesh.parent;
        parent.remove(n.mesh);
        n.mesh = proto[p.type][p.color].clone(true);
        const mats = [];
        n.mesh.traverse((o) => {
          if (o.isMesh && o.material && !o.userData.hull) {
            o.material = o.material.clone();
            mats.push({
              m: o.material,
              c: o.material.color.clone(),
              e: o.material.emissiveIntensity,
              ec: o.material.emissive ? o.material.emissive.clone() : null,
            });
          }
        });
        n.mats = mats;
        parent.add(n.mesh);
        n.type = p.type;
      }
      n.piece = p;
      // 换格 → 起跳：先被抓起，沿抛物线飞出，落下
      const next = sqPos(p.sq);
      if (!n.target) {
        n.target = next;
        n.group.position.copy(next);
      } else if (n.target.distanceToSquared(next) > 1e-6) {
        const from = n.group.position.clone();
        const d = Math.hypot(next.x - from.x, next.z - from.z);
        n.hop = {
          from,
          to: next.clone(),
          t: 0,
          // 距离越远，抛得越高、飞得越久（王车易位这种长距离也不会像瞬移）
          dur: 0.30 + 0.055 * d,
          h: 0.40 + 0.19 * d,
        };
        n.target = next.clone();
      }
    }
  }

  /* ---- 高亮 ---- */
  const hlPool = [];
  const hlGroup = new THREE.Group();
  scene.add(hlGroup);
  const hlMatMove = new THREE.MeshBasicMaterial({ color: 0x7ff0d8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const hlMatCap = new THREE.MeshBasicMaterial({ color: 0xf3c463, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  const dangerGeo = new THREE.RingGeometry(0.44, 0.52, 40);
  const hlMatDanger = new THREE.MeshBasicMaterial({ color: 0xff5468, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const dgPool = [];
  const discGeo = new THREE.RingGeometry(0.16, 0.3, 32);
  const ringGeo = new THREE.RingGeometry(0.3, 0.44, 40, 1, 0, Math.PI * 2);

  function clearHighlights() {
    for (const m of hlPool) m.visible = false;
    for (const m of dgPool) m.visible = false;
  }
  function showHighlights(moves, danger) {
    for (const m of hlPool) m.visible = false;
    for (const m of dgPool) m.visible = false;

    // 先画危险环，再画落点，落点压在上面
    if (danger && danger.size) {
      let k = 0;
      for (const mv of moves) {
        if (!danger.has(mv.to)) continue;
        let d = dgPool[k];
        if (!d) {
          d = new THREE.Mesh(dangerGeo, hlMatDanger);
          d.rotation.x = -Math.PI / 2;
          hlGroup.add(d);
          dgPool.push(d);
        }
        d.visible = true;
        d.position.copy(sqPos(mv.to)).setY(0.012);
        k++;
      }
    }

    let i = 0;
    for (const mv of moves) {
      let mesh = hlPool[i];
      if (!mesh) {
        mesh = new THREE.Mesh(discGeo, hlMatMove);
        mesh.rotation.x = -Math.PI / 2;
        hlGroup.add(mesh);
        hlPool.push(mesh);
      }
      mesh.visible = true;
      mesh.geometry = mv.capture >= 0 ? ringGeo : discGeo;
      mesh.material = mv.capture >= 0 ? hlMatCap : hlMatMove;
      mesh.position.copy(sqPos(mv.to)).setY(0.015);
      i++;
    }
  }

  // 选中光环
  const CHECK_RED = new THREE.Color(0xff3344);

  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.46, 44),
    new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.visible = false;
  scene.add(selRing);

  // 将军环
  const checkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.52, 44),
    new THREE.MeshBasicMaterial({ color: 0xff4d5e, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  );
  checkRing.rotation.x = -Math.PI / 2;
  checkRing.visible = false;
  scene.add(checkRing);

  /* 就绪光环：此刻可以行动、还没走的棋子 */
  const readyRings = [];
  const readyMat = new THREE.MeshBasicMaterial({
    color: 0x8ef0d8, transparent: true, opacity: 0.42, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const readyGeo = new THREE.RingGeometry(0.46, 0.58, 40);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(readyGeo, readyMat);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    readyRings.push(m);
  }

  // 上一步标记
  const lastMarks = [];
  const lastMat = new THREE.MeshBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0.16, depthWrite: false });
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), lastMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.006;
    m.visible = false;
    scene.add(m);
    lastMarks.push(m);
  }

  /* ---- 相机轨道 ---- */
  let baseDistance = 14;
  let userZoomed = false;

  const cam = {
    theta: -0.18,
    phi: 0.72,
    radius: 14,
    target: new THREE.Vector3(0, 0.35, 0),
    thetaT: 0,
    phiT: 0.72,
    radiusT: 12.4,
  };

  function applyCamera(dt) {
    const k = 1 - Math.exp(-dt * 9);
    cam.theta += (cam.thetaT - cam.theta) * k;
    cam.phi += (cam.phiT - cam.phi) * k;
    cam.radius += (cam.radiusT - cam.radius) * k;
    const r = cam.radius;
    const y = Math.sin(cam.phi) * r;
    const hz = Math.cos(cam.phi) * r;
    camera.position.set(Math.sin(cam.theta) * hz, y + 0.4, Math.cos(cam.theta) * hz);
    // 走错位置时的镜头抖一下（纯表现，不影响任何判定）
    if (shakeT > 0) {
      const d = shakeT / SHAKE_TIME;
      const s = shakeAmp * d * d;
      camera.position.x += Math.sin(shakeT * 120) * s;
      camera.position.y += Math.cos(shakeT * 97) * s * 0.6;
    }
    camera.lookAt(cam.target);
  }

  const SHAKE_TIME = 0.3;
  let shakeT = 0;
  let shakeAmp = 0.16;
  function shake(amp) {
    shakeAmp = amp == null ? 0.16 : amp;
    shakeT = SHAKE_TIME;
  }

  /* 被将军的王红脉冲 / 吃子的余韵：给单独一枚棋子打一下红光 */
  function flashPiece(id) {
    const n = nodes.get(id);
    if (n) n.flash = 1;
  }

  function orbit(dx, dy) {
    cam.thetaT -= dx * 0.007;
    cam.phiT = Math.max(0.16, Math.min(1.15, cam.phiT + dy * 0.006));
  }
  function zoom(f) {
    userZoomed = true;
    cam.radiusT = Math.max(baseDistance * 0.52, Math.min(baseDistance * 1.45, cam.radiusT * f));
  }
  function resetCamera() {
    cam.thetaT = -0.18;
    cam.phiT = 0.72;
    cam.radiusT = baseDistance;
    userZoomed = false;
  }
  function flipCamera() {
    cam.thetaT += Math.PI;
  }

  /* ---- 尺寸 ----
     按真实投影求距离：把棋盘 8 个角投影到屏幕，让最外侧的角刚好贴住画布边缘。
     这样竖屏时棋盘占满宽度，且透视近边不会被切掉。 */
  const fitCam = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const fitPts = [];
  for (const sx of [-4, 4]) for (const sz of [-4, 4]) for (const sy of [0, 0.95]) fitPts.push(new THREE.Vector3(sx, sy, sz));

  /* 教学关：把棋盘整体缩小一点并往下压，给上方的教练卡让出位置，
     否则 8·7 线（黑子所在的那两排）会被卡片挡住 */
  function setView(f, dy) {
    const k = f || 1;
    cam.target.y = 0.35 + (dy || 0);
    userZoomed = k !== 1;
    cam.radiusT = baseDistance * k;
  }
  function resetView() {
    cam.target.y = 0.35;
    userZoomed = false;
    cam.radiusT = baseDistance;
  }

  function fitDistance() {
    fitCam.fov = camera.fov;
    fitCam.aspect = camera.aspect;
    fitCam.updateProjectionMatrix();
    const phi = 0.66;
    let r = 14;
    for (let i = 0; i < 8; i++) {
      const y = Math.sin(phi) * r;
      const hz = Math.cos(phi) * r;
      fitCam.position.set(0, y + 0.4, hz);
      fitCam.lookAt(cam.target);
      fitCam.updateMatrixWorld();
      let mx = 0;
      let my = 0;
      for (const p of fitPts) {
        const v = p.clone().project(fitCam);
        mx = Math.max(mx, Math.abs(v.x));
        my = Math.max(my, Math.abs(v.y));
      }
      const k = Math.max(mx / 0.985, my / 0.86);
      if (Math.abs(k - 1) < 0.008) break;
      r *= k;
    }
    return Math.max(7.5, Math.min(40, r));
  }

  /* ---- 画质分档：high = 阴影 + 最高 2x 分辨率；low = 无阴影 + 最高 1x ---- */
  let lastW = 0;
  let lastH = 0;
  let lastDpr = 1;

  function applyQuality() {
    const on = quality === 'high';
    renderer.shadowMap.enabled = on;
    if (moonLight) moonLight.castShadow = on;
    // 切换阴影会改变着色器分支，需要让材质重新编译，否则会残留/缺失阴影贴图
    scene.traverse((o) => {
      const m = o.material;
      if (!m) return;
      if (Array.isArray(m)) m.forEach((x) => { x.needsUpdate = true; });
      else m.needsUpdate = true;
    });
    if (lastW) setSize(lastW, lastH, lastDpr);
  }

  function setQuality(level) {
    const next = level === 'low' ? 'low' : 'high';
    if (next === quality) return quality;
    quality = next;
    applyQuality();
    return quality;
  }

  function setSize(w, h, dpr) {
    lastW = w; lastH = h; lastDpr = dpr || 1;
    const cap = quality === 'high' ? 2 : 1;
    renderer.setPixelRatio(Math.min(dpr || 1, cap));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.fov = w < h ? 50 : 44;
    camera.updateProjectionMatrix();
    baseDistance = fitDistance();
    if (!userZoomed) cam.radiusT = baseDistance;
    cam.radius = Math.min(cam.radius, baseDistance * 1.3);
    applyCamera(0.05);
    return baseDistance;
  }

  /* ---- 拾取 ---- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function squareAt(px, py, w, h) {
    ndc.set((px / w) * 2 - 1, -(py / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(pickPlane, false)[0];
    if (!hit) return -1;
    const f = Math.floor(hit.point.x + 4);
    const r = Math.floor(4 - hit.point.z);
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return r * 8 + f;
  }

  /* 格心 → 屏幕坐标（自动化测试与教程箭头定位用） */
  const _sv = new THREE.Vector3();
  function sqScreen(sq, w, h) {
    _sv.copy(sqPos(sq)).project(camera);
    return [(_sv.x * 0.5 + 0.5) * w, (-_sv.y * 0.5 + 0.5) * h];
  }

  /* 点屏幕 → 落到哪儿。
     先打棋子（棋子有高度，直接点身子也该算选中），再打星标（目标格的星星浮在半空），
     最后才落到棋盘平面上。只打平面的话，点在棋子头顶会被投影到身后一格，
     手机上尤其明显——「点了棋子不动」就是这么来的。 */
  function pick(px, py, w, h) {
    ndc.set((px / w) * 2 - 1, -(py / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);

    // 棋盘平面先算出来：高个子棋子会挡住它身后那格，所以「点到哪一格」和
    // 「点到哪枚子」是两件事，调用方两样都要，才能自己决定听谁的。
    let planeSq = -1;
    const hit = ray.intersectObject(pickPlane, false)[0];
    if (hit) {
      const f = Math.floor(hit.point.x + 4);
      const r = Math.floor(4 - hit.point.z);
      if (f >= 0 && f <= 7 && r >= 0 && r <= 7) planeSq = r * 8 + f;
    }

    const ph = ray.intersectObjects(piecesRoot.children, true)[0];
    if (ph) {
      let o = ph.object;
      while (o && o.userData.pieceId == null && o.parent) o = o.parent;
      if (o && o.userData.pieceId != null) {
        const n = nodes.get(o.userData.pieceId);
        if (n && n.piece) return { sq: n.piece.sq, id: o.userData.pieceId, on: 'piece', plane: planeSq };
      }
    }

    const sh = ray.intersectObjects(starGroup.children, false)[0];
    if (sh && sh.object.userData.sq != null) {
      return { sq: sh.object.userData.sq, id: -1, on: 'star', plane: planeSq };
    }

    if (planeSq >= 0) return { sq: planeSq, id: -1, on: 'board', plane: planeSq };
    return { sq: -1, id: -1, on: 'sky', plane: -1 };
  }

  /* ---- 帧 ---- */
  let t = 0;
  /* ---- 夜色标记：未摘的星 · 护送灯 ---- */
  const starTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255,252,235,0.95)');
    rg.addColorStop(0.22, 'rgba(255,232,168,0.62)');
    rg.addColorStop(0.55, 'rgba(232,197,122,0.18)');
    rg.addColorStop(1, 'rgba(232,197,122,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
    // 四道光刺，做出「星」而不是「球」
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,246,214,0.75)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(64, 8); g.lineTo(64, 120);
    g.moveTo(8, 64); g.lineTo(120, 64);
    g.stroke();
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();

  const starGroup = new THREE.Group();
  scene.add(starGroup);

  function makeStar() {
    const mat = new THREE.SpriteMaterial({
      map: starTex, color: 0xffeeb8, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.86, 0.86, 1);
    sp.renderOrder = 4;
    starGroup.add(sp);
    return sp;
  }

  function setStars(obj) {
    const alive = ((obj && obj.stars) || []).filter((x) => x.by == null);
    while (starGroup.children.length < alive.length) makeStar();
    starGroup.children.forEach((sp, i) => {
      const st = alive[i];
      sp.visible = !!st;
      if (!st) return;
      sp.userData.ph = i * 1.6;
      sp.userData.sq = st.sq;
      sp.position.copy(sqPos(st.sq)).setY(0.7);
    });
  }

  let lanternId = null;
  const lanternRing = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.46, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
  );
  lanternRing.rotation.x = -Math.PI / 2;
  lanternRing.visible = false;
  scene.add(lanternRing);
  const lanternLight = new THREE.PointLight(0xffc978, 0, 3.4, 2);
  scene.add(lanternLight);

  function setLantern(id) {
    lanternId = id == null ? null : id;
    lanternRing.visible = false;
    lanternLight.intensity = 0;
  }

  function update(dt, state) {
    t += dt;
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    applyCamera(dt);
    starMat.uniforms.uTime.value = t;
    if (paintedMat) paintedMat.uniforms.uTime.value = t;
    moonGlow.material.opacity = 0.5 + Math.sin(t * 0.7) * 0.06;

    // 棋子位移：抓起 → 抛物线飞出 → 落下；选中悬浮是叠加量
    for (const [id, n] of nodes) {
      const isSel = state && state.selectedId === id;
      let hopY = 0;
      if (n.hop) {
        const a = n.hop;
        a.t += dt;
        let p = a.t / a.dur;
        if (p >= 1) {
          n.group.position.set(a.to.x, 0, a.to.z);
          n.hop = null;
        } else {
          // 水平：被抓起时几乎还在原地，中段掠过，末段收住
          const px = p * p * (3 - 2 * p);
          const x = a.from.x + (a.to.x - a.from.x) * px;
          const z = a.from.z + (a.to.z - a.from.z) * px;
          // 垂直：货真价实的抛物线 4hp(1-p)，起始上扬、落脚时加速砸下
          hopY = 4 * a.h * p * (1 - p);
          n.group.position.set(x, hopY, z);
        }
      }
      // 尺寸永远是 1：只有被选中时轻微抬起，不再放大缩小
      const liftTo = isSel && !n.hop ? 0.12 : 0;
      n.liftY += (liftTo - n.liftY) * (1 - Math.exp(-dt * 10));
      n.group.position.y = hopY + n.liftY;
      n.group.scale.setScalar(1);
      // 轮不到它行动的棋子靠颜色变暗表示，不动尺寸
      const want = state && state.dimIds && state.dimIds.has(id) ? 0.58 : 1;
      const flash = n.flash || 0;
      const flashing = flash > 0.004 || n.flashWas;
      if (Math.abs(n.dim - want) > 0.002 || flashing) {
        if (Math.abs(n.dim - want) > 0.002) n.dim += (want - n.dim) * (1 - Math.exp(-dt * 8));
        const f = 0.45 + 0.55 * n.dim;         // 1 → 1.0，暗态 → 0.77
        const em = 0.35 + 0.65 * n.dim;
        for (const s of n.mats) {
          s.m.color.copy(s.c).multiplyScalar(f);
          if (s.ec) {
            s.m.emissive.copy(s.ec);
            if (flash > 0.004) s.m.emissive.lerp(CHECK_RED, Math.min(1, flash));
          }
          s.m.emissiveIntensity = s.e * em * (1 + flash * 2.4);
        }
        n.flashWas = flash > 0.004;
      }
      if (n.flash) n.flash = Math.max(0, n.flash - dt * 2.1);
    }

    // 高亮呼吸
    hlMatMove.opacity = 0.42 + Math.sin(t * 2.6) * 0.16;
    hlMatDanger.opacity = 0.62 + Math.sin(t * 3.1) * 0.22;

    for (const sp of starGroup.children) {
      if (!sp.visible) continue;
      const ph = sp.userData.ph || 0;
      sp.position.y = 0.7 + Math.sin(t * 1.9 + ph) * 0.06;
      sp.material.opacity = 0.7 + Math.sin(t * 2.7 + ph) * 0.3;
    }

    if (lanternId != null) {
      const n = nodes.get(lanternId);
      if (n && n.piece && n.piece.alive) {
        lanternRing.visible = true;
        lanternRing.position.copy(n.group.position).setY(0.035);
        lanternRing.material.opacity = 0.55 + Math.sin(t * 2.2) * 0.22;
        lanternLight.position.copy(n.group.position).setY(0.9);
        lanternLight.intensity = 2.2 + Math.sin(t * 2.2) * 0.5;
      } else {
        lanternRing.visible = false;
        lanternLight.intensity = 0;
      }
    }
    hlMatCap.opacity = 0.6 + Math.sin(t * 3.4) * 0.16;
    if (selRing.visible) {
      selRing.material.opacity = 0.5 + Math.sin(t * 3) * 0.22;
      selRing.rotation.z += dt * 0.6;
    }
    if (checkRing.visible) {
      checkRing.material.opacity = 0.5 + Math.sin(t * 4.2) * 0.3;
      checkRing.scale.setScalar(1 + Math.sin(t * 4.2) * 0.05);
    }

    // 就绪光环跟随棋子
    readyMat.opacity = 0.34 + Math.sin(t * 3.1) * 0.14;
    let ri = 0;
    if (state && state.readyIds && state.readyIds.size) {
      for (const id of state.readyIds) {
        const n = nodes.get(id);
        const ring = readyRings[ri];
        if (!n) continue;
        if (!ring) break;
        ring.visible = true;
        ring.position.set(n.group.position.x, 0.018, n.group.position.z);
        ring.scale.setScalar(1 + Math.sin(t * 3.1 + ri * 1.7) * 0.05);
        ri += 1;
      }
    }
    for (; ri < readyRings.length; ri++) readyRings[ri].visible = false;
    renderer.render(scene, camera);
  }

  function render() {
    renderer.render(scene, camera);
  }

  return {
    renderer, scene, camera, cam, boardGroup, piecesRoot, squares,
    syncPieces, nodes, sqPos, squareAt, sqScreen, pick, shake, flashPiece, setSize, update, render,
    orbit, zoom, resetCamera, flipCamera, clearHighlights, showHighlights,
    setView, resetView,
    setStars, setLantern,
    debugMarks: () => ({
      hl: hlPool.filter((m) => m.visible).map((m) => [+m.position.x.toFixed(2), +m.position.z.toFixed(2)]),
      dg: dgPool.filter((m) => m.visible).map((m) => [+m.position.x.toFixed(2), +m.position.z.toFixed(2)]),
      last: lastMarks.filter((m) => m.visible).map((m) => [+m.position.x.toFixed(2), +m.position.z.toFixed(2)]),
      ready: readyRings.filter((m) => m.visible).map((m) => [+m.position.x.toFixed(2), +m.position.z.toFixed(2)]),
    }),
    setQuality,
    setSkyTexture,
    get painted() { return painted; },
    get skyUniforms() { return paintedMat && paintedMat.uniforms; },
    get quality() { return quality; },
    get baseDistance() { return baseDistance; },
    setZoomed(v) { userZoomed = v; },
    selRing, checkRing, lastMarks, readyRings,
    moonLight,
    dispose() { renderer.dispose(); },
  };
}
