/* ============================================================
   星轨远征：把「下棋」变成达成目标的手段
   - 每一夜不是一个标准开局，而是一个残局 + 一个目标
   - 目标会改写「什么是有用的走法」：摘星、护灯、限步将死、守夜
   - 夜与夜之间挑一张星象：改写规则，越往后越离谱
   ============================================================ */
import {
  loadFen, rankOf, initialOffset, TEMPO, legalMoves, inCheck,
} from './rules.js';

/* 文案：每种语言一份，缺省回落英文 */
export const tx = (v, lang) => (typeof v === 'string' ? v : (v[lang] || v.en || ''));

const N = (en, zh, zhTW, ja, ko, es, fr, de, pt, ru) => ({ en, zh, 'zh-TW': zhTW, ja, ko, es, fr, de, pt, ru });

/* ---------- 星象（夜与夜之间的规则改写） ---------- */
export const BOONS = [
  {
    id: 'comet',
    icon: '✦',
    name: N('Comet Tail', '彗尾', '彗尾', '彗星の尾', '혜성의 꼬리', 'Cola de cometa', 'Queue de comète', 'Kometenschweif', 'Cauda de cometa', 'Хвост кометы'),
    desc: N(
      'Every capture pulls the rest of your army 1.5 forward.',
      '每次吃子，己方其余棋子行动值 −1.5。',
      '每次吃子，己方其餘棋子行動值 −1.5。',
      '駒を取るたび、味方全体の行動値が1.5進む。',
      '기물을 잡을 때마다 아군 전체 행동값이 1.5 당겨진다.',
      'Cada captura adelanta 1.5 a todo tu ejército.',
      'Chaque prise avance de 1,5 le reste de votre armée.',
      'Jeder Schlag zieht deine übrige Armee um 1,5 nach vorn.',
      'Cada captura adianta 1,5 o resto do seu exército.',
      'Каждый размен приближает остальную армию на 1,5.',
    ),
    tagKey: 'tagPassive',
    apply: (m) => { m.comet = true; },
  },
  {
    id: 'longnight',
    icon: '☾',
    name: N('Long Night', '长夜', '長夜', '長い夜', '긴 밤', 'Noche larga', 'Longue nuit', 'Lange Nacht', 'Noite longa', 'Долгая ночь'),
    desc: N(
      'Every enemy piece recovers one action value slower for the rest of the night.',
      '敌方的每枚棋子行动值恢复都慢 1 点——这一夜一直有效。',
      '敵方全體回氣 +1。',
      '敵の全駒の行動値回復が1遅くなる。',
      '적 전체의 행동값 회복이 1 느려진다.',
      'Las piezas enemigas recuperan 1 más lento.',
      'Les pièces ennemies récupèrent 1 plus lentement.',
      'Gegnerische Figuren erholen sich um 1 langsamer.',
      'As peças inimigas recuperam 1 mais devagar.',
      'Вражеские фигуры восстанавливаются на 1 медленнее.',
    ),
    tagKey: 'tagPassive',
    apply: (m) => { m.enemyTempo = (m.enemyTempo || 0) + 1; },
  },
  {
    id: 'swirl',
    icon: '≈',
    name: N('Swirl', '回旋', '迴旋', '渦巻き', '소용돌이', 'Remolino', 'Tourbillon', 'Wirbel', 'Redemoinho', 'Вихрь'),
    desc: N(
      'Your pawns may step sideways, one square, without capturing.',
      '你的兵可以横移一格（不吃子）。',
      '你的兵可以橫移一格（不吃子）。',
      '味方のポーンは横に1マス動ける（駒は取れない）。',
      '아군 폰은 옆으로 한 칸 이동할 수 있다(잡기 불가).',
      'Tus peones pueden avanzar de lado sin capturar.',
      'Vos pions peuvent se déplacer latéralement sans capturer.',
      'Deine Bauern dürfen seitwärts ziehen, ohne zu schlagen.',
      'Seus peões podem andar de lado sem capturar.',
      'Ваши пешки могут ходить вбок без взятия.',
    ),
    tagKey: 'tagNoStack',
    apply: (m) => { m.widePawn = true; },
  },
  {
    id: 'swift',
    icon: '»',
    name: N('Swift Hoof', '疾蹄', '疾蹄', '疾蹄', '질주', 'Casco veloz', 'Sabot vif', 'Schneller Huf', 'Casco veloz', 'Быстрый скок'),
    desc: N(
      'Your knights come back two action values sooner, for the rest of the night.',
      '你的马行动值恢复快 2 点——这一夜一直有效。',
      '你的馬回氣 −2。',
      '味方のナイトの行動値回復が2速くなる。',
      '아군 나이트의 행동값 회복이 2 빨라진다.',
      'Tus caballos vuelven 2 más rápido.',
      'Vos cavaliers reviennent 2 plus vite.',
      'Deine Springer erholen sich 2 schneller.',
      'Seus cavalos voltam 2 mais rápido.',
      'Ваши кони возвращаются на 2 раньше.',
    ),
    tagKey: 'tagPassive',
    apply: (m) => { m.swiftKnight = true; },
  },
  {
    id: 'borrow',
    icon: '«',
    name: N('Borrow Time', '借时', '借時', '時を借りる', '시간 빌리기', 'Pedir tiempo', 'Emprunt de temps', 'Zeit leihen', 'Pedir tempo', 'Занять время'),
    desc: N(
      'Once per night: press it and your whole army moves 4 action values forward at once.',
      '每夜一次：按一下，己方全体立刻前进 4 行动值。',
      '每夜一次：己方全體行動值 −4。',
      '夜に一度：味方全体の行動値が4進む。',
      '밤마다 1회: 아군 전체 행동값 −4.',
      'Una vez por noche: tu ejército avanza 4.',
      'Une fois par nuit : votre armée avance de 4.',
      'Einmal pro Nacht: deine Armee rückt um 4 vor.',
      'Uma vez por noite: seu exército avança 4.',
      'Раз за ночь: армия сдвигается на 4.',
    ),
    tagKey: 'tagOnce',
    charge: 'borrow',
  },
  {
    id: 'still',
    icon: '❄',
    name: N('Stillness', '静滞', '靜滯', '静寂', '정지', 'Quietud', 'Immobilité', 'Stille', 'Quietude', 'Тишина'),
    desc: N(
      'Once per night: press it and every enemy piece is held back 5 action values.',
      '每夜一次：按一下，敌方全体立刻后退 5 行动值。',
      '每夜一次：敵方全體行動值 +5。',
      '夜に一度：敵全体の行動値が5遅れる。',
      '밤마다 1회: 적 전체 행동값 +5.',
      'Una vez por noche: todo el enemigo retrocede 5.',
      'Une fois par nuit : tout l’ennemi recule de 5.',
      'Einmal pro Nacht: alle Gegner werden um 5 zurückgehalten.',
      'Uma vez por noite: todo o inimigo recua 5.',
      'Раз за ночь: все враги отстают на 5.',
    ),
    tagKey: 'tagOnce',
    charge: 'still',
  },
];

