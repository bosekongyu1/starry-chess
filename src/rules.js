/* ============================================================
   星夜弈 · 规则引擎 / Chess rules engine
   完整国际象棋规则：走子 / 王车易位 / 吃过路兵 / 升变 / 将军 / 将死 / 逼和
   坐标：sq = r * 8 + f，f=0 为 a 列，r=0 为第 1 横排（白方底线）
   ============================================================ */

export const FILE_CH = 'abcdefgh';

export const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

/* 棋子基础回气（行动值）：越强的棋子越慢 */
export const TEMPO = { p: 5, n: 7, b: 8, r: 9, q: 13, k: 11 };

/* 回气计算：吃子 / 将军都能更快回到行动序前端；mods 是远征里的星象增益 */
export function tempoCost(piece, captured, isCheck, mods) {
  let base = TEMPO[piece.type] || 6;
  if (piece.type === 'p') base -= 1;
  if (captured) base = Math.max(3, base - 2);
  if (isCheck) base = Math.max(3, base - 1);
  if (mods) {
    if (piece.color === 'b' && mods.enemyTempo) base += mods.enemyTempo;
    if (piece.color === 'w' && mods.swiftKnight && piece.type === 'n') base -= 2;
  }
  return Math.max(2.5, base);
}

/* 开局排位：兵先动，重子在后 */
export function initialOffset(piece) {
  const base = TEMPO[piece.type] * 1.15;
  const rank = piece.color === 'w' ? piece.sq >> 3 : 7 - (piece.sq >> 3);
  return base + rank * 0.4 + (piece.type === 'p' ? 0 : 1.5);
}

export const NAMES = {
  p: { zh: '兵', en: 'Pawn' },
  n: { zh: '马', en: 'Knight' },
  b: { zh: '象', en: 'Bishop' },
  r: { zh: '车', en: 'Rook' },
  q: { zh: '后', en: 'Queen' },
  k: { zh: '王', en: 'King' },
};

const KNIGHT_D = [
  [1, 2], [2, 1], [-1, 2], [-2, 1],
  [1, -2], [2, -1], [-1, -2], [-2, -1],
];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ALL8 = DIAG.concat(ORTH);

const inside = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;

let uid = 0;

export function createGame() {
  const s = {
    board: new Array(64).fill(null),
    pieces: [],
    turnSeq: 0,
    castle: { w: { k: true, q: true }, b: { k: true, q: true } },
    ep: -1,
    halfmove: 0,
    fullmove: 1,
    lastMove: null,
    history: [],
    // 行动序
    now: 0,
    queue: [],       // 预备的行动事件 {piece, at}
    result: null,    // null | {winner:'w'|'b', reason:...} | {winner:null, reason:...}
    reps: {},        // 局面指纹 → 出现次数（三次重复和棋）
    obj: null,       // 远征目标：{type, stars, lantern, target, ...}
    mods: null,      // 星象增益：{enemyTempo, swiftKnight, widePawn, ...}
    actions: 0,      // 已经发生的行动数（双方合计）
    mine: 0,         // 我方已用行动数
  };

  const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let f = 0; f < 8; f++) {
    add(s, { type: back[f], color: 'w', sq: f }, 0);
    add(s, { type: 'p', color: 'w', sq: 8 + f }, 0);
    add(s, { type: 'p', color: 'b', sq: 48 + f }, 0);
    add(s, { type: back[f], color: 'b', sq: 56 + f }, 0);
  }
  countPosition(s);   // 开局局面也算一次：同一个局面出现三次即可判和
  return s;
}

/* 空局面（远征关卡从残局开始，不走 32 子开局） */
export function blankGame() {
  return {
    board: new Array(64).fill(null),
    pieces: [],
    turnSeq: 0,
    castle: { w: { k: false, q: false }, b: { k: false, q: false } },
    ep: -1,
    halfmove: 0,
    fullmove: 1,
    lastMove: null,
    history: [],
    now: 0,
    queue: [],
    result: null,
    reps: {},
    obj: null,
    mods: null,
    actions: 0,
    mine: 0,
  };
}

