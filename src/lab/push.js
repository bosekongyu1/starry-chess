/* ============================================================
   模式 A · 推盘（PUSH）
   没有格子，没有落子。你按住一枚棋子向后拉，松手弹出去，
   它撞开别人，滑到停。谁的棋子滑出托盘谁就没了。
   行动序还在：棋子有重量，重的出手少但撞得狠。
   ============================================================ */

const HALF = 4.0;
const VMAX = 12.6;          // 满力初速
const PULLMAX = 2.4;       // 最大拉距（棋盘单位）
const FRICTION = 2.15;     // 指数阻尼
const REST = 0.93;         // 恢复系数
const STOP_V = 0.30;       // 低于这个速度直接停
const REACH = VMAX / FRICTION;   // 满力滑行距离
const STEP = 1 / 120;

const TYPES = {
  p: { r: 0.265, m: 0.55, cost: 0.60, name: '兵', glyph: '♙' },
  n: { r: 0.310, m: 0.92, cost: 1.00, name: '马', glyph: '♘' },
  r: { r: 0.365, m: 1.75, cost: 1.50, name: '车', glyph: '♖' },
  k: { r: 0.400, m: 2.30, cost: 1.75, name: '王', glyph: '♔' },
};

const LAYOUT = [
  { type: 'k', x: 0.0, z: 2.55 },
  { type: 'r', x: -1.75, z: 2.95 },
  { type: 'n', x: 1.75, z: 2.95 },
  { type: 'p', x: -0.72, z: 3.35 },
  { type: 'p', x: 0.72, z: 3.35 },
];

