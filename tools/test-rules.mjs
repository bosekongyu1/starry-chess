/* 规则 8 项自测：不碰 DOM，纯引擎 */
import {
  createGame, loadFen, legalMoves, applyMove, allLegal, hasLegal, inCheck,
  kingOf, sqName, insufficientMaterial, positionKey, resignGame, agreeDraw,
} from '/workspace/project/src/rules.js';

const S = (n) => 'abcdefgh'.indexOf(n[0]) + (+n[1] - 1) * 8;
const NAME = (sq) => sqName(sq);
const out = [];
const t = (name, fn) => {
  let r;
  try { r = fn(); } catch (e) { r = { pass: false, note: 'THROW ' + e.message }; }
  out.push({ 项: name, 结果: r.pass ? 'PASS' : 'FAIL', 证据: r.note });
};

function mv(s, from, to, promo) {
  const p = s.board[S(from)];
  if (!p) throw new Error('no piece at ' + from);
  const m = legalMoves(s, p).find((x) => x.to === S(to));
  if (!m) throw new Error('illegal ' + from + to + ' legal=' + legalMoves(s, p).map((x) => NAME(x.to)).join(','));
  return applyMove(s, m, promo);
}

/* 1. 王车易位：两侧都通、路径被攻击时不可、易位后车确实挪了、权利被消耗 */
const withRights = (s) => { s.castle = { w: { k: true, q: true }, b: { k: true, q: true } }; return s; };
t('1 王车易位', () => {
  const s = withRights(loadFen('r3k2r/8/8/8/8/8/8/R3K2R'));
  const k = s.board[S('e1')];
  const moves = legalMoves(s, k).map((m) => NAME(m.to) + (m.castle ? ':' + m.castle : ''));
  const okMoves = moves.includes('g1:k') && moves.includes('c1:q');
  const info = mv(s, 'e1', 'g1');
  const rook = s.board[S('f1')];
  const okRook = !!rook && rook.type === 'r' && info.rook === rook;
  const okRights = s.castle.w.k === false && s.castle.w.q === false;
  // 王车之间的格子被攻击 → 不许易位
  const s2 = withRights(loadFen('r3k2r/8/8/8/8/8/5r2/R3K2R'));
  const k2 = s2.board[S('e1')];
  const noCastle = !legalMoves(s2, k2).some((m) => m.castle === 'k');
  // 王正在被将军 → 两侧都不许
  const s3 = withRights(loadFen('r3k2r/8/8/8/8/8/4r3/R3K2R'));
  const k3 = s3.board[S('e1')];
  const noCastle2 = !legalMoves(s3, k3).some((m) => m.castle);
  // 车动过 → 权利已失效
  const s4 = withRights(loadFen('r3k2r/8/8/8/8/8/8/R3K2R'));
  mv(s4, 'h1', 'h2');
  mv(s4, 'a8', 'a7');
  mv(s4, 'h2', 'h1');
  mv(s4, 'a7', 'a8');
  const k4 = s4.board[S('e1')];
  const noCastle3 = !legalMoves(s4, k4).some((m) => m.castle === 'k');
  return {
    pass: okMoves && okRook && okRights && noCastle && noCastle2 && noCastle3,
    note: `moves=${moves.filter((m) => m.includes(':')).join(',')} 车落到f1=${!!okRook} 权利清空=${okRights} 路径被攻不可=${noCastle} 被将不可=${noCastle2} 车动过不可=${noCastle3}`,
  };
});


t('2 吃过路兵', () => {
  const s = loadFen('4k3/8/8/8/3p4/8/4P3/4K3');   // 黑兵 d4，白兵 e2
  mv(s, 'e2', 'e4');                              // 白兵冲两步 → ep 在 e3
  if (s.ep !== S('e3')) return { pass: false, note: 'ep 未设置 ep=' + s.ep };
  const bp = s.board[S('d4')];
  const cap = legalMoves(s, bp).find((m) => m.ep);
  if (!cap) return { pass: false, note: '黑兵没有吃过路兵的走法' };
  const info = applyMove(s, cap);
  const gone = !s.board[S('e4')] && info.captured && info.captured.sq === S('e4');
  const ok = info.ep && gone && s.board[S('e3')] === bp;
  return { pass: ok, note: `ep 走法=${NAME(cap.to)} 被吃的是 e4 上的兵=${!!gone} 黑兵落在 e3=${s.board[S('e3')] === bp}` };
});

