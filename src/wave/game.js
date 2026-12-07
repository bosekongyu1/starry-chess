/* ============================================================
   弦板驻波 · 规则与模拟（不含任何 DOM）
   ------------------------------------------------------------
   一句话：没有走子、没有吃子。你只能拉弓。板子在响，谁踩着波腹谁就
   往天上吐星辉；棋子会被声辐射力慢慢推到波节线上哑火，所以你得追着喂。
   ============================================================ */
import {
  FREQ, DRIVE, OUT, OVERLOAD, MUTE_TIME, TOPPLE_TIME, DRIFT,
  DRIFT_MIN_AMP, TARGET, MATCH_TIME, MIRROR_ON, RECOIL, RISE, FALL,
  BOW_SPEED_FULL, BOW_HOLD_SPEED, TUNE_SPAN, BOW_RISE, BOW_FALL,
  LAYOUT, ENV_REF, FIELD_RES, FIELD_HZ, ATTEN,
} from './config.js';
import {
  makeSource, placeSource, envAt, gradEnv, stationFromSpeed, fsin, fcos,
  HALF, TAU,
} from './field.js';
import { createAI } from './ai.js';

const MARGIN = HALF - 0.32;      // 棋子不能漂出棋盘

export function createGame(opts = {}) {
  const audio = opts.audio || null;
  const ai = createAI();
  const mirror = { on: MIRROR_ON !== false };

  /* ---------------- 棋子 ---------------- */
  const pieces = [];
  let uid = 0;
  for (const side of ['w', 'b']) {
    for (const [type, x, z] of LAYOUT) {
      const sx = side === 'w' ? x : -x;
      const sz = side === 'w' ? z : -z;
      pieces.push({
        id: side + (uid++), type, side,
        x: sx, z: sz, f: FREQ[type],
        amp: 0, muted: false, muteT: 0, tilt: 0, tiltDir: Math.random() * TAU,
        out: 0, peak: 0,
      });
    }
  }

  /* ---------------- 两个波源 ---------------- */
  const srcW = makeSource(3, 0, FREQ.q, 0, 0);
  const srcB = makeSource(2, 0, FREQ.q, 0, 0);
  srcW.side = 'w';
  srcB.side = 'b';

  const bow = {
    active: false, edge: 3, u: 0, f: FREQ.q, tune: 1,
    v: 0, lastU: 0, held: 0, phase: 0,
  };

  let score = { w: 0, b: 0 };
  let elapsed = 0;
  let over = null;            // {winner:'w'|'b'|'draw', by:'score'|'time'}
  let fieldAcc = 0;
  let fieldT = 0;
  const reArr = new Float32Array(FIELD_RES * FIELD_RES);
  const imArr = new Float32Array(FIELD_RES * FIELD_RES);

  /* ---------------- 拉弓输入 ---------------- */
  function press(edge, u) {
    bow.active = true;
    bow.edge = edge;
    bow.u = u;
    bow.lastU = u;
    bow.v = 0;
    bow.held = 0;
    if (audio) audio.resume();
    return bow;
  }

  function drag(u, dt) {
    if (!bow.active) return;
    const du = u - bow.lastU;
    // 手指从一条边跳到另一条边这种大跳，是换位置不是拉弓，不参与速度
    if (Math.abs(du) > 1.6) { bow.lastU = u; bow.u = u; return; }
    const v = dt > 1e-4 ? Math.abs(du) / dt : 0;
    // 平滑，免得一帧的抖动就换音
    bow.v += (v - bow.v) * 0.42;
    bow.lastU = u;
    bow.u = u;
  }

  function release() {
    bow.active = false;
  }

  function togglePhase() {
    bow.phase = bow.phase ? 0 : Math.PI;
    return bow.phase;
  }

  /* ---------------- 每帧 ---------------- */
  function update(dt) {
    if (over) { render(0); return; }
    dt = Math.min(dt, 0.05);
    elapsed += dt;

    /* --- 拉弓：速度定音 --- */
    bow.v *= Math.exp(-dt / 0.16);
    if (bow.active && bow.v > BOW_HOLD_SPEED) {
      const st = stationFromSpeed(bow.v, BOW_HOLD_SPEED, BOW_SPEED_FULL, TUNE_SPAN);
      if (st && Math.abs(st.f - bow.f) > 0.02) bow.f = st.f;
      if (st) bow.tune = st.gain;
    }
    bow.held = bow.active ? bow.held + dt : 0;

    srcW.edge = bow.edge;
    srcW.u = bow.u;
    srcW.f = bow.f;
    srcW.phase = bow.phase;
    // 打不准 → 波本身就弱（而不是偷偷改分值），画面上也看得出来
    const wTarget = bow.active ? (0.52 + 0.48 * bow.tune) : 0;
    srcW.amp += (wTarget - srcW.amp) * (1 - Math.exp(-dt / (wTarget > srcW.amp ? BOW_RISE : BOW_FALL)));
    placeSource(srcW);

    /* --- AI --- */
    const want = ai.update(dt, { pieces, sources: [srcW, srcB] });
    srcB.edge = want.edge;
    srcB.u = want.u;
    srcB.f = want.f;
    srcB.phase = want.phase;
    srcB.amp += (1 - srcB.amp) * (1 - Math.exp(-dt / BOW_RISE));
    placeSource(srcB);

    /* --- 棋子 --- */
    const both = [srcW, srcB];
    for (const p of pieces) {
      // 镜像共振关掉时：我的波只喂我的子
      const srcs = mirror.on ? both : [p.side === 'w' ? srcW : srcB];
      const e = envAt(srcs, p.x, p.z, p.f);
      let target = e * DRIVE[p.type];

      if (p.muted) {
        p.muteT -= dt;
        p.amp *= Math.exp(-dt / 0.12);
        target = 0;
        if (p.muteT <= 0) { p.muted = false; p.tilt = 0; }
      }

      if (p.tilt > 0 || p.muted) {
        // 倾倒 / 扶正
        const aim = p.muted ? 1.34 : 0;
        p.tilt += (aim - p.tilt) * (1 - Math.exp(-dt / (TOPPLE_TIME * 0.5)));
      }

      if (!p.muted) {
        const k = 1 - Math.exp(-dt / (target > p.amp ? RISE : FALL));
        p.amp += (target - p.amp) * k;
        if (p.amp > p.peak) p.peak = p.amp;

        // 顶爆：振幅被（自己或对方的波）推过 1.0
        if (p.amp >= OVERLOAD) topple(p);
      }

      // 星辉
      if (!p.muted && p.amp > 0.04) {
        const g = OUT[p.type] * p.amp * dt;
        score[p.side] += g;
        p.out += g;
      }

      // 漂移：共鸣中滑向波节（振幅下降的方向）
      if (!p.muted && p.amp > DRIFT_MIN_AMP) {
        const g = gradEnv(srcs, p.x, p.z, p.f);
        const m = Math.hypot(g.gx, g.gz);
        if (m > 1e-3) {
          const sp = DRIFT * p.amp;
          p.x -= (g.gx / m) * sp * dt;
          p.z -= (g.gz / m) * sp * dt;
        }
      }
    }

    separate();
    for (const p of pieces) {
      p.x = Math.max(-MARGIN, Math.min(MARGIN, p.x));
      p.z = Math.max(-MARGIN, Math.min(MARGIN, p.z));
    }

    /* --- 胜负 --- */
    if (score.w >= TARGET) over = { winner: 'w', by: 'score' };
    else if (score.b >= TARGET) over = { winner: 'b', by: 'score' };
    else if (elapsed >= MATCH_TIME) {
      over = {
        winner: score.w > score.b ? 'w' : score.b > score.w ? 'b' : 'draw',
        by: 'time',
      };
    }

    render(dt);
  }

  /* 棋子不能叠在一起 */
  function separate() {
    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        const a = pieces[i];
        const b = pieces[j];
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let d = Math.hypot(dx, dz);
        if (d > 0.56) continue;
        if (d < 1e-4) { dx = 0.01; dz = 0; d = 0.01; }
        const push = (0.56 - d) * 0.5;
        a.x -= (dx / d) * push; a.z -= (dz / d) * push;
        b.x += (dx / d) * push; b.z += (dz / d) * push;
      }
    }
  }

  /* 过载倾倒。attacker = 另一侧，吃反震 */
  function topple(p, depth) {
    if (p.muted) return;
    p.muted = true;
    p.muteT = MUTE_TIME;
    p.amp = 0;
    p.tiltDir = Math.random() * TAU;
    p.tilt = 0.02;
    if (audio) audio.topple(p.side);

    if (mirror.on && !depth) {
      const other = p.side === 'w' ? 'b' : 'w';
      const mate = pieces.find((q) => q.side === other && q.type === p.type && !q.muted);
      if (mate) {
        mate.amp = Math.min(1.5, mate.amp + RECOIL);
        if (mate.amp >= OVERLOAD) topple(mate, 1);
      }
    }
  }

  /* ---------------- 波场贴图 ---------------- */
  function render(dt) {
    if (!opts.board) return;
    fieldT += dt;
    fieldAcc += dt;
    if (fieldAcc >= 1 / FIELD_HZ) {
      fieldAcc = 0;
      bakeField();
    }
    opts.board.frame(dt, state());
  }

  function bakeField() {
    const n = FIELD_RES;
    const active = [srcW, srcB].filter((s) => s.amp > 0.02);
    if (!active.length) {
      reArr.fill(0); imArr.fill(0);
      opts.board.uploadEnv(reArr, imArr);
      return;
    }
    const step = (2 * HALF) / n;
    for (let j = 0; j < n; j++) {
      const z = -HALF + (j + 0.5) * step;
      for (let i = 0; i < n; i++) {
        const x = -HALF + (i + 0.5) * step;
        let re = 0;
        let im = 0;
        for (let s = 0; s < active.length; s++) {
          const src = active[s];
          const k = src.k;
          const imgs = src.imgs;
          const a0 = src.amp;
          for (let g = 0; g < imgs.length; g++) {
            const gg = imgs[g];
            const dx = x - gg.x;
            const dz = z - gg.z;
            const r = Math.sqrt(dx * dx + dz * dz) + 1e-4;
            const a = gg.a * a0 / (1 + ATTEN * r);
            const th = gg.ph - k * r;
            re += a * fcos(th);
            im += a * fsin(th);
          }
        }
        const idx = j * n + i;
        reArr[idx] = re;
        imArr[idx] = im;
      }
    }
    opts.board.uploadEnv(reArr, imArr);
  }

  /* ---------------- 传给渲染层的快照 ---------------- */
  const pieceState = new Map();
  function state() {
    pieceState.clear();
    for (const p of pieces) {
      pieceState.set(p.id, {
        amp: p.amp, freq: p.f, tilt: p.tilt, tiltDir: p.tiltDir, muted: p.muted,
      });
    }
    return {
      pieces: pieceState,
      bow: {
        w: { edge: srcW.edge, u: srcW.u, phase: srcW.phase, amp: srcW.amp },
        b: { edge: srcB.edge, u: srcB.u, phase: srcB.phase, amp: srcB.amp },
      },
      fieldGain: Math.min(1, (srcW.amp + srcB.amp) * 1.35),
    };
  }

  /* ---------------- 对外 ---------------- */
  return {
    pieces, srcW, srcB, bow, mirror,
    get score() { return score; },
    get elapsed() { return elapsed; },
    get timeLeft() { return Math.max(0, MATCH_TIME - elapsed); },
    get over() { return over; },
    press, drag, release, togglePhase,
    update,
    state,
    setMirror(on) { mirror.on = !!on; },
    restart() {
      score = { w: 0, b: 0 };
      elapsed = 0;
      over = null;
      pieces.forEach((p, i) => {
        const l = LAYOUT[i % 8];
        p.x = p.side === 'w' ? l[1] : -l[1];
        p.z = p.side === 'w' ? l[2] : -l[2];
        p.amp = 0; p.muted = false; p.muteT = 0; p.tilt = 0; p.peak = 0; p.out = 0;
      });
      bow.f = FREQ.q; bow.phase = 0; bow.active = false;
      srcW.amp = 0; srcB.amp = 0;
      fieldAcc = 0;
    },
    debug() {
      const round = (v) => Math.round(v * 1000) / 1000;
      return {
        t: round(elapsed),
        score: { w: round(score.w), b: round(score.b) },
        over,
        bow: {
          active: bow.active, edge: bow.edge, u: round(bow.u), f: bow.f,
          phase: bow.phase, v: round(bow.v), tune: round(bow.tune),
          amp: round(srcW.amp),
        },
        ai: { edge: srcB.edge, u: round(srcB.u), f: srcB.f, phase: srcB.phase },
        pieces: pieces.map((p) => ({
          id: p.id, type: p.type, side: p.side,
          x: round(p.x), z: round(p.z), amp: round(p.amp),
          muted: p.muted, muteT: round(p.muteT), out: round(p.out),
        })),
        mirror: mirror.on,
        envRef: ENV_REF,
      };
    },
  };
}