/* ---------- 关卡 ---------- */
/* sq：file + rank*8，rank 0 = 白方底线 */
const S = (name) => 'abcdefgh'.indexOf(name[0]) + (+name[1] - 1) * 8;

export const NIGHTS = [
  {
    id: 'gather',
    name: N('Gathering', '摘星', '摘星', '星集め', '별 모으기', 'Recoger', 'Cueillette', 'Sternenlese', 'Colheita', 'Сбор звёзд'),
    brief: N(
      'No kings, no checkmate — three stars, two of them to win. Any piece that steps on a star takes it. Black is racing you for the same three.',
      '这局没有王，也没有将死：三颗星，先摘到两颗的人赢。任何棋子走上去就算摘到；黑方也在抢同样这三颗。',
      '這局沒有王，也沒有將死：三顆星，先摘到兩顆的人贏。任何棋子走上去就算摘到；黑方也在搶同樣這三顆。',
      '王も詰みもなし。星は三つ、二つ取れば勝ち。駒を乗せれば獲得、黒も同じ星を狙う。',
      '왕도 체크메이트도 없다. 별 셋 중 둘을 먼저 가져가면 승리. 흑도 같은 별을 노린다.',
      'Sin reyes ni mate: tres estrellas, dos para ganar. Cualquier pieza que pise una la toma.',
      'Ni rois ni mat : trois étoiles, deux pour gagner. Toute pièce qui en foule une la prend.',
      'Keine Könige, kein Matt: drei Sterne, zwei zum Sieg. Jede Figur, die auf einen tritt, nimmt ihn.',
      'Sem reis nem mate: três estrelas, duas para vencer. Qualquer peça que pise em uma a toma.',
      'Без королей и мата: три звезды, две — победа. Любая фигура, вставшая на звезду, забирает её.',
    ),
    fen: '1n4n1/4p2p/8/8/8/8/P3P2P/1N4N1',
    // 三颗星都摆在「第一步就能踩到」的位置：e3 是 e2 兵向前一步，
    // c3 / f3 是两只马的第一步。教学夜不该考走位，只该教「什么算摘到星」。
    obj: { type: 'gather', stars: [S('c3'), S('f3'), S('e3')], target: 2 },
    ai: 1,
    bDelay: 3.5,   // 黑方起手多等 3.5 行动值，先把这一夜让给玩家学
  },
  {
    id: 'lantern',
    name: N('The Lantern', '护灯', '護燈', '提灯', '등불', 'La linterna', 'La lanterne', 'Die Laterne', 'A lanterna', 'Фонарь'),
    brief: N(
      'Walk the lantern pawn to the far rank. No kings here either — if the lantern falls, the night goes out. Black will hunt it with everything.',
      '把提灯兵送到对面底线。这局同样没有王——提灯被吃，这一夜就灭了，黑方会全力追杀它。',
      '把提燈兵送到對面底線。這局同樣沒有王——提燈被吃，這一夜就滅了，黑方會全力追殺它。',
      '提灯のポーンを最奥の段へ。王はいない。提灯が落ちれば夜は終わる。',
      '등불 폰을 반대편 끝까지. 왕은 없다. 등불이 잡히면 밤이 꺼진다.',
      'Lleva el peón linterna a la última fila. Sin reyes: si cae la linterna, se apaga la noche.',
      'Menez le pion lanterne au bout. Sans rois : si la lanterne tombe, la nuit s’éteint.',
      'Bringe den Laternenbauern ans Ende. Ohne Könige: fällt die Laterne, erlischt die Nacht.',
      'Leve o peão lanterna até o fim. Sem reis: se a lanterna cair, a noite apaga.',
      'Проведите пешку-фонарь до конца. Королей нет: если фонарь падёт, ночь погаснет.',
    ),
    fen: '7r/1p5p/2n5/8/P7/8/6PP/R1BQ3R',
    obj: { type: 'escort', lantern: 'a4', target: 1 },
    ai: 1,
    bDelay: 1.5,   // 黑方起手等一下，先让玩家看懂「提灯能被咬」；2 太松（模拟 93% 胜率）
  },
  {
    id: 'hunt',
    name: N('The Hunt', '猎后', '獵后', '女王狩り', '여왕 사냥', 'La caza', 'La chasse', 'Die Jagd', 'A caçada', 'Охота'),
    brief: N(
      'The black queen is the only thing that ends this night. Take her within 15 of your actions — she will be hunting your king meanwhile.',
      '这一夜只认一件事：吃掉黑后。在 15 次己方行动之内拿下她——她同时也在追杀你的王。',
      '這一夜只認一件事：吃掉黑后。在 15 次己方行動之內拿下她——她同時也在追殺你的王。',
      'この夜の的は黒のクイーンだけ。自分の手番15回以内に取れ。彼女も王を狙っている。',
      '이 밤의 목표는 흑 퀸 하나. 내 행동 15회 안에 잡아라. 그녀도 왕을 노린다.',
      'La dama negra es lo único que termina esta noche. Tómala en 15 acciones tuyas.',
      'La dame noire est la seule fin de cette nuit. Prenez-la en 15 actions.',
      'Die schwarze Dame beendet diese Nacht. Nimm sie in 15 deiner Aktionen.',
      'A dama negra é o único fim desta noite. Tome-a em 15 ações suas.',
      'Чёрный ферзь — единственный исход этой ночи. Возьмите его за 15 действий.',
    ),
    // c3 的白马是「猎人」的支点：它不直接咬 e6 的后，但一步就能跳到 d5/e4 封住后的退路。
    // 没有它时，玩家只剩车象两枚长子，后几乎无法被围住（模拟胜率 25%）。
    fen: '2r3k1/3p2p1/2n1q3/1B6/8/2N5/5PPP/3R2K1',
    obj: { type: 'hunt', target: 'q', limitMine: 15 },
    ai: 2,
  },
  {
    id: 'hold',
    name: N('Night Watch', '守夜', '守夜', '夜番', '야간 경계', 'Guardia nocturna', 'Veille', 'Nachtwache', 'Vigília', 'Ночной дозор'),
    brief: N(
      'Survive until the action value reaches 34. You are outgunned — trading pieces is not a loss here, it buys the night.',
      '撑到行动值 34。你的子力明显吃亏——在这里换子不是亏，那是在买夜。',
      '撐到行動值 34。你的子力明顯吃虧——在這裡換子不是虧，那是在買夜。',
      '行動値34まで耐えろ。駒損は敗北ではない、夜を買うことだ。',
      '행동값 34까지 버텨라. 기물 교환은 손해가 아니라 밤을 사는 것.',
      'Aguanta hasta el valor 34. Vas corto de material: cambiar piezas compra la noche.',
      'Tenez jusqu’à 34. Vous êtes en infériorité : échanger achète la nuit.',
      'Überlebe bis Aktionswert 34. Du bist unterlegen — Tauschen kauft die Nacht.',
      'Sobreviva até o valor 34. Você está em desvantagem: trocar compra a noite.',
      'Продержитесь до 34. Вы слабее — размены покупают ночь.',
    ),
    fen: 'q4rk1/2r2ppp/2n5/8/8/8/2BP1PPP/R3K2R',
    obj: { type: 'hold', target: 34, spawnEvery: 8 },
    ai: 3,
  },
  {
    id: 'eclipse',
    name: N('Eclipse', '月蚀', '月蝕', '月蝕', '월식', 'Eclipse', 'Éclipse', 'Finsternis', 'Eclipse', 'Затмение'),
    brief: N(
      'The black court keeps coming back: a fallen servant returns every 8 action values. Mate the king within 20 of your actions, before the night swallows the board.',
      '黑王的宫廷会不断回来：每隔 8 个行动值，就有一枚倒下的敌子复活。在 20 次己方行动之内将死它，趁夜还没吞掉棋盘。',
      '黑王的宮廷會不斷回來：每隔 8 個行動值，就有一枚倒下的敵子復活。在 20 次己方行動之內將死它，趁夜還沒吞掉棋盤。',
      '黒の廷臣は何度でも戻る。行動値8ごとに倒れた駒が蘇る。自分の手番20回以内に詰ませ。',
      '흑의 신하들은 계속 돌아온다. 행동값 8마다 쓰러진 기물이 되살아난다. 내 행동 20회 안에 체크메이트.',
      'La corte negra vuelve: cada 8 valores, un siervo caído regresa. Da mate en 20 acciones.',
      'La cour noire revient : tous les 8 points, un serviteur tombé se relève. Matez en 20 actions.',
      'Der schwarze Hof kehrt zurück: alle 8 Aktionswerte steht ein Gefallener auf. Matt in 20 Aktionen.',
      'A corte negra volta: a cada 8 valores, um servo caído retorna. Dê mate em 20 ações.',
      'Чёрный двор возвращается: каждые 8 единиц действий павший встаёт снова. Мат за 20 действий.',
    ),
    fen: 'r1b1k2r/2pp2pp/2n5/8/4P3/8/3Q1PPP/R3K2R',
    obj: { type: 'mate', limitMine: 20, respawnEvery: 8 },
    ai: 3,
  },
];

