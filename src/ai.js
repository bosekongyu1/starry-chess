/* ============================================================
   AI：按「行动序」搜索，而不是按回合搜索
   - 节点推进完全复用真实调度：谁的行动值最早，谁就动
   - 评估里带悬子（对方能在我动之前吃掉）、先手（谁马上能动）
     和关卡目标（摘星 / 护灯 / 守夜）
   - 时间预算式迭代加深：低端机也不会卡
   ============================================================ */
import {
  VALUE, legalMoves, pseudoMoves, applyAction, cloneState, inCheck,
  isAttacked, tempoCost, initialOffset, fileOf, rankOf,
} from './rules.js';

export { tempoCost, initialOffset };

const MATE = 1e6;
const EPS = 1e-6;

/* ---------- 棋盘小工具 ---------- */
const CENTER = new Float32Array(64);
for (let sq = 0; sq < 64; sq++) {
  const df = 3.5 - fileOf(sq);
  const dr = 3.5 - rankOf(sq);
  CENTER[sq] = 14 - (df * df + dr * dr) * 1.6;
}
const cheb = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));

function attackersOf(st, sq, color) {
  const out = [];
  for (const q of st.pieces) {
    if (!q.alive || q.color !== color || q.sq === sq) continue;
    const ms = pseudoMoves(st, q);
    for (let i = 0; i < ms.length; i++) if (ms[i].to === sq) { out.push(q); break; }
  }
  return out;
}

/* 当前该谁动：把时间推进到最早的行动值，跳过错方无法行动的批次 */
function usableFor(st, color, ready) {
  const checked = inCheck(st, color);
  const pool = checked ? st.pieces.filter((p) => p.alive && p.color === color) : ready;
  const out = [];
  for (const p of pool) {
    if (!p.alive) continue;
    const ms = legalMoves(st, p);
    if (ms.length) out.push({ piece: p, moves: ms });
  }
  return out;
}

function actorOf(st) {
  const alive = st.pieces.filter((p) => p.alive);
  for (let guard = 0; guard < 40; guard++) {
    let t = Infinity;
    for (const p of alive) if (p.alive && p.nextAt < t) t = p.nextAt;
    if (t === Infinity) return null;
    if (t > st.now) st.now = t;
    for (const c of ['w', 'b']) {
      const ready = alive.filter((p) => p.alive && p.color === c && p.nextAt <= st.now + EPS);
      if (!ready.length) continue;
      const usable = usableFor(st, c, ready);
      if (usable.length) return { color: c, usable };
      for (const p of ready) p.nextAt = st.now + 2.5; // 全都动不了，等一拍
    }
  }
  return null;
}

/* ---------- 评估 ---------- */
function sideLoss(st, color, now) {
  let loss = 0;
  const opp = color === 'w' ? 'b' : 'w';
  for (const p of st.pieces) {
    if (!p.alive || p.color !== color || p.type === 'k') continue;
    if (!isAttacked(st, p.sq, opp)) continue;
    const atk = attackersOf(st, p.sq, opp);
    if (!atk.length) continue;
    let soonest = Infinity;
    let cheapest = Infinity;
    for (const q of atk) {
      if (q.nextAt < soonest) soonest = q.nextAt;
      cheapest = Math.min(cheapest, VALUE[q.type]);
    }
    // 我先动 → 还有机会跑；对方先动 → 基本要丢
    if (p.nextAt <= soonest + EPS) {
      loss += 12;
      continue;
    }
    const guard = attackersOf(st, p.sq, color).length > 0;
    const v = VALUE[p.type];
    // 有保护且换得起：亏的是差价；没保护：丢满子
    loss += guard && cheapest < v ? (v - cheapest) * 0.35 : v * 0.72;
  }
  return loss;
}

function objectiveScore(st, root) {
  const obj = st.obj;
  if (!obj) return 0;
  let w = 0; // 先按「对白方（玩家）有多好」计分，再按 root 取号

  if (obj.type === 'gather') {
    for (const star of obj.stars || []) {
      if (star.by === 'w') { w += 300; continue; }
      if (star.by === 'b') { w -= 300; continue; }
      let dw = 9;
      let db = 9;
      for (const p of st.pieces) {
        if (!p.alive) continue;
        if (p.color === 'w') dw = Math.min(dw, cheb(p.sq, star.sq));
        else db = Math.min(db, cheb(p.sq, star.sq));
      }
      w += (db - dw) * 30 + (3 - Math.min(3, dw)) * 85;
    }
  } else if (obj.type === 'escort') {
    const lamp = st.pieces.find((p) => p.id === obj.lantern);
    if (!lamp || !lamp.alive) {
      w -= 1200;
    } else {
      const prog = rankOf(lamp.sq);
      w += prog * 190 + (7 - prog) * -20;
      for (const p of st.pieces) {
        if (!p.alive || p.color !== 'b') continue;
        const d = cheb(p.sq, lamp.sq);
        if (d <= 1) w -= 150;
        else if (d <= 3) w -= 42;
      }
      // 提灯被吃就整夜报废：谁先动手决定了它能不能跑掉
      const atk = attackersOf(st, lamp.sq, 'b');
      if (atk.length) {
        const soonest = Math.min(...atk.map((q) => q.nextAt));
        const guarded = attackersOf(st, lamp.sq, 'w').length > 0;
        if (soonest <= lamp.nextAt + 0.01) w -= guarded ? 260 : 700;
        else w -= 60;
      }
    }
  } else if (obj.type === 'hunt') {
    const prey = st.pieces.find((p) => p.id === obj.preyId);
    if (!prey || !prey.alive) w += 900;
    else {
      let dw = 9;
      let db = 9;
      for (const p of st.pieces) {
        if (!p.alive) continue;
        const d = cheb(p.sq, prey.sq);
        if (p.color === 'w') dw = Math.min(dw, d);
        else db = Math.min(db, d);
      }
      w += (db - dw) * 22;
      // 猎物被逼到角落更好抓
      const edge = Math.min(fileOf(prey.sq), 7 - fileOf(prey.sq), rankOf(prey.sq), 7 - rankOf(prey.sq));
      w += (3 - edge) * 18;
    }
  } else if (obj.type === 'hold') {
    w += Math.min(1, st.now / (obj.target || 20)) * 320;
  }
  return root === 'w' ? w : -w;
}

