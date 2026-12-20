/* ============================================================
   背景星空：整屏铺满的《星月夜》油画层
   · 一张 4096px 的公有领域扫描件（Wikimedia Commons, Google Art Project）
   · 屏幕空间全屏 quad，永远画在最前面（不参与 3D 深度），所以任何视口都铺满
   · 流动靠一张离线的笔触方向场 assets/sky-flow.jpg（tools/build-sky-flow.py 从画里量出来）：
     shader 沿着每个位置自己的笔触切向做位移，所以每一道圆弧是顺着自己那条弧在走、
     小圆弧转得快、大涡旋转得慢，而不是整幅图平移或整体缩放
   · 外加星点各自的呼吸闪烁与极轻的域扭曲
   · 边缘羽化到页面底色，中心压一层薄暗，保证棋盘与棋子读得清
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

const BG = 0x05070f;          // 与 renderer.setClearColor / 页面底色一致

/* 可平铺的多通道噪声：R/G 两套平滑噪声（域扭曲用），B 低频相位（每颗星自己的闪烁节奏） */
function makeNoiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);

  function layer(cell, seed) {
    const g = new Float32Array(cell * cell);
    let s = seed * 1103515245 + 12345;
    const rnd = () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    return (x, y) => {
      const fx = x * cell;
      const fy = y * cell;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const j0 = ((x0 % cell) + cell) % cell;
      const j1 = (j0 + 1) % cell;
      const i0 = ((y0 % cell) + cell) % cell;
      const i1 = (i0 + 1) % cell;
      const a = g[i0 * cell + j0];
      const b = g[i0 * cell + j1];
      const c = g[i1 * cell + j0];
      const d = g[i1 * cell + j1];
      return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
    };
  }

  // 两层噪声叠加 = 有细节但不碎；格点数取能被 256 整除的，保证平铺无缝
  const lr = [layer(4, 7), layer(8, 19)];
  const lg = [layer(5, 31), layer(9, 43)];
  const lb = [layer(3, 59)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const r = lr[0](u, v) * 0.62 + lr[1](u, v) * 0.38;
      const g = lg[0](u, v) * 0.58 + lg[1](u, v) * 0.42;
      const b = lb[0](u, v);
      const i = (y * size + x) * 4;
      data[i] = Math.round(r * 255);
      data[i + 1] = Math.round(g * 255);
      data[i + 2] = Math.round(b * 255);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/* 方向场未就绪时的占位：方向 (0,0)、可信度 0，整幅画静静待着 */
function flatFlow() {
  const t = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

const VERT = `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = `
  precision highp float;
  uniform sampler2D uMap, uFlow, uNoise;
  uniform vec2 uRes, uCover, uFocus;
  uniform float uTime, uSwirl, uTwinkle, uScrim;
  uniform vec3 uBg;
  varying vec2 vUv;

  float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }

  void main(){
    // 整幅画极慢的呼吸：放大 0.4%、漂移 0.2%，周期以几十秒计
    float breathe = 1.0 + 0.003 * sin(uTime * 0.089);
    vec2 drift = vec2(0.0012 * sin(uTime * 0.051), 0.0010 * sin(uTime * 0.043 + 1.7));
    vec2 base = uFocus + (vUv - 0.5) * uCover / breathe + drift * uSwirl;

    // ── 流动：每一段笔触顺着它自己的走向滑 ──────────────────────
    // uFlow 是离线量出来的方向场（R/G = 切向单位向量，B = 该处笔触的可信度）。
    // 位移沿切向、幅度按可信度缩放，所以每个圆弧是沿着自己那条弧线在走，
    // 小圆弧转得快、大涡旋转得慢，而不是整幅图平移或整体缩放。
    vec4 fl = texture2D(uFlow, base);
    vec2 dir = fl.rg * 2.0 - 1.0;
    float conf = fl.b;
    // 每片区域自己的相位：相邻的涡旋不同拍，才像各自在翻搅
    float fph = texture2D(uNoise, base * 3.1 + 0.19).b * 6.2831;
    float cyc = sin(uTime * 0.24 + fph)                      // 主流动，约 26 秒一轮
              + 0.30 * sin(uTime * 0.42 + fph * 1.7);        // 第二层，破掉整齐的"一起呼吸"
    // 方向场可信度只用来做幅度调节，别让暗处的圆弧完全不动
    conf = 0.32 + 0.68 * conf;
    // 画面下方是村庄与山脊，不是天空：那里的笔触少动一点，免得房子在滑
    conf *= mix(0.22, 1.0, smoothstep(0.10, 0.34, base.y));
    float amp = 0.020 * conf * uSwirl;
    vec2 flowUv = dir * (amp * cyc);

    // 域扭曲只留一点点：笔触边缘的"活的"微抖，流动交给上面
    vec2 w1 = texture2D(uNoise, base * 2.3 + vec2(uTime * 0.0038, uTime * 0.0026)).rg - 0.5;
    vec2 w2 = texture2D(uNoise, base * 5.7 - vec2(uTime * 0.0051, uTime * 0.0022)).rg - 0.5;
    vec2 warp = (w1 * 0.78 + w2 * 0.42) * 0.0032 * uSwirl;

    vec2 uv = base + flowUv + warp;
    vec3 c = texture2D(uMap, uv).rgb;

    // 画出来的星：亮部当星，按自己的相位慢慢呼吸，不是贴上去的装饰点
    float l = luma(c);
    float star = smoothstep(0.56, 0.90, l);
    // 每颗星自己的相位：高频噪声取样，邻星不同步，才不像整体调亮度
    float ph = texture2D(uNoise, base * 7.0 + 0.37).b * 6.2831;
    float tw = 0.5 + 0.5 * sin(uTime * 0.85 + ph);
    float glint = pow(0.5 + 0.5 * sin(uTime * 0.31 + ph * 1.7), 6.0);
    c += vec3(0.28, 0.23, 0.12) * star * (tw * 0.62 + glint * 0.38) * uTwinkle;

    // 星点闪烁层：一小把极细的亮点，各自呼吸、随画极慢漂移
    vec2 gp = base * 24.0 + vec2(uTime * 0.0035, uTime * 0.0012);
    vec2 gi = floor(gp);
    vec2 gf = fract(gp);
    float seed = texture2D(uNoise, gi * 0.037).r;
    vec2 off = vec2(fract(seed * 17.3), fract(seed * 29.7)) - 0.5;
    float d2 = length(gf - 0.5 - off * 0.55);
    float pt = smoothstep(0.10, 0.0, d2) * step(0.52, seed);
    float ph2 = texture2D(uNoise, gi * 0.061 + 0.11).g * 6.2831;
    pt *= 0.5 + 0.5 * sin(uTime * (0.55 + seed * 1.1) + ph2);
    c += vec3(0.85, 0.80, 0.62) * pt * 0.42 * uTwinkle;

    // 调色：整体压一档、偏冷，让棋盘上黑白子的对比先跳出来
    c *= 0.97;
    c *= mix(1.0, 1.10, smoothstep(0.34, 1.0, vUv.y));   // 上半幅留足亮部，星才跳
    c = mix(c, c * vec3(0.90, 0.96, 1.09), 0.22);

    // 中心薄暗（棋盘落在这儿）+ 底部收进 UI
    vec2 q = (vUv - vec2(0.5, 0.54)) * vec2(uRes.x / max(1.0, uRes.y), 1.0);
    float mid = smoothstep(0.95, 0.05, length(q));
    c *= mix(1.0, 0.74, mid * 0.52 * uScrim);
    c *= mix(0.64, 1.0, smoothstep(0.0, 0.26, vUv.y));

    // 四边羽化到页面底色：不硬裁
    float fe = smoothstep(0.0, 0.055, vUv.x) * smoothstep(0.0, 0.055, 1.0 - vUv.x)
             * smoothstep(0.0, 0.07, vUv.y) * smoothstep(0.0, 0.09, 1.0 - vUv.y);
    c = mix(uBg, c, fe);

    gl_FragColor = vec4(c, 1.0);
  }
`;

export function createSkyBackground(renderer) {
  const uniforms = {
    uMap: { value: null },
    uFlow: { value: flatFlow() },   // 方向场没到之前：零位移
    uNoise: { value: makeNoiseTexture() },
    uRes: { value: new THREE.Vector2(1, 1) },
    uCover: { value: new THREE.Vector2(1, 1) },
    uFocus: { value: new THREE.Vector2(0.58, 0.5) },
    uTime: { value: 0 },
    uSwirl: { value: 1 },
    uTwinkle: { value: 1 },
    uScrim: { value: 1 },
    uBg: { value: new THREE.Color(BG) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  /* ---- 天空先画进一张低分辨率离屏缓冲，再整屏贴回来 ----
     油画本来就是软笔触，按 1×（CSS 像素，不再乘 DPR 2）渲染再双线性放大几乎看不出；
     省掉的却是整整 4 倍的整屏 shader 像素。低画质再降到 0.7×。 */
  const rt = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, stencilBuffer: false,
  });
  rt.texture.generateMipmaps = false;
  rt.texture.wrapS = THREE.ClampToEdgeWrapping;
  rt.texture.wrapT = THREE.ClampToEdgeWrapping;
  const blitMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rt.texture } },
    vertexShader: VERT,
    fragmentShader: 'precision highp float; uniform sampler2D uTex; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uTex, vUv); }',
    depthTest: false,
    depthWrite: false,
  });
  const blitScene = new THREE.Scene();
  const blitMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blitMat);
  blitMesh.frustumCulled = false;
  blitScene.add(blitMesh);
  const blitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let scale = 1;

  // 画作焦点（纹理 uv，0,0 在左下）：主涡旋略偏右，竖屏裁出来的那条带正好压住它
  const FOCUS = { x: 0.58, y: 0.50 };
  let texAspect = 4096 / 3244;
  let ready = false;
  let w = 1;
  let h = 1;
  let map = null;
  let onReady = null;

  function fit() {
    const scr = w / Math.max(1, h);
    let cw = 1;
    let ch = 1;
    if (scr < texAspect) cw = scr / texAspect;   // 竖屏：横向裁，整幅高度都留着
    else ch = texAspect / scr;                    // 横屏：纵向裁
    // 取景窗必须整块落在画里：焦点偏右（0.58），宽屏 cw=1 时右缘会算到 1.08，
    // ClampToEdge 会把最右一列像素拉成竖条 —— 所以把焦点夹回可取范围
    const fx = Math.min(1 - cw / 2, Math.max(cw / 2, FOCUS.x));
    const fy = Math.min(1 - ch / 2, Math.max(ch / 2, FOCUS.y));
    uniforms.uCover.value.set(cw, ch);
    uniforms.uFocus.value.set(fx, fy);
  }

  function resizeRT() {
    const rw = Math.max(1, Math.min(2048, Math.round(w * scale)));
    const rh = Math.max(1, Math.min(2048, Math.round(h * scale)));
    if (rt.width !== rw || rt.height !== rh) rt.setSize(rw, rh);
  }
  function setSize(nw, nh) {
    w = Math.max(1, nw || 1);
    h = Math.max(1, nh || 1);
    uniforms.uRes.value.set(w, h);
    fit();
    resizeRT();
  }
  function setScale(k) {
    scale = Math.max(0.25, Math.min(1.5, k || 1));
    resizeRT();
  }

  /* 笔触方向场：离线由 tools/build-sky-flow.py 从画作本身量出来（R/G=切向，B=可信度）。
     只有 50 KB，和主贴图分开加载，主贴图先画、方向场到了一秒内就接上流动。 */
  function setFlow(url) {
    if (!url) return;
    new THREE.TextureLoader().load(url, (t) => {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      if ('colorSpace' in t) t.colorSpace = THREE.NoColorSpace;
      t.needsUpdate = true;
      uniforms.uFlow.value = t;
    }, undefined, () => { /* 拿不到方向场：uFlow 保持 null 会报错，兜一层纯色 */ });
  }

  function setTexture(url) {
    const loader = new THREE.TextureLoader();
    loader.load(url, (t) => {
      map = t;
      if (t.image && t.image.width && t.image.height) texAspect = t.image.width / t.image.height;
      // 各向异性拉到这台机器的上限：斜着看棋盘时背景的笔触也不会糊成一片
      const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
      t.anisotropy = maxAniso;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      if ('colorSpace' in t) t.colorSpace = THREE.NoColorSpace;
      t.needsUpdate = true;
      uniforms.uMap.value = t;
      ready = true;
      fit();
      if (onReady) onReady(t);
    }, undefined, () => { /* 加载失败：保留程序化夜空 */ });
  }

  function update(t, quality) {
    uniforms.uTime.value = t;
    // 低画质：只留一点点流动，闪烁收半，保住帧率
    const low = quality === 'low';
    uniforms.uSwirl.value = low ? 0.35 : 1;
    uniforms.uTwinkle.value = low ? 0.5 : 1;
  }

  return {
    scene,
    camera,
    material: mat,
    uniforms,
    setSize,
    setTexture,
    setFlow,
    update,
    fit,
    render() {
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);        // 低分辨率把天空算完
      renderer.setRenderTarget(prev);
      renderer.render(blitScene, blitCam);   // 整屏贴回（线性过滤放大）
    },
    setScale,
    get bufferSize() { return [rt.width, rt.height]; },
    onReady: (fn) => { onReady = fn; if (ready) fn(map); },
    get ready() { return ready; },
    get texture() { return map; },
  };
}
