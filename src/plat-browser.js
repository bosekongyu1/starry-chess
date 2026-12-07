/* ============================================================
   平台适配：浏览器
   ============================================================ */
export function createPlatform() {
  const glCanvas = document.createElement('canvas');       // 3D 画布（铺在底层）
  const mainCanvas = document.getElementById('stage');     // 2D 界面画布（叠在上层）
  glCanvas.id = 'gl';
  document.body.insertBefore(glCanvas, mainCanvas);
  const ctx = mainCanvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const listeners = [];
  const resizeFns = [];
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
    emit('wheel', 0, 0, e.deltaY > 0 ? 1.06 : 0.94);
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
    for (const f of resizeFns) f(w, h);
  }
  setTimeout(handleResize, 60);
  setTimeout(handleResize, 400);
  setTimeout(handleResize, 1200);
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => setTimeout(handleResize, 220));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', handleResize);

  /* 音频 */
  const pool = {};
  let muted = false;
  /* 每种音效保留 4 个实例轮转，避免连续落子时无限 new Audio */
  function sfx(name) {
    if (muted) return null;
    try {
      const bag = (pool[name] = pool[name] || []);
      let a = bag.find((x) => x.paused || x.ended);
      if (!a) {
        if (bag.length >= 4) { a = bag[0]; bag.push(bag.shift()); }
        else { a = new Audio(`./audio/${name}.mp3`); bag.push(a); }
      }
      a.volume = name === 'night' ? 0.35 : 0.7;
      try { a.currentTime = 0; } catch (e) {}
      a.play().catch(() => {});
      return a;
    } catch (e) { return null; }
  }
  let ambient = null;

  function startAmbient() {
    if (muted) return;
    try {
      if (!ambient) ambient = new Audio('./audio/night.mp3');
      ambient.loop = true;
      ambient.volume = 0.3;
      ambient.play().catch(() => {});
    } catch (e) {}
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
      setEnabled(v) {
        muted = !v;
        if (muted && ambient) { try { ambient.pause(); } catch (e) {} ambient = null; }
        if (!muted) startAmbient();
      },
      get enabled() { return !muted; },
      ambient: startAmbient,
    },
    storage: {
      get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    },
    language() {
      return navigator.language || (navigator.languages && navigator.languages[0]) || 'en';
    },
    safe: { top: 8, bottom: 8 },
    vibrate(ms) { try { navigator.vibrate?.(ms); } catch (e) {} },
    share() {},
  };
}