/* 落点危险：落地后、自己再次行动之前，会被敌方先手吃掉的格子。
   纯展示用，只算一次，别放进搜索里。 */
export function dangerMoves(st, piece, moves) {
  const opp = piece.color === 'w' ? 'b' : 'w';
  const out = new Set();
  const targets = [];
  for (const q of st.pieces) {
    if (!q.alive || q.color !== opp) continue;
    if (q.type === 'k' && !moves.length) continue;
    const tos = new Set();
    for (const m of legalMoves(st, q)) tos.add(m.to);
    targets.push({ nextAt: q.nextAt, tos });
  }
  for (const mv of moves) {
    const cap = mv.capture >= 0 ? st.board[mv.capture] : null;
    const cost = tempoCost(piece, cap, false);
    const safeUntil = st.now + cost * 1.9;
    for (const e of targets) {
      if (e.nextAt <= safeUntil && e.tos.has(mv.to)) { out.add(mv.to); break; }
    }
  }
  return out;
}

export function evalState(st, root) {
  const now = st.now;
  let score = objectiveScore(st, root);
  for (const p of st.pieces) {
    if (!p.alive) continue;
    const sign = p.color === root ? 1 : -1;
    let v = VALUE[p.type];
    if (p.type !== 'k') v += CENTER[p.sq] * 0.5;
    if (p.type === 'p') {
      const adv = p.color === 'w' ? rankOf(p.sq) - 1 : 6 - rankOf(p.sq);
      v += adv * adv * 1.4;
    }
    if (p.type === 'k') {
      // 残局里王要靠近战场，但别太靠前
      v += (14 - CENTER[p.sq]) * 0.6;
    }
    // 先手：马上能动的棋子更值钱
    v += Math.exp(-Math.max(0, p.nextAt - now) / 7) * 15;
    score += sign * v;
  }
  score -= sideLoss(st, root, now) * 0.9;
  score += sideLoss(st, root === 'w' ? 'b' : 'w', now) * 0.9;
  if (inCheck(st, root)) score -= 90;
  if (inCheck(st, root === 'w' ? 'b' : 'w')) score += 70;
  return score;
}

/* ---------- 搜索 ---------- */
function orderMoves(st, usable) {
  const list = [];
  for (const { piece, moves } of usable) {
    for (const m of moves) {
      let s = 0;
      if (m.capture >= 0) {
        const t = st.board[m.capture];
        s += 400 + (t ? VALUE[t.type] : 0) - VALUE[piece.type] * 0.1;
      }
      if (m.promo) s += 700;
      if (m.castle) s += 90;
      list.push({ piece, m, s });
    }
  }
  list.sort((a, b) => b.s - a.s);
  return list;
}

function search(st, depth, alpha, beta, root, dl) {
  const res = st.result;
  if (res) {
    if (!res.winner) return 0;
    return res.winner === root ? MATE - (20 - depth) : -(MATE - (20 - depth));
  }
  if (dl.nodes++ > dl.limit || (dl.nodes & 127) === 0 && Date.now() > dl.deadline) {
    return evalState(st, root);
  }
  const actor = actorOf(st);
  if (!actor) return evalState(st, root);

  const maximizing = actor.color === root;
  if (depth <= 0) {
    // 静态搜索：只看吃子，避免「刚好在吃子前停手」
    const caps = orderMoves(st, actor.usable).filter((x) => x.m.capture >= 0);
    if (!caps.length || dl.q <= 0) return evalState(st, root);
    dl.q -= 1;
    let best = maximizing ? -Infinity : Infinity;
    for (const c of caps.slice(0, 6)) {
      const nx = cloneState(st);
      const p = nx.board[c.m.from];
      const mv = legalMoves(nx, p).find((x) => x.to === c.m.to && x.from === c.m.from);
      if (!mv) continue;
      applyAction(nx, mv, 'q');
      const v = search(nx, 0, alpha, beta, root, dl);
      if (maximizing) { if (v > best) best = v; if (best > alpha) alpha = best; }
      else { if (v < best) best = v; if (best < beta) beta = best; }
      if (beta <= alpha) break;
    }
    dl.q += 1;
    return best === -Infinity || best === Infinity ? evalState(st, root) : best;
  }

  const list = orderMoves(st, actor.usable);
  if (!list.length) return evalState(st, root);
  let best = maximizing ? -Infinity : Infinity;
  for (const c of list) {
    const nx = cloneState(st);
    const p = nx.board[c.m.from];
    const mv = legalMoves(nx, p).find((x) => x.to === c.m.to && x.from === c.m.from);
    if (!mv) continue;
    applyAction(nx, mv, 'q');
    const v = search(nx, depth - 1, alpha, beta, root, dl);
    if (maximizing) {
      if (v > best) best = v;
      if (best > alpha) alpha = best;
    } else {
      if (v < best) best = v;
      if (best < beta) beta = best;
    }
    if (beta <= alpha) break;
  }
  return best;
}