export function createPush(host, ctx) {
  const scene = ctx.scene;

  host.innerHTML = `
    <div class="bar">
      <div class="rail" data-rail></div>
    </div>
    <div class="say" data-say></div>
    <div class="pwr" data-pwr></div>
    <div class="card hide" data-card></div>
  `;
  const railEl = host.querySelector('[data-rail]');
  const sayEl = host.querySelector('[data-say]');
  const pwrEl = host.querySelector('[data-pwr]');
  const cardEl = host.querySelector('[data-card]');

  let bodies = [];
  let now = 0;
  let state = 'idle';       // idle | aim | fly | over
  let actor = null;
  let drag = null;          // {body, sx, sz, px, pz}
  let settle = 0;
  let acc = 0;
  let shots = 0;
  let result = null;
  let aiWait = 0;

  /* ---------------- 建立棋子 ---------------- */
  function build() {
    for (const b of bodies) scene.pieces.remove(b.disc);
    bodies = [];
    for (const side of ['w', 'b']) {
      for (const l of LAYOUT) {
        const t = TYPES[l.type];
        const dir = side === 'w' ? 1 : -1;
        const disc = scene.makeDisc({ type: l.type, side, r: t.r });
        bodies.push({
          id: side + l.type + Math.random().toString(36).slice(2, 6),
          side, type: l.type, ...t,
          x: l.x * dir * 1.0, z: l.z * dir,
          vx: 0, vz: 0, alive: true, falling: 0, y: 0,
          nextAt: t.cost + (side === 'w' ? 0 : 0.22),
          disc, lift: 0,
        });
      }
    }
    for (const side of ['w', 'b']) {
      const list = bodies.filter((b) => b.side === side).sort((a, b) => a.cost - b.cost);
      list.forEach((b, i) => { b.nextAt = (side === 'w' ? 0.58 : 0.74) + i * 0.30; });
    }
    now = 0; shots = 0; state = 'aim'; result = null; settle = 0; aiWait = 0;
    cardEl.classList.add('hide');
    advance(true);
    layout();
  }

  function alive(side) { return bodies.filter((b) => b.alive && b.side === side); }

  function advance(first) {
    let best = null;
    for (const b of bodies) {
      if (!b.alive) continue;
      if (!best || b.nextAt < best.nextAt - 1e-6) best = b;
    }
    if (!best) return;
    now = Math.max(now, best.nextAt);
    actor = best;
    state = 'aim';
    aiWait = best.side === 'b' ? (first ? 0.75 : 0.62) : 0;
    paint();
  }

  /* ---------------- 物理 ---------------- */
  function impulse(a, b, nx, nz, speed) {
    const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rel >= 0) return;
    const invA = 1 / a.m, invB = 1 / b.m, invS = invA + invB;
    const j = -(1 + REST) * rel / invS;
    a.vx -= j * nx * invA; a.vz -= j * nz * invA;
    b.vx += j * nx * invB; b.vz += j * nz * invB;
    const px = (a.x + nx * a.r), pz = (a.z + nz * a.r);
    if (speed > 0.9) {
      scene.burst(px, pz, Math.min(1.6, speed / 4));
      if (ctx.sfx) ctx.sfx.hit(Math.min(1, speed / 7), a.m + b.m);
    }
  }

  function physics(dt) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard++ < 12) {
      acc -= STEP;
      for (const b of bodies) {
        if (!b.alive) continue;
        b.x += b.vx * STEP;
        b.z += b.vz * STEP;
        const f = Math.exp(-FRICTION * STEP);
        b.vx *= f; b.vz *= f;
        const sp = Math.hypot(b.vx, b.vz);
        if (sp < STOP_V) { b.vx = 0; b.vz = 0; }
      }
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (!a.alive) continue;
        for (let k = i + 1; k < bodies.length; k++) {
          const b = bodies[k];
          if (!b.alive) continue;
          let dx = b.x - a.x, dz = b.z - a.z;
          let d = Math.hypot(dx, dz);
          const min = a.r + b.r;
          if (d >= min) continue;
          if (d < 1e-4) { dx = 1; dz = 0; d = 1e-4; }
          const nx = dx / d, nz = dz / d;
          const overlap = min - d;
          const invA = 1 / a.m, invB = 1 / b.m, invS = invA + invB;
          a.x -= nx * overlap * (invA / invS);
          a.z -= nz * overlap * (invA / invS);
          b.x += nx * overlap * (invB / invS);
          b.z += nz * overlap * (invB / invS);
          const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
          impulse(a, b, nx, nz, Math.abs(rel));
        }
      }
      for (const b of bodies) {
        if (!b.alive || b.falling) continue;
        if (Math.abs(b.x) > HALF + b.r * 0.15 || Math.abs(b.z) > HALF + b.r * 0.15) {
          b.falling = 0.0001;
          b.vx *= 0.7; b.vz *= 0.7;
          if (ctx.sfx) ctx.sfx.fall();
        }
      }
    }
  }

  /* ---------------- 出手 ---------------- */
  function shoot(body, dx, dz, power) {
    body.vx = dx * VMAX * power;
    body.vz = dz * VMAX * power;
    body.lift = 0.02;
    body.nextAt = now + body.cost;
    shots++;
    state = 'fly';
    settle = 0;
    scene.hideAim();
    scene.setSelect(0, 0, 0, false);
    if (ctx.sfx) ctx.sfx.shoot(power);
    sayEl.innerHTML = '';
    pwrEl.textContent = '';
  }

  function aiShoot() {
    const me = actor;
    if (!me || !me.alive) return;
    const foes = alive('w');
    if (!foes.length) return;
    let best = null;
    for (const t of foes) {
      const dEdge = 4 - Math.max(Math.abs(t.x), Math.abs(t.z));
      const d = Math.hypot(t.x - me.x, t.z - me.z);
      let score = 12 - dEdge * 2.4 - d * 0.5 + (2 - t.m) * 1.5;
      if (!best || score > best.score) best = { t, d, score };
    }
    if (!best) return;
    const t = best.t;
    // 把 t 往最近的那条边推
    let ox = t.x, oz = t.z;
    if (Math.abs(ox) > Math.abs(oz)) { oz = 0; ox = Math.sign(ox); } else { ox = 0; oz = Math.sign(oz); }
    const gx = t.x - ox * (me.r + t.r) * 0.98;
    const gz = t.z - oz * (me.r + t.r) * 0.98;
    let dx = gx - me.x, dz = gz - me.z;
    const dist = Math.hypot(dx, dz) || 1;
    dx /= dist; dz /= dist;
    // 需要推的距离
    const need = dist + (4 - Math.max(Math.abs(t.x), Math.abs(t.z))) * 0.9 + 0.5;
    let power = Math.min(1, Math.max(0.22, need / REACH));
    const err = (Math.random() - 0.5) * 0.2;
    const ca = Math.cos(err), sa = Math.sin(err);
    const ex = dx * ca - dz * sa, ez = dx * sa + dz * ca;
    shoot(me, ex, ez, Math.min(1, power * (0.94 + Math.random() * 0.14)));
  }

  /* ---------------- 每帧 ---------------- */
  function update(dt) {
    if (state === 'aim' && actor && actor.side === 'b' && actor.alive) {
      aiWait -= dt;
      if (aiWait <= 0) aiShoot();
    }
    if (state === 'fly') {
      physics(dt);
      settle += dt;
      let moving = false;
      for (const b of bodies) {
        if (!b.alive) continue;
        if (b.vx || b.vz) moving = true;
      }
      if (!moving || settle > 4.2) {
        if (moving) { for (const b of bodies) { b.vx = 0; b.vz = 0; } }
        physics(0);
        resolve();
      }
    }
    // 坠落动画
    for (const b of bodies) {
      if (!b.falling) continue;
      b.falling = Math.min(1, b.falling + dt * 2.2);
      b.lift -= dt * 5.5;
      b.disc.position.set(b.x, b.lift, b.z);
      const s = 1 - b.falling;
      b.disc.scale.setScalar(Math.max(0.001, s));
      b.disc.rotation.y += dt * 6;
      b.disc.rotation.z += dt * 4;
    }
    layout();
  }

  function resolve() {
    // 掉出托盘的判定（已在物理中标记）
    for (const b of bodies) {
      if (b.alive && b.falling) {
        b.alive = false;
      }
    }
    if (!alive('w').length) { finish('lose'); return; }
    if (!alive('b').length) { finish('win'); return; }
    advance(false);
  }

  function finish(kind) {
    state = 'over';
    result = kind;
    const nn = shots;
    cardEl.className = 'card';
    cardEl.innerHTML = kind === 'win'
      ? `<div class="eyebrow">推空了</div>
         <h2>对方的棋子全都掉下去了</h2>
         <p>你用了 ${nn} 次出手。轻的出手多，重的撞得远——重量就是节奏。</p>
         <button data-again>再来一局</button>`
      : `<div class="eyebrow">盘面空了</div>
         <h2>你的棋子全都被推下去了</h2>
         <p>你用了 ${nn} 次出手。别把自己也推出去。</p>
         <button data-again>再来一局</button>`;
    cardEl.querySelector('[data-again]').onclick = () => build();
    paint();
  }

  /* ---------------- 绘制 ---------------- */
  function layout() {
    let k = 0;
    for (const b of bodies) {
      if (!b.alive) {
        if (!b.falling) b.disc.visible = false;
        continue;
      }
      b.disc.visible = true;
      if (b.falling) continue;
      b.y = 0;
      b.disc.position.set(b.x, 0, b.z);
      if (b.side === 'w') b.disc.rotation.y = 0;
      k++;
    }
    // 选中环
    if (state === 'aim' && actor && actor.alive) {
      scene.setSelect(actor.x, actor.z, actor.r + 0.16, true);
    } else {
      scene.setSelect(0, 0, 0, false);
    }
  }

  function paint() {
    if (state === 'over') {
      railEl.innerHTML = '';
      sayEl.innerHTML = '';
      return;
    }
    // 行动序导轨
    const q = bodies.filter((b) => b.alive).sort((a, b) => a.nextAt - b.nextAt).slice(0, 7);
    railEl.innerHTML = q.map((b, i) => `
      <div class="rk ${b.side} ${i === 0 ? 'now' : ''}">
        <span class="g">${b.glyph}</span>
        <i style="--w:${(1 - Math.min(1, (b.nextAt - now) / 2.4)).toFixed(2)}"></i>
      </div>`).join('');
    if (actor && actor.alive) {
      if (state === 'aim' && actor.side === 'w') {
        sayEl.innerHTML = `<b>白方 · ${actor.name}</b><span>按住它，向后拉，松手</span>`;
      } else if (state === 'aim') {
        sayEl.innerHTML = `<b class="dark">黑方 · ${actor.name}</b><span>对方在瞄准…</span>`;
      } else {
        sayEl.innerHTML = '';
      }
    }
  }

  /* ---------------- 输入 ---------------- */
  function pointer(type, sx, sy) {
    if (state === 'over') return;
    const p = scene.rayToBoard(sx, sy);
    if (!p) return;
    if (type === 'down') {
      if (state !== 'aim' || !actor || actor.side !== 'w') return;
      const d = Math.hypot(p.x - actor.x, p.z - actor.z);
      if (d > actor.r + 0.85) return;
      drag = { sx: p.x, sz: p.z };
    } else if (type === 'move' && drag) {
      let dx = actor.x - p.x, dz = actor.z - p.z;
      let len = Math.hypot(dx, dz);
      if (len < 0.12) { scene.hideAim(); pwrEl.textContent = ''; return; }
      dx /= len; dz /= len;
      const power = Math.min(1, len / PULLMAX);
      scene.setAim(actor.x, actor.z, dx, dz, power);
      pwrEl.textContent = power > 0.9 ? '全力' : power > 0.55 ? '强' : power > 0.25 ? '中' : '轻';
      pwrEl.style.opacity = 1;
    } else if (type === 'up' && drag) {
      let dx = actor.x - p.x, dz = actor.z - p.z;
      const len = Math.hypot(dx, dz);
      drag = null;
      if (len < 0.18) { scene.hideAim(); pwrEl.textContent = ''; return; }
      dx /= len; dz /= len;
      shoot(actor, dx, dz, Math.min(1, Math.max(0.18, len / PULLMAX)));
    }
  }

  function enter() {
    host.classList.remove('hide');
    scene.setGridVisible(false);
    scene.setMarks([]);
    build();
  }
  function exit() {
    host.classList.add('hide');
    scene.hideAim();
    scene.setSelect(0, 0, 0, false);
  }

  return {
    enter, exit, update, pointer,
    get state() { return state; },
    fire: (dx, dz, p) => { if (state === 'aim' && actor && actor.side === 'w') { const l = Math.hypot(dx, dz) || 1; shoot(actor, dx / l, dz / l, p); return true; } return false; },
    debug: () => ({
      now, state, shots,
      actor: actor ? { side: actor.side, type: actor.type, x: actor.x, z: actor.z } : null,
      bodies: bodies.map((b) => ({
        side: b.side, type: b.type, x: +b.x.toFixed(2), z: +b.z.toFixed(2), alive: b.alive, falling: !!b.falling,
      })),
    }),
  };
}