/* ---------- 远征状态 ---------- */
export function createRun() {
  return { night: 0, boons: [], cleared: 0, charges: {}, best: 0 };
}

export function nightSpec(index) {
  return NIGHTS[Math.max(0, Math.min(NIGHTS.length - 1, index))];
}

export function applyBoons(run) {
  const mods = {};
  for (const id of run.boons) {
    const b = BOONS.find((x) => x.id === id);
    if (b && b.apply) b.apply(mods);
  }
  return mods;
}

/* 建一个夜晚的局面：残局 + 目标 + 行动值起手 + 星象 */
export function buildNight(run, index) {
  const spec = nightSpec(index);
  const st = loadFen(spec.fen);
  st.obj = JSON.parse(JSON.stringify(spec.obj));
  if (Array.isArray(st.obj.stars)) {
    st.obj.stars = st.obj.stars.map((sq) => (typeof sq === 'number' ? { sq, by: null } : sq));
  }
  st.mods = applyBoons(run);

  if (st.obj.type === 'hunt') {
    const prey = st.pieces.find((p) => p.color === 'b' && p.type === st.obj.target);
    if (prey) {
      st.obj.preyId = prey.id;
      prey.prey = true;
    }
  }
  if (st.obj.type === 'escort') {
    const lamp = st.board[S(st.obj.lantern)];
    if (lamp) {
      st.obj.lantern = lamp.id;
      lamp.lantern = true;
    }
  }
  // 难度只改对手强度（见 app 的 AI profile），不改关卡数字：
  // 夜卡里写的「14 次行动」就必须真的是 14 次。
  if (st.obj.respawnEvery) st.obj.nextRespawn = st.obj.respawnEvery;

  // 起手行动值：兵先、重子后，同色内按列错开
  for (const p of st.pieces) {
    p.nextAt = initialOffset(p) + (p.sq & 7) * 0.22;
    if (p.color === 'w') p.nextAt -= 1.2; // 玩家先手
    if (p.color === 'b' && spec.bDelay) p.nextAt += spec.bDelay;
  }
  st.now = 0;

  for (const key of ['borrow', 'still']) {
    const has = run.boons.some((id) => id === key);
    if (has) run.charges[key] = 1;
  }
  return { state: st, spec, mods: st.mods };
}

