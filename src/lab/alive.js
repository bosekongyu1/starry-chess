/* ============================================================
   模式 B · 活棋子（ALIVE）
   你不移动棋子。棋子有自己的节拍、自己的欲望，它们自己走。
   你能做的只有三件事：放一盏灯、插一面旗、点一堆火。
   ============================================================ */

const N = 8;                 // 8×8
const BEAT = 0.80;           // 一个节拍
const STEP_T = 0.26;         // 走一格的动画时长

const COST = { p: 1.15, n: 0.95, k: 1.45, shadow: 2.60 };
const GLYPH = { p: '♙', n: '♘', k: '♔', shadow: '♛' };
const NAME = { p: '兵', n: '马', k: '王', shadow: '夜' };

const xOf = (i) => i - (N - 1) / 2;
const zOf = (j) => j - (N - 1) / 2;

const START = {
  p: [1, 7], n: [6, 7], k: [2, 7], shadow: [5, 2],
};

const TOKENS = [
  { kind: 'lamp', glyph: '✦', name: '灯', desc: '兵与王朝它走' },
  { kind: 'flag', glyph: '⚑', name: '旗', desc: '马朝它走' },
  { kind: 'fire', glyph: '✷', name: '火', desc: '夜绕着它走' },
];
const COLOR = { lamp: 0xffd98a, flag: 0x9fc4ff, fire: 0xff8a5c };

