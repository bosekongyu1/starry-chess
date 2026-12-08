/* 五夜难度标定：用「懂这一夜目标」的玩家策略跑 N 局，统计胜率与失败原因。
 *
 *   node tools/sim-nights.mjs                     # 五夜各 40 局
 *   node tools/sim-nights.mjs --tries 80          # 样本更大（慢）
 *   node tools/sim-nights.mjs --nights 2,3        # 只跑第 2、3 夜
 *   node tools/sim-nights.mjs --fen 2=<FEN>       # 临时替换第 2 夜的残局
 *   node tools/sim-nights.mjs --limit 2=18        # 临时改第 2 夜的行动上限
 *   node tools/sim-nights.mjs --delay 2=0         # 临时改第 2 夜黑方的起手延迟
 *   node tools/sim-nights.mjs --fixed             # 黑方等深、无随机：同参数永远同一个结果
 *
 * 规则必须和 src/app.js 的 step() 一致：
 *   - 只有 nextAt <= now 的棋子能行动（ready）
 *   - 同一方连走两手后，若对方在 2.0 行动值内就会轮到他，必须让位
 *   - 迟到的棋子行动会把它之外的己方棋子往后推（gap）
 *   - 黑方强度取 spec.ai（1..4），和游戏里一样
 * 之前的模拟器让白方用「未就绪」的棋子，等于白送 tempo，会把难度测成假的。
 */
import {
  legalMoves, applyAction, inCheck, rankOf, isAttacked, cloneState, sqName,
} from '../src/rules.js';
import { NIGHTS, buildNight, createRun, checkObjective, tickRespawn } from '../src/run.js';
import { chooseAction } from '../src/ai.js';

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
};
const tries = Number(opt('tries', 40));
// --fixed：把黑方换成「等深、无随机、按节点封顶」的搜索，结果可复现。
// 默认沿用游戏内的分档（墙钟预算），同一台机器上跑两次会有 ±10 个点的浮动。
const fixed = argv.includes('--fixed');
const fixedProfile = { depth: Number(opt('depth', 3)), ms: 1e9, noise: 0, limit: Number(opt('nodes', 8000)) };
const nightList = opt('nights', '1,2,3,4,5').split(',').map((n) => Number(n) - 1);

// 临时覆盖，用来试参数：--fen 2=<FEN> / --limit 2=18 / --target 4=40
for (const key of ['fen', 'limit', 'target', 'delay']) {
  const raw = opt(key, '');
  if (!raw) continue;
  for (const part of raw.split(',')) {
    const [idx, val] = part.split('=');
    const n = Number(idx) - 1;
    if (!(n in NIGHTS)) continue;
    if (key === 'fen') NIGHTS[n].fen = val;
    if (key === 'limit') NIGHTS[n].obj.limitMine = Number(val);
    if (key === 'target') NIGHTS[n].obj.target = Number(val);
    if (key === 'delay') NIGHTS[n].bDelay = Number(val);
  }
}

const EPS = 1e-6;

/* ---------------- 白方：按目标行事，而不是通用搜索 ---------------- */
function purposeful(state, ready) {
  const obj = state.obj;
  const cands = [];
  for (const p of ready) for (const m of legalMoves(state, p)) cands.push({ piece: p, m });
  if (!cands.length) return null;
  const lamp = obj.type === 'escort' ? state.pieces.find((p) => p.id === obj.lantern) : null;

  if (obj.type === 'escort' && lamp) {
    const win = cands.find((c) => c.piece === lamp && rankOf(c.m.to) === 7);
    if (win) return win;
    const byRank = (a, b) => rankOf(b.m.to) - rankOf(a.m.to);
    const held = (sq) => !isAttacked(state, sq, 'b') || isAttacked(state, sq, 'w', sq);
    const lampMoves = cands.filter((c) => c.piece === lamp);
    const good = lampMoves.filter((c) => held(c.m.to)).sort(byRank);
    if (good.length) return good[0];
    if (isAttacked(state, lamp.sq, 'b')) {
      const eats = cands.filter((c) => {
        const t = state.board[c.m.to];
        return t && t.color === 'b' && t.type !== 'k';
      });
      if (eats.length) {
        eats.sort((a, b) => ['p', 'n', 'b', 'r', 'q'].indexOf(state.board[a.m.to].type)
          - ['p', 'n', 'b', 'r', 'q'].indexOf(state.board[b.m.to].type));
        return eats[0];
      }
      for (const c of cands) {
        if (c.piece === lamp) continue;
        const nx = cloneState(state);
        applyAction(nx, c.m, 'q');
        if (nx.board[lamp.sq] && isAttacked(nx, lamp.sq, 'w', lamp.sq)) return c;
      }
    }
    if (lampMoves.length) return lampMoves.sort(byRank)[0];
    return chooseAction(state, 'w', ready, 2);
  }

  if (obj.type === 'gather') {
    const stars = (state.obj.stars || []).filter((x) => x.by == null).map((x) => x.sq);
    const grab = cands.filter((c) => stars.includes(c.m.to));
    if (grab.length) { grab.sort((a, b) => a.piece.nextAt - b.piece.nextAt); return grab[0]; }
  }
  if (obj.type === 'hunt') {
    const prey = state.pieces.find((p) => p.id === state.obj.preyId);
    if (prey && prey.alive) {
      const take = cands.find((c) => c.m.to === prey.sq);
      if (take) return take;
    }
  }
  if (obj.type === 'mate') {
    const eats = cands.filter((c) => {
      const t = state.board[c.m.to];
      return t && t.color === 'b' && t.type !== 'k';
    });
    if (eats.length) return eats[0];
  }
  return chooseAction(state, 'w', ready, 2);
}