/* FEN 局面（只用棋盘段，其余按残局处理） */
export function loadFen(fen) {
  const s = blankGame();
  const rows = fen.trim().split(/\s+/)[0].split('/');
  for (let i = 0; i < 8; i++) {
    let f = 0;
    for (const ch of rows[i] || '') {
      if (ch >= '1' && ch <= '9') { f += +ch; continue; }
      const color = ch === ch.toUpperCase() ? 'w' : 'b';
      add(s, { type: ch.toLowerCase(), color, sq: (7 - i) * 8 + f }, 0);
      f++;
    }
  }
  countPosition(s);
  return s;
}

function add(s, p, nextAt) {
  const piece = {
    id: ++uid,
    type: p.type,
    color: p.color,
    sq: p.sq,
    alive: true,
    moved: false,
    nextAt,
    home: null,
  };
  s.pieces.push(piece);
  s.board[piece.sq] = piece;
  return piece;
}

export const at = (s, sq) => (sq >= 0 && sq < 64 ? s.board[sq] : null);
export const fileOf = (sq) => sq & 7;
export const rankOf = (sq) => sq >> 3;
export const sqName = (sq) => FILE_CH[fileOf(sq)] + (rankOf(sq) + 1);

export function kingOf(s, color) {
  for (const p of s.pieces) if (p.alive && p.type === 'k' && p.color === color) return p;
  return null;
}

/* ---------- 攻击判定 ---------- */
export function isAttacked(s, sq, byColor, ignoreSq = -1) {
  const f0 = fileOf(sq);
  const r0 = rankOf(sq);

  // 马
  for (const [df, dr] of KNIGHT_D) {
    const f = f0 + df;
    const r = r0 + dr;
    if (!inside(f, r)) continue;
    const p = s.board[r * 8 + f];
    if (p && p.alive && p.color === byColor && p.type === 'n' && p.sq !== ignoreSq) return true;
  }
  // 王
  for (const [df, dr] of ALL8) {
    const f = f0 + df;
    const r = r0 + dr;
    if (!inside(f, r)) continue;
    const p = s.board[r * 8 + f];
    if (p && p.alive && p.color === byColor && p.type === 'k' && p.sq !== ignoreSq) return true;
  }
  // 兵（白兵向上吃 r+1，黑兵向下吃 r-1）
  const dir = byColor === 'w' ? 1 : -1;
  for (const df of [-1, 1]) {
    const f = f0 + df;
    const r = r0 - dir;
    if (!inside(f, r)) continue;
    const p = s.board[r * 8 + f];
    if (p && p.alive && p.color === byColor && p.type === 'p' && p.sq !== ignoreSq) return true;
  }
  // 滑行：象/后 斜线，车/后 直线
  for (const rays of [[DIAG, 'b'], [ORTH, 'r']]) {
    for (const [df, dr] of rays[0]) {
      let f = f0 + df;
      let r = r0 + dr;
      while (inside(f, r)) {
        const p = s.board[r * 8 + f];
        if (p && p.alive && p.sq !== ignoreSq) {
          if (p.color === byColor && (p.type === rays[1] || p.type === 'q')) return true;
          break;
        }
        f += df;
        r += dr;
      }
    }
  }
  return false;
}

export function inCheck(s, color) {
  const k = kingOf(s, color);
  if (!k) return false;
  return isAttacked(s, k.sq, color === 'w' ? 'b' : 'w');
}

/* ---------- 走法生成（伪合法） ---------- */
function push(list, s, from, to, extra) {
  const target = s.board[to];
  if (target && target.color === s.board[from].color) return;
  list.push(Object.assign({ from, to, capture: target ? target.sq : -1 }, extra || {}));
}

function slide(list, s, from, dirs) {
  const f0 = fileOf(from);
  const r0 = rankOf(from);
  const me = s.board[from];
  for (const [df, dr] of dirs) {
    let f = f0 + df;
    let r = r0 + dr;
    while (inside(f, r)) {
      const to = r * 8 + f;
      const t = s.board[to];
      if (t && t.alive) {
        if (t.color !== me.color) list.push({ from, to, capture: to });
        break;
      }
      list.push({ from, to, capture: -1 });
      f += df;
      r += dr;
    }
  }
}

