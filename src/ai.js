/* ============================================================
   AI：只考虑「当前就绪」的黑棋，做浅层搜索 + 简单置换
   depth 1 入门 / depth 2 棋手 / depth 3 高手
   ============================================================ */
import { VALUE, legalMoves, applyMove, evaluate, cloneState, inCheck, kingOf } from './rules.js';

const MATE = 100000;

function moveGen(state, color) {
  const out = [];
  for (const p of state.pieces) {
    if (!p.alive || p.color !== color) continue;
    for (const m of legalMoves(state, p)) out.push({ m, piece: p });
  }
  return out;
}

function orderMoves(list) {
  return list.slice().sort((a, b) => scoreMove(b) - scoreMove(a));
}

function scoreMove(x) {
  let s = 0;
  if (x.m.capture >= 0) {
    const t = x.t ? x.t : null;
    s += 500;
  }
  if (x.m.promo) s += 800;
  if (x.m.castle) s += 120;
  return s;
}

function search(state, color, depth, alpha, beta, rootColor) {
  if (state.result) {
    if (state.result.reason === 'mate') return state.result.winner === rootColor ? MATE - depth : -MATE + depth;
    return 0;
  }
  const moveColor = depth % 2 === 0 ? rootColor : rootColor === 'w' ? 'b' : 'w';
  if (depth === 0) {
    const e = evaluate(state, rootColor);
    return rootColor === color ? e : -e;
  }
  const list = orderMoves(moveGen(state, moveColor));
  if (!list.length) return moveColor === rootColor ? -MATE + depth : MATE - depth;
  const maximizing = moveColor === rootColor;
  let best = maximizing ? -Infinity : Infinity;
  for (const { m } of list) {
    const next = cloneState(state);
    const piece = next.board[m.from];
    const mv = legalMoves(next, piece).find((x) => x.to === m.to && x.from === m.from);
    if (!mv) continue;
    applyMove(next, mv, 'q');
    const val = search(next, color, depth - 1, alpha, beta, rootColor);
    if (maximizing) {
      if (val > best) best = val;
      if (best > alpha) alpha = best;
    } else {
      if (val < best) best = val;
      if (best < beta) beta = best;
    }
    if (beta <= alpha) break;
  }
  return best;
}

/* 返回 {piece, move} —— 只用就绪的棋子 */
export function chooseMove(state, color, readyPieces, level) {
  const depth = level >= 3 ? 3 : level === 2 ? 2 : 1;
  const blunder = level >= 3 ? 0.02 : level === 2 ? 0.1 : 0.3;

  const candidates = [];
  for (const p of readyPieces) {
    if (!p.alive || p.color !== color) continue;
    for (const m of legalMoves(state, p)) candidates.push({ piece: p, m });
  }
  if (!candidates.length) return null;

  // 入门档偶尔随手走
  if (Math.random() < blunder) {
    return candidates[(Math.random() * candidates.length) | 0];
  }

  let bestVal = -Infinity;
  let bestList = [];
  for (const c of candidates) {
    const next = cloneState(state);
    const piece = next.board[c.m.from];
    const mv = legalMoves(next, piece).find((x) => x.to === c.m.to);
    if (!mv) continue;
    const cap = next.board[mv.to];
    applyMove(next, mv, 'q');
    let val = search(next, color, depth - 1, -Infinity, Infinity, color);
    // 吃子微加成，避免同分时只会挪兵
    if (cap) val += VALUE[cap.type] * 0.02;
    if (inCheck(next, 'w')) val += 8;
    if (val > bestVal) {
      bestVal = val;
      bestList = [c];
    } else if (Math.abs(val - bestVal) < 1) {
      bestList.push(c);
    }
  }
  return bestList[(Math.random() * bestList.length) | 0] || candidates[0];
}

/* ---------- 行动序 ---------- */
import { TEMPO } from './rules.js';

export function tempoCost(piece, captured, isCheck) {
  let base = TEMPO[piece.type] || 6;
  if (piece.type === 'p') base -= 1;
  if (captured) base = Math.max(3, base - 2);   // 击破回气更快
  if (isCheck) base = Math.max(3, base - 1);
  return base;
}

/* 开局排位：兵先动，重子在后 */
export function initialOffset(piece) {
  const base = TEMPO[piece.type] * 1.15;
  const rank = piece.color === 'w' ? piece.sq >> 3 : 7 - (piece.sq >> 3);
  return base + rank * 0.4 + (piece.type === 'p' ? 0 : 1.5);
}