export function createAlive(host, ctx) {
  const scene = ctx.scene;

  host.innerHTML = `
    <div class="bar">
      <div class="stats" data-stats></div>
    </div>
    <div class="say" data-say></div>
    <div class="tokens" data-tokens></div>
    <div class="card hide" data-card></div>
  `;
  const statsEl = host.querySelector('[data-stats]');
  const sayEl = host.querySelector('[data-say]');
  const tokensEl = host.querySelector('[data-tokens]');
  const cardEl = host.querySelector('[data-card]');

  let pieces = [];
  let shadow = null;
  let tokens = [];
  let clock = 0;
  let pick = null;            // 当前选中的号令
  let state = 'idle';         // idle | play | over
  let beatAcc = 0;
  let bob = 0;
  let lastMove = 0;
  let hinted = false;

  /* ---------------- 建立 ---------------- */
  function build() {
    for (const p of pieces) scene.pieces.remove(p.disc);
    if (shadow) scene.pieces.remove(shadow.disc);
    pieces = [];
    clock = 0; state = 'play'; pick = null; beatAcc = 0; lastMove = 0; hinted = false;

    for (const type of ['p', 'n', 'k']) {
      const [i, j] = START[type];
      const disc = scene.makeDisc({ type, side: 'w', r: type === 'k' ? 0.42 : 0.35 });
      pieces.push({
        type, i, j, px: xOf(i), pz: zOf(j), tx: i, tz: j,
        nextAt: COST[type], disc, alive: true, moving: 0,
      });
    }
    shadow = {
      type: 'shadow', i: START.shadow[0], j: START.shadow[1],
      px: xOf(START.shadow[0]), pz: zOf(START.shadow[1]),
      tx: START.shadow[0], tz: START.shadow[1],
      nextAt: COST.shadow * 0.9, disc: scene.makeDisc({ type: 'q', side: 'b', r: 0.46 }), moving: 0,
    };

    tokens = [
      { kind: 'lamp', i: 2, j: 5, cd: 0 },
      { kind: 'flag', i: 4, j: 5, cd: 0 },
      { kind: 'fire', i: 4, j: 3, cd: 0 },
    ];
    for (const t of tokens) {
      const meta = TOKENS.find((m) => m.kind === t.kind);
      t.disc = scene.makeToken({ glyph: meta.glyph, color: COLOR[t.kind], r: t.kind === 'fire' ? 0.30 : 0.34 });
    }

    cardEl.classList.add('hide');
    paintTokens();
    layout();
  }

  /* ---------------- 网格工具 ---------------- */
  const inside = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  function occupied(i, j, skip) {
    for (const p of pieces) {
      if (p === skip || !p.alive) continue;
      if (p.i === i && p.j === j) return true;
    }
    if (shadow && shadow !== skip && shadow.i === i && shadow.j === j) return true;
    return false;
  }
  function fireCells() {
    const f = tokens.find((t) => t.kind === 'fire');
    const set = new Set();
    if (!f) return set;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const i = f.i + dx, j = f.j + dz;
        if (inside(i, j)) set.add(i + ',' + j);
      }
    }
    return set;
  }
  const nearestToken = (kind) => tokens.find((t) => t.kind === kind) || null;

  /* ---------------- 行走 ---------------- */
  function bfsFirst(fi, fj, ti, tj, block) {
    if (fi === ti && fj === tj) return null;
    const key = (i, j) => i + ',' + j;
    const start = key(fi, fj);
    const prev = new Map([[start, null]]);
    const q = [[fi, fj]];
    let found = false;
    while (q.length && !found) {
      const [i, j] = q.shift();
      for (const [dx, dz] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
        const ni = i + dx, nj = j + dz;
        if (!inside(ni, nj)) continue;
        const k2 = key(ni, nj);
        if (prev.has(k2)) continue;
        if (block && block.has(k2) && !(ni === ti && nj === tj)) continue;
        prev.set(k2, key(i, j));
        if (ni === ti && nj === tj) { found = true; break; }
        q.push([ni, nj]);
      }
    }
    if (!found) return null;
    let cur = key(ti, tj);
    let p = prev.get(cur);
    while (p && p !== start) { cur = p; p = prev.get(cur); }
    return cur.split(',').map(Number);
  }

  function blockedFor(self, withShadow = true) {
    const set = new Set();
    for (const o of pieces) {
      if (o === self || !o.alive) continue;
      set.add(o.i + ',' + o.j);
    }
    if (withShadow && shadow) set.add(shadow.i + ',' + shadow.j);
    return set;
  }

  function moveTo(p, i, j) {
    lastMove = clock;
    p.i = i; p.j = j;
    p.tx = i; p.tz = j;
    p.moving = 0.0001;
    if (p.j === 0 && p.alive && !p.saved) {
      if (p.type === 'k') finish('win');
      else { p.saved = true; if (ctx.sfx) ctx.sfx.place(); }
    }
  }

  // 棋子只朝号令走；走到号令所在格就停下——想让它们继续走，得把号令往前挪
  function pieceStep(p) {
    if (!p.alive || p.saved) return;
    const kind = p.type === 'n' ? 'flag' : 'lamp';
    const t = nearestToken(kind);
    if (!t) return;
    if (Math.abs(p.i - t.i) + Math.abs(p.j - t.j) <= 1) return;   // 走到灯旁就停下
    const block = blockedFor(p);
    let step = bfsFirst(p.i, p.j, t.i, t.j, block);
    if (!step) {
      block.delete(shadow.i + ',' + shadow.j);
      step = bfsFirst(p.i, p.j, t.i, t.j, block);
    }
    if (!step) return;
    if (step[0] === t.i && step[1] === t.j) return;               // 不踩在号令上
    moveTo(p, step[0], step[1]);
  }

  function shadowStep() {
    const block = fireCells();
    for (const o of pieces) {
      if (o.alive && !o.saved) block.add(o.i + ',' + o.j);
    }
    const king = pieces.find((p) => p.type === 'k' && p.alive && !p.saved);
    const order = king ? [king, ...pieces.filter((p) => p.alive && !p.saved && p !== king)] : pieces.filter((p) => p.alive && !p.saved);
    for (const target of order) {
      const step = bfsFirst(shadow.i, shadow.j, target.i, target.j, block);
      if (step) {
        shadow.i = step[0]; shadow.j = step[1];
        shadow.tx = step[0]; shadow.tz = step[1]; shadow.moving = 0.0001;
        if (shadow.i === target.i && shadow.j === target.j) catchPiece(target);
        return;
      }
    }
  }

  function catchPiece(p) {
    p.alive = false;
    scene.burst(xOf(p.i), zOf(p.j), 1.5);
    if (ctx.sfx) ctx.sfx.fall();
    if (p.type === 'k') finish('lose');
    paintStats();
  }

  /* ---------------- 时间 ---------------- */
  function update(dt) {
    if (state !== 'play') { bob += dt; return; }
    bob += dt;
    const dbeat = dt / BEAT;
    clock += dbeat;
    for (const t of tokens) if (t.cd > 0) t.cd -= dt;

    const all = [...pieces, shadow];
    for (const u of all) {
      if (!u) continue;
      if (u.type === 'shadow' || u.alive) {
        while (u.nextAt <= clock) {
          u.nextAt += COST[u.type];
          if (u.type === 'shadow') shadowStep();
          else pieceStep(u);
          if (state !== 'play') break;
        }
      }
    }
    // 动画插值
    for (const u of [...pieces, shadow]) {
      if (!u) continue;
      const k = Math.min(1, dt / STEP_T);
      u.px += (xOf(u.tx) - u.px) * k * 1.8;
      u.pz += (zOf(u.tz) - u.pz) * k * 1.8;
      if (Math.abs(u.px - xOf(u.tx)) < 0.004) u.px = xOf(u.tx);
      if (Math.abs(u.pz - zOf(u.tz)) < 0.004) u.pz = zOf(u.tz);
    }
    layout();
    paintStats();
    if (!pick && !hinted && clock - lastMove > 3.4 && state === 'play') {
      hinted = true;
      sayEl.innerHTML = `<b>它们停下来了</b><span>棋子只朝灯走 —— 把灯再往前挪一格</span>`;
    }
  }

  /* ---------------- 绘制 ---------------- */
  function layout() {
    for (const p of pieces) {
      if (!p.alive) { p.disc.visible = false; continue; }
      p.disc.visible = true;
      const h = Math.sin((bob + p.i) * 3.2) * 0.015 + (p.saved ? 0.06 : 0);
      p.disc.position.set(p.px, h, p.pz);
    }
    if (shadow) {
      shadow.disc.position.set(shadow.px, 0.02, shadow.pz);
      const s = 1 + Math.sin(bob * 2.2) * 0.02;
      shadow.disc.scale.setScalar(s);
    }
    for (const t of tokens) {
      if (!t.disc) continue;
      t.disc.position.set(xOf(t.i), 0, zOf(t.j));
      const pulse = 0.96 + Math.sin(bob * 2.4 + t.i * 1.7) * 0.05;
      t.disc.scale.setScalar(pick === t.kind ? pulse * 1.22 : pulse);
    }
    const marks = [];
    const fire = tokens.find((k) => k.kind === 'fire');
    if (fire) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const i = fire.i + dx, j = fire.j + dz;
          if (!inside(i, j)) continue;
          marks.push({ kind: 'circle', x: xOf(i), z: zOf(j), r: 0.30, color: 0xff8a5c, alpha: 0.10 });
        }
      }
    }
    if (pick) {
      const t = tokens.find((k) => k.kind === pick);
      if (t) marks.push({ kind: 'circle', x: xOf(t.i), z: zOf(t.j), r: 0.62, color: COLOR[pick], alpha: 0.45 });
    }
    marks.push({ kind: 'rect', x: 0, z: zOf(0), w: 8.3, h: 0.86, color: 0xffe6b0, alpha: 0.09 });
    marks.push({ kind: 'line', x: 0, z: zOf(0) - 0.44, w: 8.3, h: 0.11, color: 0xffe6b0, alpha: 0.75 });
    scene.setMarks(marks);
  }

  function paintStats() {
    const k = pieces.find((p) => p.type === 'k');
    const savedN = pieces.filter((p) => p.saved).length;
    if (!k || !k.alive) { statsEl.innerHTML = ''; return; }
    const gap = Math.max(Math.abs(k.i - shadow.i), Math.abs(k.j - shadow.j));
    statsEl.innerHTML = `
      <span><b>王</b> 距晨线 ${k.j}</span>
      <span><b class="dark">夜</b> 距王 ${gap}</span>
      <span>同行 ${savedN}/3</span>`;
  }

  function paintTokens() {
    tokensEl.innerHTML = TOKENS.map((t) => {
      const on = pick === t.kind;
      return `<button class="tk ${on ? 'on' : ''}" data-k="${t.kind}" style="--c:${colorCss(t.kind)}">
        <i>${t.glyph}</i><b>${t.name}</b><small>${t.desc}</small>
      </button>`;
    }).join('');
    tokensEl.querySelectorAll('[data-k]').forEach((b) => {
      b.onclick = () => {
        pick = pick === b.dataset.k ? null : b.dataset.k;
        paintTokens();
        layout();
      };
    });
    sayEl.innerHTML = pick
      ? `<b>${TOKENS.find((t) => t.kind === pick).name}</b><span>点棋盘上任意一格放下</span>`
      : `<b>你不移动棋子</b><span>把灯放在棋子前面，它们自己会走过去</span>`;
  }

  function colorCss(k) {
    return k === 'lamp' ? '#ffd98a' : k === 'flag' ? '#9fc4ff' : '#ff8a5c';
  }

  /* ---------------- 输入 ---------------- */
  function pointer(type, sx, sy) {
    if (state !== 'play') return;
    if (type !== 'down') return;
    const hit = scene.rayToBoard(sx, sy);
    if (!hit) return;
    const i = Math.round(hit.x + (N - 1) / 2);
    const j = Math.round(hit.z + (N - 1) / 2);
    if (!inside(i, j)) return;
    if (!pick) {
      // 直接点棋盘：如果这一格有号令，选中它
      const t = tokens.find((k) => k.i === i && k.j === j);
      if (t) { pick = t.kind; paintTokens(); layout(); }
      return;
    }
    const t = tokens.find((k) => k.kind === pick);
    if (!t) return;
    if (t.cd > 0) return;
    if (occupied(i, j)) { sayEl.innerHTML = `<b>这里有人</b><span>换个空格</span>`; return; }
    t.i = i; t.j = j; t.cd = 0.45;
    hinted = false;
    if (ctx.sfx) ctx.sfx.place();
    scene.burst(xOf(i), zOf(j), 0.6);
    pick = null;
    paintTokens();
    layout();
  }

  /* ---------------- 结束 ---------------- */
  let winner = null;
  function finish(kind) {
    if (state === 'over') return;
    state = 'over';
    winner = kind;
    cardEl.className = 'card';
    cardEl.innerHTML = kind === 'win'
      ? `<div class="eyebrow">天亮了</div>
         <h2>王走到了晨线</h2>
         <p>你没有移动过任何一枚棋子，只是把灯放对了地方。${pieces.filter((p) => p.saved).length}/3 枚一起到了晨线。</p>
         <button data-again>再守一夜</button>`
      : `<div class="eyebrow">夜追上了</div>
         <h2>王被留在了黑暗里</h2>
         <p>再试一次：让灯往前走，用火把夜的路堵死。</p>
         <button data-again>再守一夜</button>`;
    cardEl.querySelector('[data-again]').onclick = () => build();
  }

  function enter() {
    host.classList.remove('hide');
    host.classList.add('alive');
    scene.setGridVisible(true);
    build();
  }
  function exit() {
    host.classList.add('hide');
    scene.setMarks([]);
  }

  return {
    enter, exit, update, pointer,
    get state() { return state; },
    debug: () => ({
      clock: +clock.toFixed(2),
      shadow: shadow ? [shadow.i, shadow.j] : null,
      win: winner,
      pieces: pieces.map((p) => [p.type, p.i, p.j, p.alive, !!p.saved]),
      tokens: tokens.map((t) => [t.kind, t.i, t.j]),
      state,
    }),
    move: (kind, i, j) => {
      const t = tokens.find((k) => k.kind === kind);
      if (!t) return false;
      t.i = i; t.j = j; t.cd = 0;
      return true;
    },
  };
}