export function pseudoMoves(s, piece) {
  const out = [];
  if (!piece || !piece.alive) return out;
  const from = piece.sq;
  const f0 = fileOf(from);
  const r0 = rankOf(from);
  const me = piece.color;

  switch (piece.type) {
    case 'p': {
      const dir = me === 'w' ? 1 : -1;
      const startRank = me === 'w' ? 1 : 6;
      const promoRank = me === 'w' ? 7 : 0;
      const one = (r0 + dir) * 8 + f0;
      if (inside(f0, r0 + dir) && !s.board[one]) {
        out.push({ from, to: one, capture: -1, promo: rankOf(one) === promoRank });
        const two = (r0 + dir * 2) * 8 + f0;
        if (r0 === startRank && !s.board[two]) out.push({ from, to: two, capture: -1, dbl: true });
      }
      for (const df of [-1, 1]) {
        const f = f0 + df;
        const r = r0 + dir;
        if (!inside(f, r)) continue;
        const to = r * 8 + f;
        const t = s.board[to];
        if (t && t.alive && t.color !== me) {
          out.push({ from, to, capture: to, promo: rankOf(to) === promoRank });
        } else if (!t && to === s.ep) {
          out.push({ from, to, capture: to - dir * 8, ep: true });
        }
      }
      // 星象「回旋」：兵可以横移一格（不吃子）
      if (s.mods && s.mods.widePawn && me === 'w') {
        for (const df of [-1, 1]) {
          const f = f0 + df;
          if (!inside(f, r0)) continue;
          const to = r0 * 8 + f;
          if (!s.board[to]) out.push({ from, to, capture: -1 });
        }
      }
      return out;
    }
    case 'n':
      for (const [df, dr] of KNIGHT_D) {
        const f = f0 + df;
        const r = r0 + dr;
        if (inside(f, r)) push(out, s, from, r * 8 + f);
      }
      return out;
    case 'b':
      slide(out, s, from, DIAG);
      return out;
    case 'r':
      slide(out, s, from, ORTH);
      return out;
    case 'q':
      slide(out, s, from, ALL8);
      return out;
    case 'k': {
      for (const [df, dr] of ALL8) {
        const f = f0 + df;
        const r = r0 + dr;
        if (inside(f, r)) push(out, s, from, r * 8 + f);
      }
      // 王车易位
      const rights = s.castle[me];
      const homeRank = me === 'w' ? 0 : 7;
      const enemy = me === 'w' ? 'b' : 'w';
      if (rights && r0 === homeRank && f0 === 4 && !isAttacked(s, from, enemy)) {
        if (rights.k) {
          const rk = s.board[homeRank * 8 + 7];
          const f5 = homeRank * 8 + 5;
          const f6 = homeRank * 8 + 6;
          if (rk && rk.type === 'r' && rk.color === me && !rk.moved &&
            !s.board[f5] && !s.board[f6] &&
            !isAttacked(s, f5, enemy) && !isAttacked(s, f6, enemy)) {
            out.push({ from, to: f6, capture: -1, castle: 'k' });
          }
        }
        if (rights.q) {
          const rk = s.board[homeRank * 8];
          const f1 = homeRank * 8 + 1;
          const f2 = homeRank * 8 + 2;
          const f3 = homeRank * 8 + 3;
          if (rk && rk.type === 'r' && rk.color === me && !rk.moved &&
            !s.board[f1] && !s.board[f2] && !s.board[f3] &&
            !isAttacked(s, f2, enemy) && !isAttacked(s, f3, enemy)) {
            out.push({ from, to: f2, capture: -1, castle: 'q' });
          }
        }
      }
      return out;
    }
    default:
      return out;
  }
}

/* ---------- 合法性（不能送将） ---------- */
export function legalMoves(s, piece) {
  const out = [];
  for (const m of pseudoMoves(s, piece)) {
    if (m.castle) {
      out.push(m);
      continue;
    }
    const savedTo = s.board[m.to];
    const savedFrom = s.board[m.from];
    const savedEpPiece = m.ep ? s.board[m.capture] : null;
    s.board[m.to] = piece;
    s.board[m.from] = null;
    if (savedEpPiece) s.board[m.capture] = null;
    piece.sq = m.to;
    const bad = inCheck(s, piece.color);
    piece.sq = m.from;
    s.board[m.from] = savedFrom;
    s.board[m.to] = savedTo;
    if (savedEpPiece) s.board[m.capture] = savedEpPiece;
    if (!bad) out.push(m);
  }
  return out;
}