/* 有些关卡没有王：这时「无子可动」不算和棋，只是僵住 */
export function ignoresStalemate(spec) {
  const t = spec && spec.obj && spec.obj.type;
  return t === 'gather' || t === 'escort';
}

/* 目标判定：返回 null（继续）或 {win, why} */
export function checkObjective(state, spec) {
  const obj = state.obj;
  if (!obj) return state.result ? { win: state.result.winner === 'w', why: 'mate' } : null;

  if (obj.type === 'gather') {
    const mine = obj.stars.filter((x) => x.by === 'w').length;
    const theirs = obj.stars.filter((x) => x.by === 'b').length;
    if (mine >= obj.target) return { win: true, why: 'stars' };
    if (theirs >= obj.target) return { win: false, why: 'stars' };
    if (obj.stars.every((x) => x.by != null)) return { win: mine > theirs, why: 'stars' };
  }
  if (obj.type === 'escort') {
    const lamp = state.pieces.find((p) => p.id === obj.lantern);
    if (!lamp || !lamp.alive) return { win: false, why: 'lantern' };
    if (rankOf(lamp.sq) === 7) return { win: true, why: 'lantern' };
  }
  if (obj.type === 'hunt') {
    const prey = state.pieces.find((p) => p.id === obj.preyId);
    if (!prey || !prey.alive) return { win: true, why: 'hunt' };
  }
  if (obj.type === 'hold') {
    if (state.now >= obj.target) return { win: true, why: 'dawn' };
  }
  if (obj.limitMine && state.mine > obj.limitMine) return { win: false, why: 'limit' };

  if (state.result) {
    if (state.result.reason === 'mate') return { win: state.result.winner === 'w', why: 'mate' };
    if (state.result.reason === 'stale') return { win: false, why: 'stale' };
    return { win: false, why: 'stale' };
  }
  return null;
}

