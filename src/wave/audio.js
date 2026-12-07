/* ============================================================
   弦板驻波 · 声音
   ------------------------------------------------------------
   全部实时合成，不读任何音频文件：
   · 每枚共鸣的棋子 = 一个音符（六个棋种对应一条音阶）
   · 拉弓 = 一层滤波噪声（真的像弓毛擦弦/擦板）
   · 顶爆 = 低沉的撞击 + 余响
   ============================================================ */

/* 六档固有频率 → 音阶（A 小调五声，越矮的棋子越高）
   k 最低、p 最高，和物理高度一致 */
const PITCH = { k: 110.0, q: 130.81, r: 146.83, b: 164.81, n: 196.0, p: 220.0 };

export function createAudio() {
  let ctx = null;
  let master = null;
  let comp = null;
  let noiseBuf = null;
  let muted = false;
  const voices = new Map();

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.006;
    comp.release.value = 0.22;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(comp);
    comp.connect(ctx.destination);

    // 弓噪声素材：2 秒白噪
    const n = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;       // 轻微低通，别太刺
      d[i] = last * 3.2;
    }
    return ctx;
  }

  /* ---- 拉弓摩擦声 ---- */
  let bowSrc = null;
  let bowGain = null;
  let bowFilt = null;

  function bowStart() {
    if (!ensure()) return;
    if (bowSrc) return;
    bowSrc = ctx.createBufferSource();
    bowSrc.buffer = noiseBuf;
    bowSrc.loop = true;
    bowFilt = ctx.createBiquadFilter();
    bowFilt.type = 'bandpass';
    bowFilt.Q.value = 3.2;
    bowFilt.frequency.value = 900;
    bowGain = ctx.createGain();
    bowGain.gain.value = 0;
    bowSrc.connect(bowFilt);
    bowFilt.connect(bowGain);
    bowGain.connect(master);
    bowSrc.start();
  }

  function bowLevel(amp, freq, speed) {
    if (!bowSrc) bowStart();
    if (!bowGain) return;
    const t = ctx.currentTime;
    bowGain.gain.setTargetAtTime(Math.min(0.5, amp * 0.16), t, 0.05);
    const f = 380 + (freq || 1.2) * 190;
    bowFilt.frequency.setTargetAtTime(f, t, 0.08);
    bowFilt.Q.setTargetAtTime(2.2 + Math.min(3, (speed || 0) * 0.12), t, 0.1);
  }

  function bowStop() {
    if (!bowGain) return;
    bowGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  }

  /* ---- 棋子音符 ---- */
  function makeVoice(id, type, side, f0) {
    const g = ctx.createGain();
    g.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = side === 'w' ? -0.28 : 0.28; g.connect(pan); pan.connect(master); }
    else g.connect(master);

    const base = PITCH[type] || 220;
    const o1 = ctx.createOscillator();
    o1.type = side === 'w' ? 'sine' : 'triangle';
    o1.frequency.value = base;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = base * 2.004;         // 微微跑调 → 缓慢的拍频，像两块板在互撞
    const g2 = ctx.createGain();
    g2.gain.value = 0.24;
    const o3 = ctx.createOscillator();
    o3.type = 'sine';
    o3.frequency.value = base * 3.0;
    const g3 = ctx.createGain();
    g3.gain.value = 0.06;

    o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
    o1.start(); o2.start(); o3.start();
    return { g, o1, o2, o3, base };
  }

  function setVoice(id, state, dt) {
    if (!ensure()) return;
    let v = voices.get(id);
    if (!state || state.amp < 0.02 || muted) {
      if (v) {
        v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.09);
        v.dead = (v.dead || 0) + (dt || 0.016);
        if (v.dead > 0.5) {
          try { v.o1.stop(); v.o2.stop(); v.o3.stop(); } catch (e) { /* ignore */ }
          voices.delete(id);
        }
      }
      return;
    }
    if (!v) { v = makeVoice(id, state.type, state.side); voices.set(id, v); }
    const a = Math.pow(Math.min(1, state.amp), 1.4);
    const t = ctx.currentTime;
    const target = 0.055 * a * (CRIT(state.amp) ? 1.25 : 1);
    v.g.gain.setTargetAtTime(target, t, 0.06);
    // 振幅越高，泛音越亮（振板被推得越狠）
    v.o2.frequency.setTargetAtTime(v.base * (2.004 + a * 0.01), t, 0.1);
    v.o3.frequency.setTargetAtTime(v.base * (3.0 + a * 0.02), t, 0.1);
  }

  function CRIT(a) { return a > 0.85; }

  function topple(side) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.28);
    g.gain.setValueAtTime(0.34, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.45);

    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const ng = ctx.createGain();
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 1400;
    ng.gain.setValueAtTime(0.18, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    n.connect(nf); nf.connect(ng); ng.connect(master);
    n.start(t); n.stop(t + 0.26);
  }

  function chime(up) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const seq = up ? [0, 4, 7, 12] : [0, -3, -5];
    seq.forEach((s, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 330 * Math.pow(2, s / 12);
      const t0 = t + i * 0.11;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + 0.95);
    });
  }

  return {
    resume() { ensure(); },
    setMuted(m) {
      muted = !!m;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05);
      if (muted) bowStop();
    },
    get muted() { return muted; },
    setVoice, bowLevel, bowStop, topple, chime,
    get ready() { return !!ctx; },
  };
}
