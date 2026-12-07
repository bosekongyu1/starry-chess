/* ============================================================
   实验台入口：两个原型共用一套星空托盘与音效
   ============================================================ */
import { createScene } from './scene.js';
import { createPush } from './push.js';
import { createAlive } from './alive.js';

const canvas = document.getElementById('gl');
const scene = createScene(canvas);

/* ---------------- 音效（合成，无外链） ---------------- */
const sfx = (() => {
  let ac = null;
  let noiseBuf = null;
  function on() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      const len = Math.floor(ac.sampleRate * 0.4);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function env(g, t, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  return {
    unlock: () => on(),
    hit(v = 0.6, mass = 1) {
      const a = on(); if (!a) return;
      const t = a.currentTime;
      const base = 240 - Math.min(120, mass * 34);
      const o = a.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 0.45, t + 0.13);
      const g = a.createGain();
      env(g, t, 0.05 + 0.20 * v, 0.19);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + 0.22);
      if (noiseBuf) {
        const s = a.createBufferSource();
        s.buffer = noiseBuf;
        const f = a.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1500 + mass * 120;
        f.Q.value = 0.9;
        const ng = a.createGain();
        env(ng, t, 0.05 + 0.13 * v, 0.09);
        s.connect(f).connect(ng).connect(a.destination);
        s.start(t); s.stop(t + 0.12);
      }
    },
    shoot(p = 0.6) {
      const a = on(); if (!a || !noiseBuf) return;
      const t = a.currentTime;
      const s = a.createBufferSource();
      s.buffer = noiseBuf;
      const f = a.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(420 + 900 * p, t);
      f.Q.value = 2.4;
      const g = a.createGain();
      env(g, t, 0.03 + 0.10 * p, 0.16);
      s.connect(f).connect(g).connect(a.destination);
      s.start(t); s.stop(t + 0.2);
    },
    fall() {
      const a = on(); if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(320, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.5);
      const g = a.createGain();
      env(g, t, 0.10, 0.55);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + 0.6);
    },
    place() {
      const a = on(); if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(660, t);
      o.frequency.exponentialRampToValueAtTime(990, t + 0.09);
      const g = a.createGain();
      env(g, t, 0.07, 0.16);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + 0.18);
    },
  };
})();

/* ---------------- 两个模式 ---------------- */
const hostA = document.getElementById('modeA');
const hostB = document.getElementById('modeB');
const ctx = { scene, sfx };
const modes = {
  push: createPush(hostA, ctx),
  alive: createAlive(hostB, ctx),
};
let current = null;
let modeName = '';

function clearBoard() {
  while (scene.pieces.children.length) scene.pieces.remove(scene.pieces.children[0]);
  scene.setGridVisible(false);
}

function setMode(name) {
  if (!modes[name] || name === modeName) return;
  if (current) current.exit();
  clearBoard();
  current = modes[name];
  modeName = name;
  document.querySelectorAll('#tabs [data-mode]').forEach((b) => {
    b.classList.toggle('on', b.dataset.mode === name);
  });
  history.replaceState(null, '', '#' + name);
  current.enter();
  const foot = document.querySelector('[data-labfoot]');
  if (foot) {
    foot.textContent = name === 'push'
      ? '按住棋子向后拉，松手。把对方的王撞出托盘。'
      : '你不移动棋子。只用灯、旗、火，把王领到晨线。';
  }
}

document.querySelectorAll('#tabs [data-mode]').forEach((b) => {
  b.addEventListener('click', () => { sfx.unlock(); setMode(b.dataset.mode); });
});

/* ---------------- 输入 ---------------- */
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  canvas.setPointerCapture?.(e.pointerId);
  current?.pointer('down', e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', (e) => {
  current?.pointer('move', e.clientX, e.clientY);
});
const up = (e) => current?.pointer('up', e.clientX, e.clientY);
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);

/* ---------------- 尺寸 ---------------- */
function fit() {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  scene.resize(w, h);
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 120));
setTimeout(fit, 0);
fit();

/* ---------------- 主循环 ---------------- */
let last = performance.now();
function loop(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;
  current?.update(dt);
  scene.render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const want = (location.hash || '').replace('#', '');
setMode(want === 'alive' ? 'alive' : 'push');

// 调试钩子
window.__lab = { scene, modes, setMode, fit, get mode() { return modeName; } };