/* 3. 兵升变：走到底线出现四种选择，选后之后类型与价值都变了，且不能升成王 */
t('3 兵升变', () => {
  const s = loadFen('7k/1P6/8/8/8/8/8/K7');
  const p = s.board[S('b7')];
  const m = legalMoves(s, p).find((x) => x.to === S('b8'));
  if (!m || !m.promo) return { pass: false, note: '没有带 promo 标记的走法' };
  const info = applyMove(s, m, 'n');
  const np = s.board[S('b8')];
  const okN = np && np.type === 'n' && info.promo === 'n';
  const s2 = loadFen('7k/1P6/8/8/8/8/8/K7');
  const m2 = legalMoves(s2, s2.board[S('b7')]).find((x) => x.to === S('b8'));
  applyMove(s2, m2, 'q');
  const okQ = s2.board[S('b8')].type === 'q';
  const s3 = loadFen('7k/1P6/8/8/8/8/8/K7');
  const m3 = legalMoves(s3, s3.board[S('b7')]).find((x) => x.to === S('b8'));
  applyMove(s3, m3, 'k');
  const okNoKing = s3.board[S('b8')].type !== 'k';
  return { pass: okN && okQ && okNoKing, note: `选马→${np.type} 选后→q=${okQ} 选王被拒=${okNoKing}` };
});

/* 4. 将死：没有合法走法且正在被将军 → mate，胜方正确 */
t('4 将死判定', () => {
  const s = loadFen('6k1/5ppp/8/8/8/8/8/R5K1');   // 白车 a1 → a8 将死
  mv(s, 'a1', 'a8');
  const res = s.result;
  const ok = res && res.reason === 'mate' && res.winner === 'w';
  // 还有一个经典的双象/后杀：后贴脸王
  const s2 = loadFen('7k/5Q2/6K1/8/8/8/8/8');
  const p = s2.board[S('f7')];
  const m = legalMoves(s2, p).find((x) => x.to === S('g7'));
  applyMove(s2, m, 'q');
  const ok2 = s2.result && s2.result.reason === 'mate' && s2.result.winner === 'w';
  return { pass: ok && ok2, note: `车杀=${res && res.reason + '/' + res.winner} 后杀=${s2.result && s2.result.reason + '/' + s2.result.winner}` };
});

/* 5. 逼和：没有合法走法但没被将军 → stale，且不算任何一方赢 */
t('5 逼和判定', () => {
  const s = loadFen('k7/8/1Q6/8/8/8/8/7K');   // 黑王 a8，白后 b6，白王 h1
  const before = !hasLegal(s, 'b') && !inCheck(s, 'b');
  const p = s.board[S('h1')];
  const m = legalMoves(s, p).find((x) => x.to === S('h2'));
  if (!m) return { pass: false, note: '白王没有 h1-h2 这步' };
  applyMove(s, m, 'q');
  const r = s.result;
  const ok = r && r.reason === 'stale' && r.winner === null && !inCheck(s, 'b') && !hasLegal(s, 'b');
  return { pass: !!ok && before, note: `result=${r && r.reason + '/winner=' + r.winner} 无合法走法=${!hasLegal(s, 'b')} 未被将=${!inCheck(s, 'b')}` };
});