/* 目标进度（给 HUD 用） */
export function objectiveProgress(state, spec) {
  const obj = state.obj;
  if (!obj) return null;
  if (obj.type === 'gather') {
    return {
      kind: 'pips',
      mine: obj.stars.filter((x) => x.by === 'w').length,
      theirs: obj.stars.filter((x) => x.by === 'b').length,
      total: obj.target,
    };
  }
  if (obj.type === 'escort') {
    const lamp = state.pieces.find((p) => p.id === obj.lantern);
    const r = lamp && lamp.alive ? rankOf(lamp.sq) : 0;
    return { kind: 'bar', value: r / 7, label: r + '/7' };
  }
  if (obj.type === 'hold') {
    return {
      kind: 'bar',
      value: Math.min(1, state.now / obj.target),
      label: Math.floor(state.now) + '/' + obj.target,
    };
  }
  if (obj.type === 'hunt') {
    const left = Math.max(0, (obj.limitMine || 0) - (state.mine || 0));
    return { kind: 'bar', value: 1 - left / (obj.limitMine || 1), label: left + '/' + obj.limitMine };
  }
  if (obj.type === 'mate') {
    const left = Math.max(0, (obj.limitMine || 0) - (state.mine || 0));
    return { kind: 'bar', value: 1 - left / (obj.limitMine || 1), label: left + '/' + obj.limitMine };
  }
  return null;
}

