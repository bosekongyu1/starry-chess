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

/* ---------------- 棋子轮廓 ----------------
   六种棋子按斯汤顿的辨识特征逐个建模，不再共用一个身体：
     兵  球顶 + 领圈 + 喇叭底（最小）
     马  真马头侧影：口鼻 / 耳 / 鬃毛 / 颈弧（不再是一片竖着的板）
     象  主教冠：尖顶 + 斜切口 + 顶珠
     车  塔身近乎直筒 + 顶部一圈城垛凹口（平顶）
     后  第二高：冠冕一圈尖齿 + 顶珠
     王  全场最高：冠顶一个十字
   高度：王 1.52 > 后 1.36 > 车 1.19 ≈ 象 1.22 > 马 1.02 > 兵 0.74
   正常对弈视角下一个剪影就能分出种类。
   ------------------------------------------------------------ */

function profilePawn() {
  return [
    [0.0, 0.0], [0.235, 0.0], [0.235, 0.035], [0.2, 0.06], [0.155, 0.1],
    [0.115, 0.17], [0.1, 0.26], [0.115, 0.31], [0.155, 0.35], [0.165, 0.39],
    [0.14, 0.42], [0.115, 0.44], [0.15, 0.5], [0.175, 0.58], [0.16, 0.64],
    [0.115, 0.68], [0.075, 0.7], [0.0, 0.705],
  ];
}

/* 车：直筒塔身，上部外扩成塔顶；真正的辨识点是顶上那圈城垛 */
function profileRook() {
  return [
    [0.0, 0.0], [0.275, 0.0], [0.275, 0.045], [0.235, 0.085], [0.195, 0.13],
    [0.183, 0.26], [0.181, 0.52], [0.185, 0.74], [0.198, 0.82], [0.245, 0.87],
    [0.262, 0.90], [0.262, 1.00], [0.215, 1.00], [0.0, 0.985],
  ];
}

/* 象：细身 + 主教冠（锥面直上，冠上切一道斜口） */
function profileBishop() {
  return [
    [0.0, 0.0], [0.255, 0.0], [0.255, 0.045], [0.215, 0.08], [0.155, 0.14],
    [0.128, 0.26], [0.118, 0.42], [0.132, 0.54], [0.178, 0.585], [0.178, 0.615],
    [0.135, 0.63], [0.168, 0.66], [0.163, 0.76], [0.132, 0.88], [0.092, 1.00],
    [0.052, 1.09], [0.026, 1.13], [0.0, 1.145],
  ];
}

/* 后：第二高；冠冕一圈尖齿 + 顶珠，没有十字 */
function profileQueen() {
  return [
    [0.0, 0.0], [0.30, 0.0], [0.30, 0.048], [0.25, 0.09], [0.185, 0.16],
    [0.15, 0.32], [0.142, 0.54], [0.155, 0.66], [0.20, 0.72], [0.162, 0.76],
    [0.126, 0.79], [0.155, 0.86], [0.198, 0.98], [0.205, 1.10], [0.185, 1.16],
    [0.14, 1.19], [0.0, 1.20],
  ];
}

/* 王：全场最高；冠更宽更厚，顶上立十字 */
function profileKing() {
  return [
    [0.0, 0.0], [0.315, 0.0], [0.315, 0.05], [0.262, 0.095], [0.19, 0.17],
    [0.152, 0.34], [0.144, 0.58], [0.158, 0.70], [0.212, 0.77], [0.172, 0.81],
    [0.13, 0.84], [0.162, 0.92], [0.205, 1.06], [0.215, 1.19], [0.19, 1.26],
    [0.125, 1.29], [0.0, 1.30],
  ];
}

const PROFILES = {
  p: profilePawn,
  r: profileRook,
  b: profileBishop,
  q: profileQueen,
  k: profileKing,
};

function lathe(points, segs = 40) {
  const v = points.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(v, segs);
  g.computeVertexNormals();
  return g;
}

/* 马：真正的侧影 —— 脖子在后、口鼻前伸（+x）、耳朵立起、鬃毛沿颈背垂下。
   侧影宽度 0.70、高 1.02，是这个尺寸下还能读出"马"的最小体量。 */
function knightGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.18, 0.0);              // 颈后根部
  s.lineTo(0.155, 0.0);              // 胸前根部
  s.bezierCurveTo(0.205, 0.10, 0.208, 0.24, 0.215, 0.36);  // 脖子前缘
  s.bezierCurveTo(0.222, 0.415, 0.24, 0.44, 0.30, 0.452);  // 下颌向前
  s.bezierCurveTo(0.38, 0.468, 0.44, 0.49, 0.468, 0.528);  // 口鼻下缘
  s.bezierCurveTo(0.486, 0.552, 0.474, 0.598, 0.436, 0.606); // 鼻头
  s.bezierCurveTo(0.398, 0.614, 0.356, 0.628, 0.318, 0.672); // 鼻梁上行
  s.bezierCurveTo(0.282, 0.716, 0.248, 0.772, 0.206, 0.818); // 面部
  s.bezierCurveTo(0.176, 0.852, 0.146, 0.878, 0.118, 0.896); // 额顶
  s.lineTo(0.146, 1.012);            // 耳尖（向前倾）
  s.lineTo(0.052, 0.918);            // 耳后
  s.bezierCurveTo(0.010, 0.900, -0.024, 0.876, -0.052, 0.842); // 鬃毛顶
  s.bezierCurveTo(-0.108, 0.788, -0.160, 0.708, -0.196, 0.612); // 鬃毛向后下
  s.bezierCurveTo(-0.232, 0.512, -0.240, 0.376, -0.226, 0.256); // 颈背
  s.bezierCurveTo(-0.214, 0.156, -0.198, 0.070, -0.18, 0.0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.30,
    bevelEnabled: true,
    bevelSize: 0.024,
    bevelThickness: 0.024,
    bevelSegments: 3,
    curveSegments: 18,
  });
  g.translate(0, 0, -0.15);
  return g;
}

/* ---------------- 单枚棋子 ---------------- */
const HEIGHT = { p: 0.705, n: 1.02, b: 1.19, r: 1.16, q: 1.345, k: 1.48 };

function tMesh(geo, mat, g, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = !!opts.receive;
  if (opts.pos) m.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  if (opts.scale) m.scale.setScalar(opts.scale);
  g.add(m);
  return m;
}

function buildPiece(type, mats) {
  const g = new THREE.Group();
  const mat = mats.body;
  const trim = mats.trim;
  const shade = mats.shade || trim;

  /* 统一底座：一道压边 + 一圈亮线，六种棋子共用一个"落在地上的影子" */
  const baseR = type === 'k' || type === 'q' ? 0.30 : type === 'p' ? 0.238 : 0.268;
  tMesh(lathe([[0, 0], [baseR, 0], [baseR, 0.042], [baseR * 0.84, 0.062], [0, 0.062]], 40), trim, g, { receive: true });
  tMesh(new THREE.TorusGeometry(baseR * 0.93, 0.011, 6, 44), trim, g, {
    pos: [0, 0.03, 0], rot: [Math.PI / 2, 0, 0],
  });

  if (type === 'n') {
    // 马：颈根 + 真正的马头侧影（口鼻朝前，玩家正面就能认出）
    tMesh(lathe([[0, 0.05], [0.19, 0.05], [0.19, 0.10], [0.165, 0.15], [0.13, 0.20], [0, 0.21]], 32), trim, g);
    const head = tMesh(knightGeometry(), mat, g, { pos: [0, 0.20, 0], scale: 0.74 });
    head.userData.isHead = true;
    // 眼睛：一颗深色小珠。十几像素高的马上，"一个深点"比整条侧影更早被认出来
    const eye = mats.eye || trim;
    tMesh(new THREE.SphereGeometry(0.03, 10, 8), eye, g, { pos: [0.152, 0.778, 0.118] });
    tMesh(new THREE.SphereGeometry(0.03, 10, 8), eye, g, { pos: [0.152, 0.778, -0.118] });
    g.scale.setScalar(1.12);
    // 鬃毛：沿颈背的一列小片，侧面看是毛，正面看是檐
    for (let i = 0; i < 5; i++) {
      const y = 0.40 + i * 0.075;
      tMesh(new THREE.BoxGeometry(0.05, 0.062, 0.135), trim, g, {
        pos: [-0.118 - i * 0.012, y, 0], rot: [0, 0, 0.30 - i * 0.05],
      });
    }
    return g;
  }

  const body = new THREE.Mesh(lathe(PROFILES[type]()), mat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  if (type === 'r') {
    // 车：顶部一圈城垛，凹口之间留出真正的空隙
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      tMesh(new THREE.BoxGeometry(0.105, 0.15, 0.105), mat, g, {
        pos: [Math.cos(a) * 0.196, 1.045, Math.sin(a) * 0.196],
      });
    }
    tMesh(lathe([[0, 0.98], [0.205, 0.98], [0.205, 1.005], [0, 1.005]], 32), shade, g);
  }

  if (type === 'b') {
    // 象：冠尖顶珠 + 一道斜切口贯穿冠面（正面、侧面都看得出那道缝）
    tMesh(new THREE.SphereGeometry(0.05, 14, 12), trim, g, { pos: [0, 1.175, 0] });
    tMesh(new THREE.BoxGeometry(0.44, 0.042, 0.30), shade, g, {
      pos: [0, 0.90, 0], rot: [0, 0, 0.72],
    });
    tMesh(new THREE.BoxGeometry(0.30, 0.03, 0.028), trim, g, {
      pos: [0, 0.955, 0.128], rot: [0, 0, 0.72],
    });
  }

  if (type === 'q') {
    // 后：一圈尖齿冠 + 齿尖顶珠 + 正中大珠
    const teeth = 9;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const tip = [Math.cos(a) * 0.185, 1.30, Math.sin(a) * 0.185];
      tMesh(new THREE.ConeGeometry(0.043, 0.15, 8), trim, g, { pos: [tip[0], 1.235, tip[2]] });
      tMesh(new THREE.SphereGeometry(0.03, 10, 8), trim, g, { pos: tip });
    }
    tMesh(new THREE.SphereGeometry(0.052, 14, 12), trim, g, { pos: [0, 1.30, 0] });
  }

  if (type === 'k') {
    // 王：冠顶一个十字，全场最高（十字比冠还宽，剪影一眼是王）
    tMesh(new THREE.BoxGeometry(0.056, 0.235, 0.056), trim, g, { pos: [0, 1.40, 0] });
    tMesh(new THREE.BoxGeometry(0.185, 0.052, 0.056), trim, g, { pos: [0, 1.432, 0] });
    tMesh(new THREE.SphereGeometry(0.045, 12, 10), trim, g, { pos: [0, 1.30, 0] });
  }

  // 整枚放大一点：棋子在格子里要占得住，正常对弈距离才读得出种类
  g.scale.setScalar(1.12);
  return g;
}