export function movesFrom(s, from) {
  const p = s.board[from];
  return p ? legalMoves(s, p) : [];
}

export function allLegal(s, color, onlyPieces) {
  const list = [];
  for (const p of onlyPieces || s.pieces) {
    if (!p.alive || p.color !== color) continue;
    for (const m of legalMoves(s, p)) list.push(m);
  }
  return list;
}

export function hasLegal(s, color) {
  for (const p of s.pieces) {
    if (!p.alive || p.color !== color) continue;
    if (legalMoves(s, p).length) return true;
  }
  return false;
}

/* ---------- 和棋判定：三次重复 / 五十步 / 子力不足 ---------- */

/* 局面指纹：棋子摆放 + 易位权 + 有意义的吃过路兵格。
   行动序里没有「轮到谁」，所以指纹里不含行棋方。
   过路兵只在真能吃的时候才写进指纹，否则「吃过路兵的机会用掉了」
   会把同一个局面算成两个，重复次数永远到不了三。 */
export function positionKey(s) {
  let k = '';
  for (let sq = 0; sq < 64; sq++) {
    const p = s.board[sq];
    if (!p || !p.alive) { k += '.'; continue; }
    k += p.color === 'w' ? p.type.toUpperCase() : p.type;
  }
  const c = s.castle;
  k += '|' + (c.w.k ? 'K' : '') + (c.w.q ? 'Q' : '') + (c.b.k ? 'k' : '') + (c.b.q ? 'q' : '');
  if (s.ep >= 0) {
    // 只有敌方兵站在能吃过路兵的位置上，这个 ep 才算局面的一部分
    const dir = s.lastMove && s.lastMove.piece && s.lastMove.piece.color === 'w' ? 1 : -1;
    const f = s.ep & 7;
    const r = s.ep >> 3;
    let real = false;
    for (const df of [-1, 1]) {
      const p = at(s, (r + dir) * 8 + f + df);
      if (p && p.alive && p.type === 'p') real = true;
    }
    if (real) k += '|ep' + f;
  }
  return k;
}

const BISHOP_SQ = (sq) => (fileOf(sq) + rankOf(sq)) % 2;

/* 子力不足：双方只剩王；或王 + 单马/单象；或双方各一象且同色格。
   没有王的残局（远征的摘星 / 护灯）不适用——那里本来就没有王。 */
export function insufficientMaterial(s) {
  const wk = kingOf(s, 'w');
  const bk = kingOf(s, 'b');
  if (!wk || !bk) return false;
  const rest = s.pieces.filter((p) => p.alive && p.type !== 'k');
  if (!rest.length) return true;
  if (rest.length === 1) return rest[0].type === 'n' || rest[0].type === 'b';
  if (rest.length === 2 && rest[0].type === 'b' && rest[1].type === 'b' && rest[0].color !== rest[1].color) {
    return BISHOP_SQ(rest[0].sq) === BISHOP_SQ(rest[1].sq);
  }
  // 王 + 双马对王：将不死，属于死局
  if (rest.length === 2 && rest[0].type === 'n' && rest[1].type === 'n' && rest[0].color === rest[1].color) {
    return true;
  }
  return false;
}

/* 记一次局面出现，返回这是第几次 */
export function countPosition(s) {
  if (!s.reps) s.reps = {};
  const k = positionKey(s);
  s.reps[k] = (s.reps[k] || 0) + 1;
  return s.reps[k];
}

/* 只做和棋判定，不改局面（将死 / 逼和已经在 applyMove 里定了） */
export function settleDraw(s) {
  if (s.result) return s.result;
  if (insufficientMaterial(s)) { s.result = { winner: null, reason: 'material' }; return s.result; }
  // 五十步（这里没有「回合」，所以按 100 个半回合算，即双方各 50 步）
  if (s.halfmove >= 100) { s.result = { winner: null, reason: 'fifty' }; return s.result; }
  const n = countPosition(s);
  if (n >= 3) { s.result = { winner: null, reason: 'repetition' }; return s.result; }
  return null;
}