/* ---------- 对外 ---------- */
/* 每步思考预算硬顶 200 ms：以前最高档给到 420 ms，手机上就是「对面卡了半天」。
   超过这个数的部分不再靠加时，而是靠搜索深度 / 节点上限决定强弱。 */
export const AI_MAX_MS = 200;
const PROFILES = {
  1: { depth: 2, ms: 90, noise: 0.38, limit: 12000 },
  2: { depth: 3, ms: 150, noise: 0.12, limit: 22000 },
  3: { depth: 4, ms: 200, noise: 0.03, limit: 46000 },
  4: { depth: 5, ms: 200, noise: 0, limit: 80000 },
};

export function chooseAction(state, color, readyPieces, profile) {
  const cfg = typeof profile === 'object' && profile ? profile : PROFILES[profile || 2] || PROFILES[2];
  const usable = usableFor(state, color, readyPieces.filter((p) => p.alive && p.color === color));
  if (!usable.length) return null;

  const cands = [];
  for (const { piece, moves } of usable) for (const m of moves) cands.push({ piece, m });
  if (cands.length === 1) return cands[0];

  const dl = { deadline: Date.now() + Math.min(AI_MAX_MS, cfg.ms || 150), limit: cfg.limit || 20000, nodes: 0, q: 2 };
  const scored = [];
  for (const c of cands) {
    const nx = cloneState(state);
    const p = nx.board[c.m.from];
    const mv = legalMoves(nx, p).find((x) => x.to === c.m.to && x.from === c.m.from);
    if (!mv) continue;
    applyAction(nx, mv, 'q');
    const v = search(nx, (cfg.depth || 3) - 1, -Infinity, Infinity, color, dl);
    scored.push({ ...c, v });
  }
  if (!scored.length) return null;
  scored.sort((a, b) => b.v - a.v);

  // 难度噪声：低难度时不时挑一个「还行」的走法
  const noise = cfg.noise || 0;
  if (noise > 0 && scored.length > 1 && Math.random() < noise) {
    const pool = scored.slice(0, Math.min(3, scored.length));
    return pool[(Math.random() * pool.length) | 0];
  }
  return scored[0];
}

/* 兼容旧接口 */
export function chooseMove(state, color, readyPieces, level) {
  return chooseAction(state, color, readyPieces, level);
}

/* ============================================================
   难度三档：平静 / 深夜 / 月蚀
   ------------------------------------------------------------
   以前难度只是把档位在 1..4 之间挪一格，而 `run.difficulty || 1` 又把 0 当成 1，
   于是「平静」和「深夜」在每一夜都是同一份配置 —— 玩家点了没反应是必然的。
   这里改成实打实的配置差：平静会漏招、月蚀不失误且想得更久。
   ============================================================ */
export const DIFF_NAMES = ['calm', 'deep', 'eclipse'];

export function profileFor(level, difficulty) {
  const lv = Math.max(1, Math.min(4, Math.round(level || 2)));
  const base = PROFILES[lv] || PROFILES[2];
  const d = difficulty == null ? 1 : Math.max(0, Math.min(2, Math.round(difficulty)));
  if (d === 0) {
    // 平静：想得浅、出手快、经常在几个「还行」的走法里随手挑一个
    return {
      depth: Math.max(2, base.depth - 1),
      ms: Math.min(AI_MAX_MS, Math.max(40, Math.round(base.ms * 0.55))),
      noise: Math.min(0.55, base.noise + 0.3),
      limit: base.limit,
      tier: 0,
    };
  }
  if (d === 2) {
    // 月蚀：多想一层、给足时间、绝不随机放水
    return {
      depth: Math.min(5, base.depth + 1),
      ms: Math.min(AI_MAX_MS, Math.round(base.ms * 1.8)),
      noise: 0,
      limit: Math.round(base.limit * 1.8),
      tier: 2,
    };
  }
  return { ...base, tier: 1 };
}

export function profileSummary(level, difficulty) {
  const p = profileFor(level, difficulty);
  return { depth: p.depth, ms: p.ms, noise: p.noise, tier: p.tier };
}

