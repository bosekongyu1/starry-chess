/* ============================================================
   平台适配：浏览器
   ============================================================ */
export function createPlatform() {
  const glCanvas = document.createElement('canvas');       // 3D 画布（铺在底层）
  const mainCanvas = document.getElementById('stage');     // 2D 界面画布（叠在上层）
  glCanvas.id = 'gl';
  glCanvas.setAttribute('aria-hidden', 'true');   // 装饰性 3D 层：读屏只看上面那层界面
  document.body.insertBefore(glCanvas, mainCanvas);
  const ctx = mainCanvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  /* 安全区：index.html 的 #safe 用 env(safe-area-inset-*) 撑出四边内边距，这里读回来。
     刘海屏 / 灵动岛 / 底部横条都在里面；桌面读出来是 0，回退到原来的 8。 */
  const safe = { top: 8, bottom: 8, left: 0, right: 0 };
  function readSafe() {
    const el = document.getElementById('safe');
    if (!el || typeof getComputedStyle !== 'function') return;
    const cs = getComputedStyle(el);
    const px = (v) => { const n = parseFloat(v); return isFinite(n) && n > 0 ? Math.round(n) : 0; };
    safe.top = Math.max(8, px(cs.paddingTop));
    safe.bottom = Math.max(8, px(cs.paddingBottom));
    safe.left = px(cs.paddingLeft);
    safe.right = px(cs.paddingRight);
  }
  readSafe();

  /* 系统级「减少动态效果」：第一次读设置，运行中切换也跟着变（prefers-reduced-motion） */
  const rmQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const motion = { reduced: !!(rmQuery && rmQuery.matches) };
  if (rmQuery && rmQuery.addEventListener) rmQuery.addEventListener('change', (e) => { motion.reduced = !!e.matches; });

  const listeners = [];
  const resizeFns = [];
  const keyFns = [];
  /* 键盘只把按键原样转给上层，怎么用在 app.js 里定；返回 true 表示这一下已被接管 */
  function onKey(fn) { keyFns.push(fn); }
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      for (const f of keyFns) { if (f(e.key, e) === true) { e.preventDefault(); break; } }
    });
  }
  function onInput(fn) { listeners.push(fn); }
  function onResize(fn) { resizeFns.push(fn); }
  function emit(type, x, y, n) { for (const f of listeners) f(type, x, y, n); }

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;
  let moved = 0;
  let pinchDist = 0;

  function pos(e) {
    const r = mainCanvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  mainCanvas.addEventListener('pointerdown', (e) => {
    mainCanvas.setPointerCapture?.(e.pointerId);
    const [x, y] = pos(e);
    if (e.pointerType === 'touch' && e.isPrimary === false) return;
    dragging = true; lastX = x; lastY = y; startX = x; startY = y; moved = 0;
  });
  mainCanvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const [x, y] = pos(e);
    const dx = x - lastX;
    const dy = y - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    emit('drag', x, y, { dx, dy });
    lastX = x; lastY = y;
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    const [x, y] = pos(e);
    if (moved < 12) emit('tap', startX, startY, 1);
    else emit('dragend', x, y, 1);
  };
  mainCanvas.addEventListener('pointerup', end);
  mainCanvas.addEventListener('pointercancel', () => { dragging = false; });

  mainCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    emit('wheel', 0, 0, e.deltaY > 0 ? 1.05 : 0.952);
  }, { passive: false });

  // 双指缩放
  const touches = new Map();
  mainCanvas.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) touches.set(t.identifier, t);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    }
  }, { passive: true });
  mainCanvas.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) touches.set(t.identifier, t);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinchDist > 0 && d > 0) emit('wheel', 0, 0, pinchDist / d);
      pinchDist = d;
      dragging = false;
    }
  }, { passive: true });
  mainCanvas.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) touches.delete(t.identifier);
    if (touches.size < 2) pinchDist = 0;
  }, { passive: true });

  function handleResize() {
    const r = mainCanvas.getBoundingClientRect();
    const w = Math.round(r.width) || window.innerWidth;
    const h = Math.round(r.height) || window.innerHeight;
    if (!w || !h) return;
    readSafe();
    for (const f of resizeFns) f(w, h);
  }
  setTimeout(handleResize, 60);
  setTimeout(handleResize, 400);
  setTimeout(handleResize, 1200);
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => setTimeout(handleResize, 220));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', handleResize);

  /* ---------------- 音频 ----------------
     音乐与音效分两条增益链，各自有开关和音量。
     BGM 用 AudioBufferSourceNode.loop —— 采样级无缝，且一旦播放就一直跑着，
     换页面时只调增益，不重新起播，所以不会「重头再来一遍」。 */
  const AU = {
    ctx: null,
    musicBuf: null,
    musicSrc: null,
    musicGain: null,
    sfxGain: null,
    pool: {},
    musicOn: true,
    musicVol: 0.5,
    sfxOn: true,
    sfxVol: 0.85,
    muted: false,
    webOk: typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext),
  };

  function auCtx() {
    if (!AU.webOk) return null;
    if (!AU.ctx) {
      try {
        const C = window.AudioContext || window.webkitAudioContext;
        AU.ctx = new C();
        AU.musicGain = AU.ctx.createGain();
        AU.sfxGain = AU.ctx.createGain();
        AU.musicGain.connect(AU.ctx.destination);
        AU.sfxGain.connect(AU.ctx.destination);
        auApply();
      } catch (e) { AU.webOk = false; return null; }
    }
    if (AU.ctx.state === 'suspended') { try { AU.ctx.resume(); } catch (e) {} }
    return AU.ctx;
  }

  function auApply() {
    if (!AU.ctx) return;
    const m = AU.muted || !AU.musicOn ? 0 : AU.musicVol * 0.55;
    const x = AU.muted || !AU.sfxOn ? 0 : AU.sfxVol;
    try {
      AU.musicGain.gain.setTargetAtTime(m, AU.ctx.currentTime, 0.05);
      AU.sfxGain.gain.setTargetAtTime(x, AU.ctx.currentTime, 0.02);
    } catch (e) {}
  }

  function auLoad(name, done) {
    const ctx = auCtx();
    if (!ctx) return;
    if (AU.pool[name]) { done(AU.pool[name]); return; }
    fetch(`./audio/${name}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
      .then((buf) => { AU.pool[name] = buf; done(buf); })
      .catch(() => {});
  }

  /* 音乐：只起一次，之后常驻。
     浏览器要等首次手势才允许出声，所以也等首次手势才去下 night.mp3（453 KB）——
     启动时 setMusic(true) 只把「想要音乐」记下来，不等同于立刻加载。 */
  let gestured = false;
  let musicWanted = false;
  function musicStart() {
    musicWanted = true;
    if (!gestured) return;
    const ctx = auCtx();
    if (!ctx) return;
    if (AU.musicSrc) return;
    auLoad('night', (buf) => {
      if (AU.musicSrc) return;
      AU.musicBuf = buf;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(AU.musicGain);
      try { src.start(0); } catch (e) { return; }
      AU.musicSrc = src;
      auApply();
    });
  }

  /* 音效：HTMLAudio 兜底（无 WebAudio 时） */
  const bagPool = {};
  function sfxFallback(name) {
    try {
      const bag = (bagPool[name] = bagPool[name] || []);
      let a = bag.find((x) => x.paused || x.ended);
      if (!a) {
        if (bag.length >= 4) { a = bag[0]; bag.push(bag.shift()); }
        else { a = new Audio(`./audio/${name}.mp3`); bag.push(a); }
      }
      a.volume = Math.max(0, Math.min(1, AU.sfxVol * 0.9));
      try { a.currentTime = 0; } catch (e) {}
      a.play().catch(() => {});
    } catch (e) {}
  }

  function sfx(name) {
    if (AU.muted || !AU.sfxOn) return null;
    if (!AU.webOk) { sfxFallback(name); return null; }
    const ctx = auCtx();
    if (!ctx) return null;
    auLoad(name, (buf) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(AU.sfxGain);
      try { src.start(0); } catch (e) {}
    });
    return null;
  }

  /* 第一次用户手势：解锁音频上下文；之前记下过「想要音乐」的话这时才真去下 BGM */
  let unlocked = false;
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    gestured = true;
    auCtx();
    if (musicWanted) musicStart();
  }
  for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
    window.addEventListener(ev, unlockAudio, { once: false, passive: true });
  }

  return {
    type: 'browser',
    glCanvas,
    mainCanvas,
    ctx,
    dpr,
    width: window.innerWidth,
    height: window.innerHeight,
    onInput,
    onResize,
    onKey,
    get reducedMotion() { return motion.reduced; },
    setSize(w, h) {
      this.width = w; this.height = h;
      const bw = Math.round(w * dpr);
      const bh = Math.round(h * dpr);
      if (mainCanvas.width !== bw || mainCanvas.height !== bh) {
        mainCanvas.width = bw;
        mainCanvas.height = bh;
      }
      if (glCanvas.width !== bw || glCanvas.height !== bh) {
        glCanvas.width = bw;
        glCanvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    composite() {},
    raf: (cb) => requestAnimationFrame(cb),
    now: () => performance.now(),
    audio: {
      play: sfx,
      ambient: musicStart,
      /* 兼容旧调用：一句总开关 */
      setEnabled(v) {
        AU.muted = !v;
        if (v) musicStart();
        auApply();
      },
      get enabled() { return !AU.muted; },
      get muted() { return AU.muted; },
      /* 分路设置 */
      setMusic(on) { AU.musicOn = !!on; if (on) musicStart(); else musicWanted = false; auApply(); return AU.musicOn; },
      setMusicVol(v) { AU.musicVol = Math.max(0, Math.min(1, v)); auApply(); return AU.musicVol; },
      setSfx(on) { AU.sfxOn = !!on; auApply(); return AU.sfxOn; },
      setSfxVol(v) { AU.sfxVol = Math.max(0, Math.min(1, v)); auApply(); return AU.sfxVol; },
      get music() { return { on: AU.musicOn, vol: AU.musicVol }; },
      get sound() { return { on: AU.sfxOn, vol: AU.sfxVol }; },
      /* 对局里的静音键：一键闭嘴，不动上面的偏好 */
      muteAll(v) { AU.muted = !!v; auApply(); return AU.muted; },
      unlock: unlockAudio,
    },
    storage: {
      get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    },
    language() {
      return navigator.language || (navigator.languages && navigator.languages[0]) || 'en';
    },
    safe,
    vibrate(ms) { try { navigator.vibrate?.(ms); } catch (e) {} },
    share() {},
  };
}