/* 认输 / 双方同意和棋（UI 用） */
export function resignGame(s, color) {
  if (s.result) return s.result;
  s.result = { winner: color === 'w' ? 'b' : 'w', reason: 'resign' };
  return s.result;
}

export function agreeDraw(s) {
  if (s.result) return s.result;
  s.result = { winner: null, reason: 'agreement' };
  return s.result;
}

/* 这一手“碰到的格子”：落点 + 沿途经过的格子，从近到远排，最后一个一定是落点。
   行动序里一步就是一个动作，玩家看到的是棋子从 A 走到 B，中间压过的格子也算“经过”：
   兵直进两格的中转格、车象后的整条线、易位时王经过的那一格。马是跳过去的，只有落点。 */
export function touchedSquares(move) {
  const from = move.from, to = move.to;
  const ff = from % 8, fr = (from / 8) | 0;
  const tf = to % 8, tr = (to / 8) | 0;
  const df = tf - ff, dr = tr - fr;
  if ((Math.abs(df) === 1 && Math.abs(dr) === 2) || (Math.abs(df) === 2 && Math.abs(dr) === 1)) return [to];
  if (!(df === 0 || dr === 0 || Math.abs(df) === Math.abs(dr))) return [to];
  const out = [];
  const sf = Math.sign(df), sr = Math.sign(dr);
  let f = ff, r = fr;
  while (f !== tf || r !== tr) { f += sf; r += sr; out.push(r * 8 + f); }
  return out.length ? out : [to];
}

/* ---------- 执行 ---------- */
export function applyMove(s, move, promoType) {
  const piece = s.board[move.from];
  const captured = move.ep ? s.board[move.capture] : s.board[move.to];
  const info = {
    piece,
    from: move.from,
    to: move.to,
    captured: captured && captured.alive ? captured : null,
    ep: !!move.ep,
    castle: move.castle || null,
    promo: null,
    check: false,
  };

  if (captured && captured.alive) {
    captured.alive = false;
    s.board[captured.sq] = null;
  }

  s.board[move.from] = null;
  piece.sq = move.to;
  s.board[move.to] = piece;
  piece.moved = true;

  if (move.castle) {
    const rank = piece.color === 'w' ? 0 : 7;
    const rf = move.castle === 'k' ? 7 : 0;
    const rt = move.castle === 'k' ? 5 : 3;
    const rook = s.board[rank * 8 + rf];
    if (rook) {
      s.board[rank * 8 + rf] = null;
      rook.sq = rank * 8 + rt;
      rook.moved = true;
      s.board[rook.sq] = rook;
      info.rook = rook;
    }
    const rights = s.castle[piece.color];
    rights.k = false;
    rights.q = false;
  }

  if (piece.type === 'k') {
    s.castle[piece.color].k = false;
    s.castle[piece.color].q = false;
  }
  if (piece.type === 'r') {
    const homeRank = piece.color === 'w' ? 0 : 7;
    if (move.from === homeRank * 8 + 7) s.castle[piece.color].k = false;
    if (move.from === homeRank * 8) s.castle[piece.color].q = false;
  }
  // 被吃的车
  if (captured && captured.type === 'r') {
    const homeRank = captured.color === 'w' ? 0 : 7;
    if (captured.sq === homeRank * 8 + 7) s.castle[captured.color].k = false;
    if (captured.sq === homeRank * 8) s.castle[captured.color].q = false;
  }

  // 升变（只允许后 / 车 / 象 / 马，不能升成王）
  if (move.promo) {
    const t = promoType === 'r' || promoType === 'b' || promoType === 'n' ? promoType : 'q';
    piece.type = t;
    info.promo = t;
  }

  // 吃过路兵目标
  s.ep = move.dbl ? (move.from + move.to) / 2 : -1;

  // 星标：落点摘走；沿途压过的星也算摘到（兵直进两格的中转格、车象后扫过的整条线）
  if (s.obj && s.obj.stars) {
    const touched = touchedSquares(move);
    for (const st of s.obj.stars) {
      if (st.by == null && touched.includes(st.sq)) {
        st.by = piece.color;
        info.star = piece.color;
        (info.starsClaimed || (info.starsClaimed = [])).push(st.sq);
        if (st.sq !== move.to) (info.starPassed || (info.starPassed = [])).push(st.sq);
      }
    }
  }

  s.actions = (s.actions || 0) + 1;
  if (piece.color === 'w') s.mine = (s.mine || 0) + 1;

  s.lastMove = { from: move.from, to: move.to, piece };
  s.halfmove = captured || piece.type === 'p' ? 0 : s.halfmove + 1;
  if (piece.color === 'b') s.fullmove++;
  s.turnSeq++;

  const enemy = piece.color === 'w' ? 'b' : 'w';
  info.check = inCheck(s, enemy);
  if (!hasLegal(s, enemy)) {
    if (info.check) s.result = { winner: piece.color, reason: 'mate' };
    else s.result = { winner: null, reason: 'stale' };
  }
  // 将死 / 逼和优先；都没发生才去看三次重复、五十步、子力不足
  if (!s.result) settleDraw(s);
  return info;
}