export const PIECE_HEIGHT = HEIGHT;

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
      // 以前这里是个二元开关（梯度一大就换成沿梯度方向），开关边界会把画面切成一块块硬边；
      // 改成平滑过渡，笔触方向连续变化
      float gl = length(grad);
      vec2 gdir = gl > 1e-6 ? grad / gl : vec2(1.0, 0.0);
      vec2 flow = normalize(mix(vec2(1.0, 0.0), vec2(-gdir.y, gdir.x), smoothstep(0.00015, 0.0016, gl)) + vec2(1e-6));
      vec2 d = flow * uTexel * 2.4;
      vec3 s1 = texture2D(uMap, uv + d).rgb;
      vec3 s2 = texture2D(uMap, uv - d).rgb;
      vec3 base = c0 + (c0 - 0.5 * (s1 + s2)) * 0.30;

      // 颜料脊线：亮度当高度场，侧光扫过 → 厚涂真的立起来
      vec3 nrm = normalize(vec3(-lx * 3.0, -ly * 3.0, 0.75));
      vec3 L = normalize(vec3(-0.42, 0.72, 0.55));
      float diff = max(dot(nrm, L), 0.0);
      base *= 0.90 + 0.20 * diff;
      base += pow(diff, 8.0) * 0.09 * vec3(1.0, 0.97, 0.88);

      // 细笔触颗粒，近看不是塑料
      vec2 buv = vec2(vUv.x * uRepeat, vUv.y) * uBrushScale;
      base *= 0.955 + 0.075 * texture2D(uBrush, buv).r;

      // 调色：钴蓝更深、星光更黄
      base = mix(vec3(luma(base)), base, 1.26) * 0.90;

      // 画布颗粒
      base += (hash(gl_FragCoord.xy * 0.85) - 0.5) * 0.008;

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
      // assets/sky-night.jpg 是离线做过「边缘淡接」的无缝图（首尾像素完全相同），
      // 所以这里用普通重复平铺：镜像平铺会在折线处把画面翻过来，反而露出一道硬折痕。
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.anisotropy = Math.min(8, maxAniso);
      // 不用 mipmap：贴图在接缝处首尾像素完全一致，但 mip 链是按「非周期」降采样的，
      // 接缝那一行的低 mip 会把画面两端糊在一起，于是平铺边界上出现一条横贯天空的硬线。
      // 天空基本是 1:1 采样，不用 mip 也不会闪。
      map.minFilter = THREE.LinearFilter;
      map.generateMipmaps = false;
      brush.wrapS = brush.wrapT = THREE.MirroredRepeatWrapping;
      brush.anisotropy = Math.min(4, maxAniso);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: map },
          uBrush: { value: brush },
          uTime: { value: 0 },
          // 画幅沿 360° 铺 3 遍：这一档既能让笔触大小接近真迹，又不会让画面重复得太密
          // 画幅沿 360° 铺两遍、纵向铺两遍：每个副本 180°×90°，长宽比与画作接近，
          // 既不会把星星拉成长条，也不会因为铺四遍把同一片星云叠成一圈花边
          // 画幅沿 360° 铺两遍、纵向铺两遍：每个副本 180°×90°，长宽比与画作接近
          uOffset: { value: new THREE.Vector2(-0.62, -0.38) },
          uRepeat: { value: 2 },
          vScale: { value: 2 },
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
  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x131b2c, 1.0));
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
  // 背后一盏冷色补光：从棋盘后上方扫过来，给所有棋子的轮廓勾一道边
  const backRim = new THREE.DirectionalLight(0x9fd0ff, 0.85);
  backRim.position.set(-3, 4.5, -9);
  scene.add(backRim);
  const underGlow = new THREE.PointLight(0x2b6f7a, 4, 14, 2);
  underGlow.position.set(0, -1.6, 0);
  scene.add(underGlow);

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
  // 细微的粗糙度起伏：一块噪声贴图当 bumpMap + roughnessMap，
  // 高光被打散之后不再是一层塑料膜，而是磨过的石/蜡
  const grain = noiseTexture(96, [128, 128, 128], 46);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(3, 5);

  const ivory = new THREE.MeshPhysicalMaterial({
    color: 0xfff4de, roughness: 0.44, metalness: 0.03,
    clearcoat: 0.34, clearcoatRoughness: 0.42,
    sheen: 0.5, sheenColor: new THREE.Color(0xffe6bd), sheenRoughness: 0.45,
    emissive: 0x3b2c14, emissiveIntensity: 0.42,
    bumpMap: grain, bumpScale: 0.022, roughnessMap: grain,
  });
  const ivoryTrim = new THREE.MeshStandardMaterial({ color: 0xd8bd8c, roughness: 0.3, metalness: 0.72, emissive: 0x2a1e08, emissiveIntensity: 0.35 });
  const ivoryShade = new THREE.MeshStandardMaterial({ color: 0xb99a68, roughness: 0.5, metalness: 0.25, emissive: 0x1c1408, emissiveIntensity: 0.2 });
  const onyx = new THREE.MeshPhysicalMaterial({
    color: 0x2a3c60, roughness: 0.5, metalness: 0.3,
    clearcoat: 0.26, clearcoatRoughness: 0.4,
    sheen: 0.42, sheenColor: new THREE.Color(0x8fb6ee), sheenRoughness: 0.5,
    emissive: 0x1a2b47, emissiveIntensity: 0.62,
    bumpMap: grain, bumpScale: 0.022, roughnessMap: grain,
  });
  // 蓝子的亮部走冷银（月光），白子走暖金（烛光）：两侧靠色温分辨，不靠明度硬撑
  // 蓝子的「识别线」（王的十字、后的冠、象的尖）在远景里必须比形体本身更亮，
  // 否则深藏青在深格上会糊成一团剪影
  const onyxTrim = new THREE.MeshStandardMaterial({
    color: 0xe8f2ff, roughness: 0.22, metalness: 0.86,
    emissive: 0x5b86c4, emissiveIntensity: 0.88,
  });
  const onyxShade = new THREE.MeshStandardMaterial({ color: 0x0b1424, roughness: 0.6, metalness: 0.3, emissive: 0x060c18, emissiveIntensity: 0.25 });
  // 描边壳：给两种颜色都套一层，蓝子在深格上的轮廓靠它撑住
  const hullMatW = new THREE.MeshBasicMaterial({
    color: 0xffe3ac, side: THREE.BackSide, transparent: true, opacity: 0.22, depthWrite: false,
  });
  const hullMat = new THREE.MeshBasicMaterial({
    color: 0xd2e6ff, side: THREE.BackSide, transparent: true, opacity: 0.78, depthWrite: false,
  });

  /* 给一枚棋子套上描边：每个 mesh 同几何、放大一点点、只画背面 */
  function addHull(group, mat, k = 1.032) {
    const add = [];
    group.traverse((o) => {
      if (o.isMesh && o.geometry) add.push(o);
    });
    for (const o of add) {
      const hull = new THREE.Mesh(o.geometry, mat);
      // 描边壳必须继承原 mesh 的缩放：马头是 0.74 缩放的挤出体，
      // 直接写死 1.032 会生成一个放大 40% 的幽灵轮廓
      hull.scale.copy(o.scale).multiplyScalar(k);
      hull.position.copy(o.position);
      hull.rotation.copy(o.rotation);
      hull.userData.hull = true;
      hull.renderOrder = -1;
      o.parent.add(hull);
    }
  }

  // 马的眼睛：白子用深色（象牙上的一个墨点），蓝子用自发光冷银（暗底上的一个亮点）
  const eyeW = new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 0.55, metalness: 0.1 });
  const eyeB = new THREE.MeshBasicMaterial({ color: 0xdcecff });
  const proto = {};
  const tmpl = {};
  for (const t of TYPES) {
    proto[t] = {
      w: buildPiece(t, { body: ivory, trim: ivoryTrim, shade: ivoryShade, eye: eyeW }),
      b: buildPiece(t, { body: onyx, trim: onyxTrim, shade: onyxShade, eye: eyeB }),
    };
    addHull(proto[t].b, hullMat, 1.055);  // 蓝子：描边更厚一档，远景也能分出王/后/象
    addHull(proto[t].w, hullMatW);  // 白子：极淡一圈暖边，去掉塑料平涂感
  }

  const onLand = typeof opts.onLand === 'function' ? opts.onLand : null;

  const piecesRoot = new THREE.Group();
  scene.add(piecesRoot);

  const nodes = new Map();     // pieceId -> { group, piece }

  function sqPos(sq) {
    const f = sq & 7;
    const r = sq >> 3;
    return new THREE.Vector3(f - 3.5, 0, 3.5 - r);
  }

  /* 正在倒下的棋子（被吃的那一刻开始倒，400ms 后从场景移除） */
  const dying = [];
  const killing = new Set();   // 已经登记「等落地再倒」的棋子

  /* 被吃：不立刻消失，先倾倒 + 缩小。由落地事件调用，保证画面与声音同一个瞬间 */
  function kill(id) {
    const n = nodes.get(id);
    killing.delete(id);
    if (!n) return;
    nodes.delete(id);
    n.hop = null;
    n.death = { t: 0, dur: 0.42, spin: (Math.random() < 0.5 ? -1 : 1) * 1.55 };
    dying.push(n);
  }

  /* 重开一局 / 换夜：把正在倒的和等着倒的一次清干净 */
  function flushKills() {
    for (const id of killing) {
      const n = nodes.get(id);
      if (n) { piecesRoot.remove(n.group); nodes.delete(id); }
    }
    killing.clear();
    for (const n of dying) piecesRoot.remove(n.group);
    dying.length = 0;
  }

  /* keepIds：这些棋子这一帧先别删，等它的落地事件再倒（被吃的那一枚） */
  function syncPieces(pieces, keepIds) {
    // 移除已阵亡
    for (const [id, n] of nodes) {
      const p = pieces.find((x) => x.id === id);
      if (!p || !p.alive) {
        if (keepIds && keepIds.has(id)) { killing.add(id); continue; }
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
          // 下限 0.32s：再短就看不出是「滑过去」而不是「跳过去」
          dur: Math.max(0.32, 0.32 + 0.055 * d),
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
  // 落点要一眼看得见：颜色更亮、面积更大、不透明度更高（远景/低亮度屏都吃得住）
  // 落点光点：用加法混合，深色格上也亮得起来（普通混合在深蓝格上会变成一团黑）
  const hlMatMove = new THREE.MeshBasicMaterial({
    color: 0x9dffe8, transparent: true, opacity: 0.85, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const hlMatCap = new THREE.MeshBasicMaterial({ color: 0xffd483, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  const dangerGeo = new THREE.RingGeometry(0.44, 0.52, 40);
  const hlMatDanger = new THREE.MeshBasicMaterial({ color: 0xff5468, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const dgPool = [];
  const discGeo = new THREE.RingGeometry(0.19, 0.38, 32);
  const ringGeo = new THREE.RingGeometry(0.34, 0.5, 40, 1, 0, Math.PI * 2);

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
    // 缩放单独用更慢的一档：滚轮一格一格地来，镜头要「滑」过去而不是跳过去
    cam.radius += (cam.radiusT - cam.radius) * (1 - Math.exp(-dt * 6.5));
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

  /* 目标格「星圈」：教学关里光有一个柔光点，玩家看不出「要走到哪一格」。
     所以在目标格上再铺一圈金色脉冲环，星 + 环一起指路。 */
  const hintRings = [];
  const hintMat = new THREE.MeshBasicMaterial({
    color: 0xffdd8e, transparent: true, opacity: 0.55, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const hintGeo = new THREE.RingGeometry(0.26, 0.47, 48);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(hintGeo, hintMat);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    hintRings.push(m);
  }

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
      // 教学关的目标格放大一点，配合下面的金圈一起指路
      const big = obj && obj.hint ? 1.22 : 0.86;
      sp.scale.set(big, big, 1);
      sp.position.copy(sqPos(st.sq)).setY(0.7);
    });
    // 目标格金圈：只有教学关（hint）才铺
    let hi = 0;
    if (obj && obj.hint) {
      for (const st of alive) {
        const ring = hintRings[hi];
        if (!ring) break;
        ring.visible = true;
        const p = sqPos(st.sq);
        ring.position.set(p.x, 0.03, p.z);
        hi += 1;
      }
    }
    for (; hi < hintRings.length; hi++) hintRings[hi].visible = false;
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
    // 倒下的棋子：向一侧倾倒 + 缩到看不见
    for (let i = dying.length - 1; i >= 0; i--) {
      const n = dying[i];
      const d = n.death;
      d.t += dt;
      const k = Math.min(1, d.t / d.dur);
      n.group.rotation.z = d.spin * k * 1.35;
      n.group.position.y = -0.06 * k;
      const sc = 1 - k * k * 0.98;
      n.group.scale.setScalar(Math.max(0.02, sc));
      if (k >= 1) {
        piecesRoot.remove(n.group);
        dying.splice(i, 1);
      }
    }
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
        // 每帧最多推 1/3 段：即使掉到 4fps，也至少看得见三帧的滑行，不会一帧瞬移
        a.t = Math.min(a.dur, a.t + Math.min(dt, a.dur * 0.34));
        let p = a.t / a.dur;
        if (p >= 1) {
          n.group.position.set(a.to.x, 0, a.to.z);
          n.hop = null;
          // 落地：音效 / 粒子 / 被吃子倒下 全部挂在这一个回调上
          if (onLand) onLand(id, a);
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

    // 目标格金圈呼吸
    hintMat.opacity = 0.5 + Math.sin(t * 3.4) * 0.22;
    for (let i = 0; i < hintRings.length; i++) {
      const r = hintRings[i];
      if (r.visible) r.scale.setScalar(1 + Math.sin(t * 3.4 + i * 1.2) * 0.07);
    }
    renderer.render(scene, camera);
  }

  function render() {
    renderer.render(scene, camera);
  }

  return {
    renderer, scene, camera, cam, boardGroup, piecesRoot, squares,
    syncPieces, nodes, sqPos, squareAt, sqScreen, pick, shake, flashPiece, setSize, update, render,
    /* 极低帧率兜底：立刻把还在半空的棋子按到位，并触发它自己的落地回调。
       顺序仍然是「先落地，再出声」。 */
    settleHops() {
      let any = false;
      for (const [id, n] of nodes) {
        const a = n.hop;
        if (!a) continue;
        n.hop = null;
        n.group.position.set(a.to.x, 0, a.to.z);
        any = true;
        if (onLand) onLand(id, a);
      }
      return any;
    },
    kill, flushKills, hopMs: (a, b) => Math.max(0.32, 0.32 + 0.055 * Math.hypot((a & 7) - (b & 7), (a >> 3) - (b >> 3))),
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
    cam, selRing, checkRing, lastMarks, readyRings,
    moonLight,
    dispose() { renderer.dispose(); },
  };
}