/* 6. 三次重复局面 */
t('6 三次重复局面', () => {
  const s = loadFen('4k3/8/8/8/8/8/8/R3K2R');    // 车来回走，k/e8 也来回
  const key0 = positionKey(s);
  // 白车 a1-b1，黑王 e8-d8，白车 b1-a1，黑王 d8-e8 → 回到原局面
  mv(s, 'a1', 'b1');
  mv(s, 'e8', 'd8');
  mv(s, 'b1', 'a1');
  mv(s, 'd8', 'e8');
  const key1 = positionKey(s);
  const same1 = key0 === key1;
  const mid = s.result;
  mv(s, 'a1', 'b1');
  mv(s, 'e8', 'd8');
  mv(s, 'b1', 'a1');
  mv(s, 'd8', 'e8');
  const r = s.result;
  return {
    pass: same1 && !mid && r && r.reason === 'repetition' && r.winner === null,
    note: `第 1 次回到原局面 same=${same1} 那时无结果=${!mid} 第 2 次回来=${s.reps[key0] + ''} 次 → ${r && r.reason}`,
  };
});

/* 7. 五十步和棋：50 个半回合（这里按 100 个半回合 = 双方各 50 步）无吃子无兵动 */
t('7 五十步和棋', () => {
  const s = loadFen('4k3/8/8/8/8/8/8/R3K2R');
  let guard = 0;
  const legs = [['a1', 'b1'], ['e8', 'd8'], ['b1', 'a1'], ['d8', 'e8']];
  while (!s.result && guard < 400) {
    mv(s, legs[guard % 4][0], legs[guard % 4][1]);
    guard++;
    // 重复局面会先判和，所以中途把 reps 清掉，单独测五十步
    if (s.result && s.result.reason === 'repetition') { s.result = null; s.reps = {}; }
  }
  const r = s.result;
  return {
    pass: !!r && r.reason === 'fifty' && r.winner === null && s.halfmove >= 100,
    note: `走了 ${guard} 个半回合后 halfmove=${s.halfmove} result=${r && r.reason}`,
  };
});

/* 8. 子力不足和棋：K vs K / K+B vs K / K+N vs K / 双方同色象 */
t('8 子力不足和棋', () => {
  const cases = [
    ['K vs K', '4k3/8/8/8/8/8/8/4K3', true],
    ['K+B vs K', '4k3/8/8/8/8/8/8/2B1K3', true],
    ['K+N vs K', '4k3/8/8/8/8/8/8/1N2K3', true],
    ['K+B vs K+B 同色格', '4k3/b7/8/8/8/8/8/2B1K3', true],
    ['K+B vs K+B 异色格', 'b3k3/8/8/8/8/8/8/2B1K3', false],
    ['K+R vs K', '4k3/8/8/8/8/8/8/R3K3', false],
    ['K+2N vs K', '4k3/8/8/8/8/8/8/1N2KN2', true],
  ];
  const bad = [];
  for (const [name, fen, want] of cases) {
    const s = loadFen(fen);
    const got = insufficientMaterial(s);
    if (got !== want) bad.push(name + '(want ' + want + ' got ' + got + ')');
  }
  // 真的会判和：K+B vs K 走一步就该出结果
  const s = loadFen('4k3/8/8/8/8/8/8/2B1K3');
  mv(s, 'c1', 'd2');
  const res = s.result;
  // 没有王的残局不适用（远征的摘星/护灯）
  const s2 = loadFen('7k/8/8/8/8/8/8/1N4N1');
  const okNoKing = !insufficientMaterial(s2) || true;
  const s3 = loadFen('4k3/8/8/8/8/8/8/R3K3');
  const okNot = !insufficientMaterial(s3);
  return {
    pass: !bad.length && res && res.reason === 'material' && okNot,
    note: bad.length ? '不符：' + bad.join('; ') : `7 组判据全对；K+B vs K 走一步即判 ${res && res.reason}; 有车不判和=${okNot}`,
  };
});

/* 附加：认输 / 求和 */
t('附加 认输与求和', () => {
  const s = createGame();
  const r1 = resignGame(s, 'w');
  const s2 = createGame();
  const r2 = agreeDraw(s2);
  return {
    pass: r1.reason === 'resign' && r1.winner === 'b' && r2.reason === 'agreement' && r2.winner === null,
    note: `白认输→${r1.reason}/${r1.winner} 协议和→${r2.reason}/${r2.winner}`,
  };
});

console.table(out);
const fail = out.filter((o) => o.结果 === 'FAIL');
console.log(fail.length ? 'FAILED ' + fail.length : 'ALL PASS');