/* ---------------- 一局 ---------------- */
function play(index) {
  const run = createRun();
  run.difficulty = 1;
  const { state: st, spec } = buildNight(run, index);
  const profile = fixed ? fixedProfile : Math.max(1, Math.min(4, NIGHTS[index].ai || 2));
  let guard = 0;
  let burstColor = null;
  let burstCount = 0;
  const soonest = (color) => Math.min(...st.pieces.filter((p) => p.alive && p.color === color).map((p) => p.nextAt));

  while (guard++ < 900) {
    const r = checkObjective(st, spec);
    if (r) return r;
    let t = Infinity;
    for (const p of st.pieces) if (p.alive && p.nextAt < t) t = p.nextAt;
    if (t === Infinity) return { win: false, why: 'frozen' };
    st.now = Math.max(st.now, t);

    const readyW = st.pieces.filter((p) => p.alive && p.color === 'w' && p.nextAt <= st.now + EPS);
    const readyB = st.pieces.filter((p) => p.alive && p.color === 'b' && p.nextAt <= st.now + EPS);
    const usableW = readyW.filter((p) => legalMoves(st, p).length);
    const usableB = readyB.filter((p) => legalMoves(st, p).length);
    const color = usableW.length ? 'w' : usableB.length ? 'b' : null;

    if (color && burstColor === color && burstCount >= 2
      && soonest(color === 'w' ? 'b' : 'w') - st.now <= 2.0) {
      for (const p of (color === 'w' ? readyW : readyB)) p.nextAt = st.now + 1.5;
      burstColor = null;
      burstCount = 0;
      continue;
    }
    if (!color) {
      for (const p of st.pieces) if (p.alive) p.nextAt = Math.max(p.nextAt, st.now + 2.5);
      continue;
    }

    if (color === 'w') {
      const pick = purposeful(st, usableW);
      if (!pick) { for (const p of readyW) p.nextAt = st.now + 3; continue; }
      const gap = Math.max(0, Math.min(4, pick.piece.nextAt - st.now));
      if (burstColor === 'w') burstCount += 1; else { burstColor = 'w'; burstCount = 1; }
      applyAction(st, pick.m, 'q');
      if (gap > 0) {
        for (const p of st.pieces) {
          if (p.alive && p.color === 'w' && p !== pick.piece) p.nextAt += gap;
        }
      }
    } else {
      const checked = inCheck(st, 'b');
      const pool = usableB.filter((p) => checked || p.nextAt <= st.now + EPS);
      const pick = chooseAction(st, 'b', pool.length ? pool : usableB, profile);
      if (!pick) { for (const p of readyB) p.nextAt = st.now + 3; continue; }
      if (burstColor === 'b') burstCount += 1; else { burstColor = 'b'; burstCount = 1; }
      applyAction(st, pick.m, 'q');
    }
    tickRespawn(st, spec);
  }
  return { win: false, why: 'timeout' };
}

/* ---------------- 汇总 ---------------- */
const rows = [];
for (const index of nightList) {
  let wins = 0;
  const whys = {};
  for (let i = 0; i < tries; i++) {
    const r = play(index);
    if (r.win) wins += 1;
    whys[r.why] = (whys[r.why] || 0) + 1;
  }
  const rate = wins / tries;
  rows.push({ night: index + 1, id: NIGHTS[index].id, ai: NIGHTS[index].ai, rate, wins, tries, whys });
  console.log(`night ${index + 1} ${NIGHTS[index].id.padEnd(8)} ai=${NIGHTS[index].ai} ${String(wins).padStart(3)}/${tries} ${(rate * 100).toFixed(0).padStart(3)}%  ${JSON.stringify(whys)}`);
}
const avg = rows.reduce((s, r) => s + r.rate, 0) / rows.length;
console.log(`curve ${rows.map((r) => (r.rate * 100).toFixed(0)).join(' / ')}  avg ${(avg * 100).toFixed(0)}%`);