/* 夜里「敌人不断回来」的两种形态：
   月蚀 —— 复活一枚倒下的敌子；守夜 —— 每隔一段行动值多出一枚黑兵 */
export function tickRespawn(state, spec) {
  const obj = state.obj;
  if (!obj) return null;
  if (obj.respawnEvery) {
    if (state.now < (obj.nextRespawn || obj.respawnEvery)) return null;
    obj.nextRespawn = state.now + obj.respawnEvery;
    const dead = state.pieces.filter((p) => !p.alive && p.color === 'b' && p.type !== 'k');
    if (!dead.length) return null;
    const back = dead[(Math.random() * dead.length) | 0];
    const home = back.home != null ? back.home : back.sq;
    if (state.board[home]) return null;
    back.alive = true;
    back.sq = home;
    back.nextAt = state.now + 3;
    state.board[home] = back;
    return back;
  }
  if (obj.spawnEvery) {
    if (state.now < (obj.nextSpawn || obj.spawnEvery)) return null;
    obj.nextSpawn = state.now + obj.spawnEvery;
    const free = [];
    for (let r = 4; r <= 6; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = r * 8 + f;
        if (!state.board[sq]) free.push(sq);
      }
    }
    if (!free.length) return null;
    const sq = free[(Math.random() * free.length) | 0];
    const pawn = {
      id: 9000 + (state.pieces.length + 1) * 7 + (sq & 7),
      type: 'p', color: 'b', sq, alive: true, moved: true,
      nextAt: state.now + 2.5, home: sq,
    };
    state.pieces.push(pawn);
    state.board[sq] = pawn;
    return pawn;
  }
  return null;
}

/* 记录敌子的出生格，供复活用（buildNight 之后调用） */
export function rememberHomes(state) {
  for (const p of state.pieces) p.home = p.sq;
}

/* 谁该动了：把时间推进到最早的行动值（纯逻辑，AI 与 UI 共用） */
export function nextTurn(state) {
  const alive = state.pieces.filter((p) => p.alive);
  for (let guard = 0; guard < 200; guard++) {
    let t = Infinity;
    for (const p of alive) if (p.alive && p.nextAt < t) t = p.nextAt;
    if (t === Infinity) return null;
    if (t > state.now) state.now = t;
    for (const c of ['w', 'b']) {
      const ready = alive.filter((p) => p.alive && p.color === c && p.nextAt <= state.now + 1e-6);
      if (!ready.length) continue;
      const usable = usableFor(state, c, ready);
      if (usable.length) return { color: c, usable };
      for (const p of ready) p.nextAt = state.now + stallWait(state, ready);
    }
  }
  return null;
}

function stallWait(state, list) {
  let cheapest = 5;
  for (const p of list) cheapest = Math.min(cheapest, TEMPO[p.type] || 5);
  return Math.max(2.5, cheapest * 0.6);
}

export function usableFor(state, color, ready) {
  const checked = inCheck(state, color);
  const pool = checked ? state.pieces.filter((p) => p.alive && p.color === color) : ready;
  return pool.filter((p) => p.alive && legalMoves(state, p).length > 0);
}

