/* ============================================================
   平台适配：微信小游戏
   屏上画布只做 2D 合成，3D 渲染在离屏 WebGL 画布上完成后 drawImage 贴上来
   ============================================================ */
import './wx-adapter.js';

export function createPlatform() {
  const info = wx.getSystemInfoSync();
  const dpr = Math.min(info.pixelRatio || 1, 2);
  const w = info.windowWidth;
  const h = info.windowHeight;

  const mainCanvas = wx.createCanvas();   // 第一次创建 = 屏上画布
  mainCanvas.width = Math.round(w * dpr);
  mainCanvas.height = Math.round(h * dpr);
  const glCanvas = wx.createCanvas();     // 离屏
  glCanvas.width = Math.round(w * dpr);
  glCanvas.height = Math.round(h * dpr);

  const ctx = mainCanvas.getContext('2d');

  const listeners = [];
  function emit(type, x, y, n) { for (const f of listeners) f(type, x, y, n); }

  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let moved = 0;
  let pinchDist = 0;
  let touching = false;

  wx.onTouchStart((e) => {
    const t = e.touches[0];
    if (!t) return;
    touching = true;
    startX = lastX = t.clientX;
    startY = lastY = t.clientY;
    moved = 0;
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      pinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    }
  });

  wx.onTouchMove((e) => {
    const ts = e.touches;
    if (ts.length === 2) {
      const [a, b] = ts;
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinchDist > 0 && d > 0) emit('wheel', 0, 0, pinchDist / d);
      pinchDist = d;
      touching = false;
      return;
    }
    const t = ts[0];
    if (!t || !touching) return;
    const dx = t.clientX - lastX;
    const dy = t.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 12) emit('drag', t.clientX, t.clientY, { dx, dy });
    lastX = t.clientX;
    lastY = t.clientY;
  });

  wx.onTouchEnd(() => {
    if (touching && moved < 12) emit('tap', startX, startY, 1);
    else if (touching) emit('dragend', lastX, lastY, 1);
    touching = false;
    pinchDist = 0;
  });

  wx.setPreferredFramesPerSecond && wx.setPreferredFramesPerSecond(60);

  /* 音频 */
  function sfx(name) {
    try {
      const a = wx.createInnerAudioContext();
      a.src = `audio/${name}.mp3`;
      a.volume = name === 'night' ? 0.3 : 0.7;
      a.onEnded(() => { a.destroy(); });
      a.onError(() => { a.destroy(); });
      a.play();
      return a;
    } catch (e) { return null; }
  }
  let ambient = null;

  return {
    type: 'wx',
    glCanvas,
    mainCanvas,
    ctx,
    dpr,
    width: w,
    height: h,
    onInput(fn) { listeners.push(fn); },
    onResize() {},
    setSize() {},
    composite(gl) {
      try { ctx.drawImage(gl, 0, 0, w, h); } catch (e) { /* 忽略单帧合成失败 */ }
    },
    raf: (cb) => requestAnimationFrame(cb),
    now: () => Date.now(),
    audio: {
      play: sfx,
      setEnabled() {},
      ambient() {
        try {
          ambient = wx.createInnerAudioContext();
          ambient.src = 'audio/night.mp3';
          ambient.loop = true;
          ambient.volume = 0.25;
          ambient.play();
        } catch (e) {}
      },
    },
    storage: {
      get(k, d) { try { const v = wx.getStorageSync(k); return v === '' || v == null ? d : v; } catch (e) { return d; } },
      set(k, v) { try { wx.setStorageSync(k, v); } catch (e) {} },
    },
    language() {
      const l = (info.language || 'zh_CN').toLowerCase();
      return l.indexOf('zh') === 0 ? 'zh' : 'en';
    },
    safe: {
      top: (info.safeArea ? info.safeArea.top : 20),
      bottom: h - (info.safeArea ? info.safeArea.bottom : h - 10),
    },
    vibrate(ms) {
      try { ms > 20 ? wx.vibrateLong() : wx.vibrateShort({ type: 'light' }); } catch (e) {}
    },
    share(text) {
      try {
        wx.showShareMenu && wx.showShareMenu({ withShareTicket: true });
      } catch (e) {}
    },
  };
}