/* 一次完整行动：走子 → 回气 → 星象连锁（AI 与玩家共用同一条路径） */
export function applyAction(s, move, promoType) {
  const info = applyMove(s, move, promoType);
  const mods = s.mods;
  info.cost = tempoCost(info.piece, info.captured, info.check, mods);
  info.piece.nextAt = s.now + info.cost;

  // 吃子会把对方全队的时序往后推
  if (info.captured) {
    for (const p of s.pieces) {
      if (p.alive && p.color !== info.piece.color) p.nextAt += 1.5;
    }
    // 星象「彗尾」：吃子后己方其余棋子提前
    if (mods && mods.comet) {
      for (const p of s.pieces) {
        if (p.alive && p.color === info.piece.color && p !== info.piece) p.nextAt -= 1.5;
      }
    }
  }
  return info;
}

/* ---------- 静态评估（供 AI 使用） ---------- */
const CENTER = new Float32Array(64);
for (let sq = 0; sq < 64; sq++) {
  const f = fileOf(sq);
  const r = rankOf(sq);
  const df = 3.5 - f;
  const dr = 3.5 - r;
  CENTER[sq] = 14 - (df * df + dr * dr) * 1.6;
}

const PAWN_ADV = new Float32Array(64);
for (let sq = 0; sq < 64; sq++) {
  const r = rankOf(sq);
  PAWN_ADV[sq] = r;
}

export function evaluate(s, color) {
  let score = 0;
  for (const p of s.pieces) {
    if (!p.alive) continue;
    const sign = p.color === color ? 1 : -1;
    let v = VALUE[p.type];
    if (p.type !== 'k') v += CENTER[p.sq] * 0.55;
    if (p.type === 'p') {
      const adv = p.color === 'w' ? PAWN_ADV[p.sq] : 7 - PAWN_ADV[p.sq];
      v += adv * adv * 1.6;
      if (adv > 4) v += 30;
    }
    // 机动性粗算
    score += sign * v;
  }
  return score;
}

export function cloneState(s) {
  const c = {
    board: s.board.slice(),
    pieces: s.pieces.map((p) => Object.assign({}, p)),
    turnSeq: s.turnSeq,
    castle: { w: Object.assign({}, s.castle.w), b: Object.assign({}, s.castle.b) },
    ep: s.ep,
    halfmove: s.halfmove,
    fullmove: s.fullmove,
    lastMove: s.lastMove,
    result: s.result,
    now: s.now,
    obj: s.obj ? JSON.parse(JSON.stringify(s.obj)) : null,
    mods: s.mods ? Object.assign({}, s.mods) : null,
    actions: s.actions || 0,
    mine: s.mine || 0,
    reps: Object.assign({}, s.reps || {}),
  };
  // 重建 board 指向副本里的棋子对象
  const byId = new Map(c.pieces.map((p) => [p.id, p]));
  c.board = s.board.map((p) => (p ? byId.get(p.id) : null));
  return c;
}