/* ---------- 输赢原因（结算卡必须说清楚为什么结束） ---------- */
export const WHY = {
  stars: N(
    'Black gathered two stars before you did.',
    '黑方先摘到两颗星，这一夜就结束了。',
    '黑方先摘到兩顆星，這一夜就結束了。',
    '黒が先に星を二つ集めた。',
    '흑이 먼저 별 둘을 모았다.',
    'Las negras reunieron dos estrellas antes que tú.',
    'Les noirs ont réuni deux étoiles avant vous.',
    'Schwarz sammelte zuerst zwei Sterne.',
    'As negras juntaram duas estrelas antes de você.',
    'Чёрные собрали две звезды раньше вас.',
  ),
  lantern: N(
    'The lantern pawn was captured — the night went out.',
    '提灯兵被吃掉了，这一夜就灭了。',
    '提燈兵被吃掉了，這一夜就滅了。',
    '提灯のポーンが取られ、夜が消えた。',
    '등불 폰이 잡혀 밤이 꺼졌다.',
    'Capturaron el peón farol y la noche se apagó.',
    'Le pion lanterne a été pris — la nuit s\'est éteinte.',
    'Der Laternenbauer wurde geschlagen — die Nacht erlosch.',
    'O peão lanterna foi capturado — a noite apagou.',
    'Фонарного пешку взяли — ночь погасла.',
  ),
  limit: N(
    'You used up every action this night allowed.',
    '这一夜给你的行动次数用完了。',
    '這一夜給你的行動次數用完了。',
    'この夜に許された手数を使い切った。',
    '이 밤에 주어진 행동을 모두 썼다.',
    'Agotaste las acciones de esta noche.',
    'Vous avez épuisé les actions de cette nuit.',
    'Du hast alle Aktionen dieser Nacht verbraucht.',
    'Você gastou todas as ações desta noite.',
    'Вы исчерпали все действия этой ночи.',
  ),
  stale: N(
    'No piece could move — the night froze over.',
    '没有棋子能动了，这一夜冻住了。',
    '沒有棋子能動了，這一夜凍住了。',
    '動ける駒がなくなり、夜が凍りついた。',
    '움직일 기물이 없어 밤이 얼어붙었다.',
    'Ninguna pieza podía moverse.',
    'Plus aucune pièce ne pouvait bouger.',
    'Keine Figur konnte mehr ziehen.',
    'Nenhuma peça podia se mover.',
    'Ни одна фигура не могла ходить.',
  ),
  mate: N(
    'Your king was checkmated.',
    '你的王被将死了。',
    '你的王被將死了。',
    'あなたのキングが詰まされた。',
    '당신의 킹이 체크메이트되었다.',
    'Tu rey recibió jaque mate.',
    'Votre roi a été maté.',
    'Dein König wurde matt gesetzt.',
    'Seu rei levou xeque-mate.',
    'Ваш король получил мат.',
  ),
  dawn: N(
    'Dawn came — but not with you standing.',
    '天亮了，但棋盘已经交出去了。',
    '天亮了，但棋盤已經交出去了。',
    '夜は明けたが、盤は渡した。',
    '새벽이 왔지만, 판은 넘겨주었다.',
    'Amaneció, pero el tablero ya no era tuyo.',
    'L\'aube s\'est levée, mais le plateau était perdu.',
    'Der Morgen kam — doch das Brett war verloren.',
    'Amanheceu, mas o tabuleiro já era deles.',
    'Рассвет пришёл — но доска была уже не ваша.',
  ),
  hunt: N(
    'The black queen is gone — the hunt is over.',
    '黑后已经倒下，这一夜的追猎结束了。',
    '黑后已經倒下，這一夜的追獵結束了。',
    '黒のクイーンが倒れ、狩りは終わった。',
    '흑의 퀸이 쓰러져 사냥이 끝났다.',
    'La dama negra ha caído: la cacería terminó.',
    'La dame noire est tombée — la chasse est finie.',
    'Die schwarze Dame ist gefallen – die Jagd ist vorbei.',
    'A dama negra caiu — a caçada acabou.',
    'Чёрная королева пала — охота окончена.',
  ),
  resign: N(
    'You resigned — the night is handed over.',
    '你认输了，这一夜交了出去。',
    '你認輸了，這一夜交了出去。',
    '投了。この夜は明け渡した。',
    '기권했다. 이 밤은 넘겨주었다.',
    'Abandonaste: la noche queda cedida.',
    'Vous avez abandonné : la nuit est cédée.',
    'Du hast aufgegeben – die Nacht ist abgegeben.',
    'Você desistiu: a noite foi entregue.',
    'Вы сдались — ночь отдана.',
  ),
};

export const whyText = (why, lang) => (WHY[why] ? tx(WHY[why], lang) : '');

export { S as sqOf, TEMPO };
