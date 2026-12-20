/* ============================================================
   2D 界面层：首页 / 演示 / 对局 HUD / 结算 / 弹层 / 10 语字典
   全部文案走 t()，不保留硬编码字符串
   ============================================================ */
const GOLD = '#e8c57a';
const CREAM = '#f4e8cd';
const TEAL = '#7ff0d8';
const DIM = 'rgba(244,232,205,0.62)';

export const LANGS = [
  { id: 'en', name: 'English' },
  { id: 'zh', name: '简体中文' },
  { id: 'zh-TW', name: '繁體中文' },
  { id: 'ja', name: '日本語' },
  { id: 'ko', name: '한국어' },
  { id: 'es', name: 'Español' },
  { id: 'fr', name: 'Français' },
  { id: 'de', name: 'Deutsch' },
  { id: 'pt', name: 'Português' },
  { id: 'ru', name: 'Русский' },
];

const L = {
  en: {
    kicker: 'STARRY NIGHT · CHESS',
    title: 'Starry Chess',
    sub: 'Action order · 3D chess',
    start: 'Play',
    how: 'How to play',
    note: 'Open source · MIT',
    demo: 'No turns — every piece has its own moment to act.',
    demoHint: 'Press Start to play',
    yourTurn: 'Your move',
    blackTurn: 'Black is thinking',
    pick: 'Tap a lit piece, then a lit square',
    canMove: 'ready',
    check: 'Check',
    order: 'Action order',
    moves: 'moves',
    captured: 'taken',
    win: 'Win',
    lose: 'Loss',
    draw: 'Draw',
    again: 'Play again',
    home: 'Home',
    resume: 'Resume',
    restart: 'Restart',
    pause: 'Menu',
    promo: 'Promotion',
    back: 'Back',
    lang: 'Language',
    free: 'Free play',
    nightWord: 'NIGHT',
    goal: 'GOAL',
    begin: 'Enter the night',
    retry: 'Retry this night',
    boonPick: 'Choose a star sign',
    runDone: 'Dawn breaks',
    clearedWord: 'Nights cleared',
    againRun: 'New expedition',
    d0: 'Calm',
    d1: 'Deep night',
    d2: 'Eclipse',
    d0n: 'The opponent slips and misses good moves',
    d1n: 'The opponent plays at this night\'s strength',
    d2n: 'No slips: sharper, and thinks longer',
    diffLine: '{name} · depth {d} · {ms}s · {slip}',
    slip0: 'sometimes misses a good move', slip1: 'solid, this night\'s own strength', slip2: 'no blunders, thinks longest',
    breath: 'The night gives you a beat',
    mate: 'Checkmate',
    stale: 'Stalemate',
    fifty: 'Fifty-move draw',
    resign: 'Resigned',
    names: { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' },
    letters: { p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' },
    rules: [
      'Expedition: five nights, each with its own goal — gather stars, escort the lantern, take the queen, hold out, mate. Between nights you pick a star sign that rewrites one rule.',
      'No turns. Every piece carries its own action value — pawns and knights act often, the queen and king rarely.',
      'After your move the order keeps rolling: quick pieces come back soon, and the opponent may take two actions in a row before the night hands you one back.',
      'Several of your pieces can be ready at once — half the strategy is choosing which one acts now.',
      'A capture pushes the enemy timeline back, so a good strike earns you a free follow-up.',
    ],
    cam: 'Drag to orbit 360° · pinch or scroll to zoom · ⟳ resets the view',
  },
  zh: {
    kicker: '星 月 夜 · 棋',
    title: '星夜弈',
    sub: '行动序 · 三维国际象棋',
    start: '开始对弈',
    how: '玩法',
    note: '开源 · MIT 许可',
    demo: '不是轮流走——每枚棋子都有自己的行动时刻。',
    demoHint: '按「开局」进入对局',
    yourTurn: '该你走子',
    blackTurn: '黑方思考中',
    pick: '点亮棋子 → 点亮落点',
    canMove: '可动',
    check: '将军',
    order: '行动序',
    moves: '步',
    captured: '吃子',
    win: '胜',
    lose: '负',
    draw: '和',
    again: '再来一局',
    home: '回首页',
    resume: '继续',
    restart: '重开',
    pause: '对局菜单',
    promo: '兵的升变',
    back: '返回',
    lang: '语言',
    free: '自由对弈',
    nightWord: '第',
    nightWord2: '夜',
    goal: '目标',
    begin: '入夜',
    retry: '重试本夜',
    boonPick: '选一张星象',
    runDone: '天亮了',
    clearedWord: '通过夜数',
    againRun: '再来一次远征',
    d0: '平静',
    d1: '深夜',
    d2: '月蚀',
    d0n: '对手会漏招，适合先熟悉行动序',
    d1n: '对手按这一夜的强度下',
    d2n: '对手不失误，下手更狠、想得更久',
    diffLine: '{name} · 读 {d} 层 · 每手 {ms}s · {slip}',
    slip0: '偶尔漏掉好手', slip1: '稳，按这一夜的强度下', slip2: '不失误，想得最久',
    breath: '夜替你先抢了一拍',
    mate: '将死',
    stale: '无子可动',
    fifty: '五十步和棋',
    resign: '认输',
    names: { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' },
    letters: { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' },
    rules: [
      '远征：五个夜晚，各有各的目标——摘星、护灯、猎后、守夜、月蚀。每过一夜可选一张星象，改写一条规则。',
      '不是回合制。每枚棋子都有自己的行动值——兵与马动得勤，后与王最慢。',
      '你落子之后，行动序会继续往前滚：动作快的棋子很快又轮到，对手也可能连走两手，然后夜才把一拍还给你。',
      '同一时刻可能有多枚己方棋子就绪，选择让谁先动，本身就是策略。',
      '吃掉对方棋子，会把它全队的时序往后推；一次好手能换回一段连走。',
    ],
    cam: '单指拖动 360° 环绕（可绕到背面）· 双指缩放 · 点右上角 ⟳ 回正',
  },
  'zh-TW': {
    kicker: '星 月 夜 · 棋',
    title: '星夜弈',
    sub: '行動序 · 三維西洋棋',
    start: '開始對弈',
    how: '玩法',
    note: '開源 · MIT 授權',
    demo: '不是輪流走——每枚棋子都有自己的行動時刻。',
    demoHint: '按「開局」進入對局',
    yourTurn: '輪到你了',
    blackTurn: '黑方思考中',
    pick: '點亮棋子 → 點亮落點',
    canMove: '可動',
    check: '將軍',
    order: '行動序',
    moves: '步',
    captured: '吃子',
    win: '勝',
    lose: '負',
    draw: '和',
    again: '再來一局',
    home: '回主頁',
    resume: '繼續',
    restart: '重新開始',
    pause: '對局選單',
    promo: '兵的升變',
    back: '返回',
    lang: '語言',
    free: '自由對弈',
    nightWord: '第',
    nightWord2: '夜',
    goal: '目標',
    begin: '入夜',
    retry: '重試本夜',
    boonPick: '選一張星象',
    runDone: '天亮了',
    clearedWord: '通過夜數',
    againRun: '再來一次遠征',
    d0: '平靜',
    d1: '深夜',
    d2: '月蝕',
    d0n: '對手會漏招，適合先熟悉行動序',
    d1n: '對手按這一夜的強度下',
    d2n: '對手不失誤，下手更狠、想得更久',
    diffLine: '{name} · 讀 {d} 層 · 每手 {ms}s · {slip}',
    slip0: '偶爾漏掉好手', slip1: '穩，按這一夜的強度下', slip2: '不失誤，想得最久',
    breath: '夜替你先搶了一拍',
    mate: '將死',
    stale: '無子可動',
    fifty: '五十步和棋',
    resign: '認輸',
    names: { p: '兵', n: '馬', b: '象', r: '車', q: '后', k: '王' },
    letters: { p: '兵', n: '馬', b: '象', r: '車', q: '后', k: '王' },
    rules: [
      '遠征：五個夜晚，各有各的目標——摘星、護燈、獵后、守夜、月蝕。每過一夜可選一張星象，改寫一條規則。',
      '不是回合制。每枚棋子都有自己的行動值——兵與馬動得勤，后與王最慢。',
      '你落子之後，行動序會繼續往前滾：動作快的棋子很快又輪到，對手也可能連走兩手，然後夜才把一拍還給你。',
      '同一時刻可能有多枚己方棋子就緒，選擇讓誰先動，本身就是策略。',
      '擊破對方棋子會把它全隊的時序往後推，一次好刀能換來一段連走。',
    ],
    cam: '單指拖動旋轉 · 雙指縮放 · 點右上角 ⟳ 回正',
  },
  ja: {
    kicker: '星 月 夜 · チェス',
    title: '星夜チェス',
    sub: 'アクションオーダー · 3Dチェス',
    start: '対局開始',
    how: '遊び方',
    note: 'オープンソース · MIT',
    demo: '手番制ではありません。どの駒にも、それぞれの行動の時があります。',
    demoHint: '「開始」で対局へ',
    yourTurn: 'あなたの番です',
    blackTurn: '黒が考えています',
    pick: '光った駒 → 光ったマス',
    canMove: '行動可',
    check: '王手',
    order: '行動順',
    moves: '手',
    captured: '取った駒',
    win: '勝ち',
    lose: '負け',
    draw: '引き分け',
    again: 'もう一局',
    home: 'ホーム',
    resume: '再開',
    restart: 'やり直す',
    pause: 'メニュー',
    promo: 'プロモーション',
    back: '戻る',
    lang: '言語',
    free: 'フリー対局',
    nightWord: '',
    nightWord2: '夜目',
    goal: '目的',
    begin: '夜に入る',
    retry: 'この夜をやり直す',
    boonPick: '星象を一枚選ぶ',
    runDone: '夜明け',
    clearedWord: 'クリアした夜',
    againRun: '新しい遠征',
    d0: '静夜',
    d1: '深い夜',
    d2: '月蝕',
    d0n: '對手會漏招，適合先熟悉行動序',
    d1n: '對手按這一夜的強度下',
    d2n: '對手不失誤，下手更狠、想得更久',
    diffLine: '{name} · 深さ {d} · {ms}秒 · {slip}',
    slip0: '好手を逃すことがある', slip1: 'この夜どおりの強さ', slip2: 'ミスなし、最も長く読む',
    breath: '夜替你先搶了一拍',
    mate: 'チェックメイト',
    stale: 'ステイルメイト',
    fifty: '50手ルールによる引き分け',
    resign: '投了',
    names: { p: 'ポーン', n: 'ナイト', b: 'ビショップ', r: 'ルーク', q: 'クイーン', k: 'キング' },
    letters: { p: '兵', n: '馬', b: '象', r: '車', q: '后', k: '王' },
    rules: [
      '遠征：五つの夜、それぞれ別の目的——星集め、提灯護送、クイーン捕獲、夜明かし、詰み。夜ごとに星象を一枚選び、ルールを書き換える。',
      '手番制ではありません。駒ごとに行動値があり、ポーンやナイトは頻繁に、クイーンやキングは滅多に動けません。',
      '指した後も行動順は進み続けます。素早い駒はすぐ戻り、相手が二手続けて動くこともあります。',
      '同時に複数の駒が行動可能なことも。どれを動かすかが勝負どころです。',
      '相手の駒を取ると、相手の時計がまとめて遅れます。決め手のあとにもう一手指せます。',
    ],
    cam: 'ドラッグで回転 · ピンチで拡大 · ⟳ で正面に戻る',
  },
  ko: {
    kicker: '별밤 · 체스',
    title: '별밤 체스',
    sub: '행동 순서 · 3D 체스',
    start: '대국 시작',
    how: '게임 방법',
    note: '오픈 소스 · MIT',
    demo: '턴제가 아닙니다. 모든 기물에게 자기만의 행동 시점이 있습니다.',
    demoHint: '「시작」을 누르면 대국이 시작됩니다',
    yourTurn: '당신의 차례',
    blackTurn: '흑이 생각 중',
    pick: '빛나는 기물 → 빛나는 칸',
    canMove: '행동 가능',
    check: '체크',
    order: '행동 순서',
    moves: '수',
    captured: '잡은 기물',
    win: '승리',
    lose: '패배',
    draw: '무승부',
    again: '다시 두기',
    home: '홈',
    resume: '계속',
    restart: '새로 시작',
    pause: '메뉴',
    promo: '프로모션',
    back: '뒤로',
    lang: '언어',
    free: '자유 대국',
    nightWord: '',
    nightWord2: '번째 밤',
    goal: '목표',
    begin: '밤에 들다',
    retry: '이 밤 다시',
    boonPick: '별자리 하나 선택',
    runDone: '동이 튼다',
    clearedWord: '통과한 밤',
    againRun: '새 원정',
    d0: '고요',
    d1: '깊은 밤',
    d2: '월식',
    d0n: '상대가 실수하며 좋은 수를 놓칩니다',
    d1n: '이 밤의 강도로 둡니다',
    d2n: '실수 없이, 더 깊게 읽습니다',
    diffLine: '{name} · 깊이 {d} · {ms}초 · {slip}',
    slip0: '가끔 좋은 수를 놓침', slip1: '이 밤의 강도대로', slip2: '실수 없이, 가장 오래 읽음',
    breath: '밤이 한 박자를 먼저 돌려주었습니다',
    mate: '체크메이트',
    stale: '스테일메이트',
    fifty: '50수 규칙 무승부',
    resign: '기권',
    names: { p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸', k: '킹' },
    letters: { p: '폰', n: '나', b: '비', r: '룩', q: '퀸', k: '킹' },
    rules: [
      '원정: 다섯 밤, 각기 다른 목표 — 별 모으기, 등불 호위, 퀸 사냥, 밤 지키기, 체크메이트. 밤마다 별자리를 골라 규칙을 바꾼다.',
      '턴제가 아닙니다. 기물마다 행동 값이 있어 폰과 나이트는 자주, 퀸과 킹은 드물게 움직입니다.',
      '수를 둔 뒤에도 행동 순서는 계속 흐릅니다. 빠른 기물은 곧 다시 오고, 상대가 두 수를 연달아 둘 수도 있습니다.',
      '여러 기물이 동시에 준비될 수 있습니다. 누구를 먼저 움직일지가 곧 전략입니다.',
      '상대 기물을 잡으면 상대의 시계가 통째로 밀립니다. 결정적인 한 수 뒤에 한 수를 더 둘 수 있습니다.',
    ],
    cam: '드래그로 회전 · 핀치로 확대 · ⟳ 로 정면',
  },
  es: {
    kicker: 'NOCHE ESTRELLADA · AJEDREZ',
    title: 'Ajedrez Estrellado',
    sub: 'Orden de acción · ajedrez 3D',
    start: 'Jugar',
    how: 'Cómo jugar',
    note: 'Código abierto · MIT',
    demo: 'No hay turnos: cada pieza tiene su propio momento para actuar.',
    demoHint: 'Pulsa Empezar para jugar',
    yourTurn: 'Tu turno',
    blackTurn: 'Negras pensando',
    pick: 'Toca una pieza iluminada y luego una casilla iluminada',
    canMove: 'listas',
    check: 'Jaque',
    order: 'Orden de acción',
    moves: 'jugadas',
    captured: 'capturas',
    win: 'Victoria',
    lose: 'Derrota',
    draw: 'Tablas',
    again: 'Otra partida',
    home: 'Inicio',
    resume: 'Continuar',
    restart: 'Reiniciar',
    pause: 'Menú',
    promo: 'Coronación',
    back: 'Volver',
    lang: 'Idioma',
    free: 'Partida libre',
    nightWord: 'NOCHE',
    goal: 'OBJETIVO',
    begin: 'Entrar en la noche',
    retry: 'Repetir esta noche',
    boonPick: 'Elige un signo',
    runDone: 'Amanece',
    clearedWord: 'Noches superadas',
    againRun: 'Nueva expedición',
    d0: 'Calma',
    d1: 'Noche profunda',
    d2: 'Eclipse',
    d0n: 'El rival falla y pierde jugadas',
    d1n: 'El rival juega a la fuerza de esta noche',
    d2n: 'Sin fallos: más duro y más profundo',
    diffLine: '{name} · prof. {d} · {ms}s · {slip}',
    slip0: 'a veces falla una buena jugada', slip1: 'firme, la fuerza de esta noche', slip2: 'nunca falla, piensa más',
    breath: 'La noche te regala un tiempo',
    mate: 'Jaque mate',
    stale: 'Rey ahogado',
    fifty: 'Tablas por 50 jugadas',
    resign: 'Abandono',
    names: { p: 'Peón', n: 'Caballo', b: 'Alfil', r: 'Torre', q: 'Dama', k: 'Rey' },
    letters: { p: 'P', n: 'C', b: 'A', r: 'T', q: 'D', k: 'R' },
    rules: [
      'Expedición: cinco noches, cada una con su objetivo: recoger estrellas, escoltar la linterna, cazar a la dama, resistir, dar mate. Entre noches eliges un signo que reescribe una regla.',
      'No es por turnos. Cada pieza tiene su propio valor de acción: peones y caballos actúan a menudo, dama y rey casi nunca.',
      'Tras tu jugada el orden sigue rodando: las piezas rápidas vuelven pronto y el rival puede hacer dos acciones seguidas.',
      'Puede haber varias piezas tuyas listas a la vez: elegir cuál actúa ya es estrategia.',
      'Capturar empuja el reloj del rival hacia atrás, así que un buen golpe te regala otra jugada.',
    ],
    cam: 'Arrastra para girar · pellizca para acercar · ⟳ centra la vista',
  },
  fr: {
    kicker: 'NUIT ÉTOILÉE · ÉCHECS',
    title: 'Échecs Étoilés',
    sub: 'Ordre d’action · échecs 3D',
    start: 'Jouer',
    how: 'Comment jouer',
    note: 'Open source · MIT',
    demo: 'Pas de tours : chaque pièce a son propre instant pour agir.',
    demoHint: 'Appuyez sur Commencer',
    yourTurn: 'À vous de jouer',
    blackTurn: 'Les Noirs réfléchissent',
    pick: 'Touchez une pièce allumée, puis une case allumée',
    canMove: 'prêtes',
    check: 'Échec',
    order: 'Ordre d’action',
    moves: 'coups',
    captured: 'prises',
    win: 'Victoire',
    lose: 'Défaite',
    draw: 'Nulle',
    again: 'Rejouer',
    home: 'Accueil',
    resume: 'Reprendre',
    restart: 'Recommencer',
    pause: 'Menu',
    promo: 'Promotion',
    back: 'Retour',
    lang: 'Langue',
    free: 'Partie libre',
    nightWord: 'NUIT',
    goal: 'OBJECTIF',
    begin: 'Entrer dans la nuit',
    retry: 'Refaire cette nuit',
    boonPick: 'Choisissez un signe',
    runDone: 'L’aube se lève',
    clearedWord: 'Nuits franchies',
    againRun: 'Nouvelle expédition',
    d0: 'Calme',
    d1: 'Nuit profonde',
    d2: 'Éclipse',
    d0n: 'L\'adversaire se trompe et rate des coups',
    d1n: 'L\'adversaire joue à la force de cette nuit',
    d2n: 'Aucune erreur : plus tranchant, plus profond',
    diffLine: '{name} · prof. {d} · {ms}s · {slip}',
    slip0: 'manque parfois un bon coup', slip1: 'solide, la force de cette nuit', slip2: 'jamais de gaffe, réfléchit le plus',
    breath: 'La nuit vous offre un temps',
    mate: 'Échec et mat',
    stale: 'Pat',
    fifty: 'Nulle par la règle des 50 coups',
    resign: 'Abandon',
    names: { p: 'Pion', n: 'Cavalier', b: 'Fou', r: 'Tour', q: 'Dame', k: 'Roi' },
    letters: { p: 'P', n: 'C', b: 'F', r: 'T', q: 'D', k: 'R' },
    rules: [
      'Expédition : cinq nuits, chacune avec son objectif — cueillir des étoiles, escorter la lanterne, prendre la dame, tenir, mater. Entre deux nuits, choisissez un signe qui réécrit une règle.',
      'Pas de tours de jeu. Chaque pièce a sa propre valeur d’action : pions et cavaliers agissent souvent, dame et roi rarement.',
      'Après votre coup, l’ordre continue : les pièces rapides reviennent vite et l’adversaire peut jouer deux fois de suite.',
      'Plusieurs de vos pièces peuvent être prêtes en même temps : choisir laquelle joue fait partie de la stratégie.',
      'Une prise repousse l’horloge adverse, si bien qu’un bon coup vous offre un enchaînement.',
    ],
    cam: 'Glissez pour tourner · pincez pour zoomer · ⟳ recentre la vue',
  },
  de: {
    kicker: 'STERNNACHT · SCHACH',
    title: 'Sternennacht-Schach',
    sub: 'Aktionsreihenfolge · 3D-Schach',
    start: 'Spielen',
    how: 'Spielregeln',
    note: 'Open Source · MIT',
    demo: 'Keine Runden: Jede Figur hat ihren eigenen Moment zu handeln.',
    demoHint: 'Zum Spielen auf Start tippen',
    yourTurn: 'Du bist am Zug',
    blackTurn: 'Schwarz überlegt',
    pick: 'Erst eine leuchtende Figur, dann ein leuchtendes Feld',
    canMove: 'bereit',
    check: 'Schach',
    order: 'Aktionsreihenfolge',
    moves: 'Züge',
    captured: 'geschlagen',
    win: 'Sieg',
    lose: 'Niederlage',
    draw: 'Remis',
    again: 'Nochmal',
    home: 'Start',
    resume: 'Weiter',
    restart: 'Neu starten',
    pause: 'Menü',
    promo: 'Umwandlung',
    back: 'Zurück',
    lang: 'Sprache',
    free: 'Freies Spiel',
    nightWord: 'NACHT',
    goal: 'ZIEL',
    begin: 'In die Nacht',
    retry: 'Diese Nacht wiederholen',
    boonPick: 'Wähle ein Sternzeichen',
    runDone: 'Der Morgen graut',
    clearedWord: 'Geschaffte Nächte',
    againRun: 'Neue Expedition',
    d0: 'Stille',
    d1: 'Tiefe Nacht',
    d2: 'Finsternis',
    d0n: 'Der Gegner patzt und übersieht Züge',
    d1n: 'Der Gegner spielt in der Stärke dieser Nacht',
    d2n: 'Keine Patzer: härter und tiefer gerechnet',
    diffLine: '{name} · Tiefe {d} · {ms}s · {slip}',
    slip0: 'übersieht manchmal einen guten Zug', slip1: 'solide, die Stärke dieser Nacht', slip2: 'keine Fehler, denkt am längsten',
    breath: 'Die Nacht schenkt dir einen Zug',
    mate: 'Schachmatt',
    stale: 'Patt',
    fifty: 'Remis nach der 50-Züge-Regel',
    resign: 'Aufgegeben',
    names: { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' },
    letters: { p: 'B', n: 'S', b: 'L', r: 'T', q: 'D', k: 'K' },
    rules: [
      'Expedition: fünf Nächte mit eigenem Ziel — Sterne lesen, Laterne geleiten, Dame jagen, durchhalten, matt setzen. Zwischen den Nächten wählst du ein Sternzeichen, das eine Regel neu schreibt.',
      'Keine Runden. Jede Figur hat ihren eigenen Aktionswert: Bauern und Springer ziehen oft, Dame und König selten.',
      'Nach deinem Zug läuft die Reihenfolge weiter: schnelle Figuren kommen bald wieder, der Gegner zieht manchmal zweimal.',
      'Mehrere deiner Figuren können gleichzeitig bereit sein – welche zieht, ist Teil der Strategie.',
      'Ein Schlag schiebt die Uhr des Gegners zurück, ein guter Hieb schenkt dir also einen Anschlusszug.',
    ],
    cam: 'Ziehen zum Drehen · Pinch zum Zoomen · ⟳ setzt die Ansicht zurück',
  },
  pt: {
    kicker: 'NOITE ESTRELADA · XADREZ',
    title: 'Xadrez Estrelado',
    sub: 'Ordem de ação · xadrez 3D',
    start: 'Jogar',
    how: 'Como jogar',
    note: 'Código aberto · MIT',
    demo: 'Não há turnos: cada peça tem o seu próprio momento de agir.',
    demoHint: 'Toque em Começar para jogar',
    yourTurn: 'Sua vez',
    blackTurn: 'As pretas estão pensando',
    pick: 'Toque numa peça acesa e depois numa casa acesa',
    canMove: 'prontas',
    check: 'Xeque',
    order: 'Ordem de ação',
    moves: 'lances',
    captured: 'capturas',
    win: 'Vitória',
    lose: 'Derrota',
    draw: 'Empate',
    again: 'Jogar de novo',
    home: 'Início',
    resume: 'Continuar',
    restart: 'Reiniciar',
    pause: 'Menu',
    promo: 'Promoção',
    back: 'Voltar',
    lang: 'Idioma',
    free: 'Partida livre',
    nightWord: 'NOITE',
    goal: 'OBJETIVO',
    begin: 'Entrar na noite',
    retry: 'Repetir esta noite',
    boonPick: 'Escolha um signo',
    runDone: 'Amanhece',
    clearedWord: 'Noites vencidas',
    againRun: 'Nova expedição',
    d0: 'Calmaria',
    d1: 'Noite funda',
    d2: 'Eclipse',
    d0n: 'O rival erra e perde lances',
    d1n: 'O rival joga na força desta noite',
    d2n: 'Sem erros: mais afiado e mais profundo',
    diffLine: '{name} · prof. {d} · {ms}s · {slip}',
    slip0: 'às vezes perde um bom lance', slip1: 'firme, a força desta noite', slip2: 'nunca erra, pensa mais',
    breath: 'A noite te dá um tempo',
    mate: 'Xeque-mate',
    stale: 'Afogamento',
    fifty: 'Empate pela regra dos 50 lances',
    resign: 'Desistência',
    names: { p: 'Peão', n: 'Cavalo', b: 'Bispo', r: 'Torre', q: 'Dama', k: 'Rei' },
    letters: { p: 'P', n: 'C', b: 'B', r: 'T', q: 'D', k: 'R' },
    rules: [
      'Expedição: cinco noites, cada uma com seu objetivo — colher estrelas, escoltar a lanterna, caçar a dama, resistir, dar mate. Entre noites você escolhe um signo que reescreve uma regra.',
      'Não é por turnos. Cada peça tem o seu valor de ação: peões e cavalos agem muito, dama e rei quase nunca.',
      'Depois do seu lance a ordem continua: peças rápidas voltam logo e o rival pode agir duas vezes seguidas.',
      'Várias peças suas podem estar prontas ao mesmo tempo: escolher qual age já é estratégia.',
      'Uma captura empurra o relógio do adversário para trás, então um bom golpe rende um lance extra.',
    ],
    cam: 'Arraste para girar · pinça para ampliar · ⟳ centraliza a vista',
  },
  ru: {
    kicker: 'ЗВЁЗДНАЯ НОЧЬ · ШАХМАТЫ',
    title: 'Звёздные шахматы',
    sub: 'Порядок действий · 3D-шахматы',
    start: 'Играть',
    how: 'Как играть',
    note: 'Открытый код · MIT',
    demo: 'Здесь нет ходов по очереди: у каждой фигуры своё время действовать.',
    demoHint: 'Нажмите «Начать», чтобы играть',
    yourTurn: 'Ваш ход',
    blackTurn: 'Чёрные думают',
    pick: 'Коснитесь подсвеченной фигуры, затем подсвеченной клетки',
    canMove: 'готовы',
    check: 'Шах',
    order: 'Порядок действий',
    moves: 'ходов',
    captured: 'взято',
    win: 'Победа',
    lose: 'Поражение',
    draw: 'Ничья',
    again: 'Ещё партия',
    home: 'На главную',
    resume: 'Продолжить',
    restart: 'Заново',
    pause: 'Меню',
    promo: 'Превращение',
    back: 'Назад',
    lang: 'Язык',
    free: 'Свободная партия',
    nightWord: 'НОЧЬ',
    goal: 'ЦЕЛЬ',
    begin: 'Войти в ночь',
    retry: 'Повторить ночь',
    boonPick: 'Выберите знак',
    runDone: 'Рассвет',
    clearedWord: 'Пройдено ночей',
    againRun: 'Новая экспедиция',
    d0: 'Тишина',
    d1: 'Глубокая ночь',
    d2: 'Затмение',
    d0n: 'Соперник ошибается и упускает хорошие ходы',
    d1n: 'Соперник играет в силу этой ночи',
    d2n: 'Без ошибок: жёстче и глубже',
    diffLine: '{name} · глубина {d} · {ms}с · {slip}',
    slip0: 'иногда упускает хороший ход', slip1: 'ровно, сила этой ночи', slip2: 'без ошибок, думает дольше всех',
    breath: 'Ночь уступает тебе один такт',
    mate: 'Мат',
    stale: 'Пат',
    fifty: 'Ничья по правилу 50 ходов',
    resign: 'Сдача',
    names: { p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король' },
    letters: { p: 'П', n: 'К', b: 'С', r: 'Л', q: 'Ф', k: 'Кр' },
    rules: [
      'Экспедиция: пять ночей, у каждой своя цель — собрать звёзды, провести фонарь, взять ферзя, выстоять, поставить мат. Между ночами вы выбираете знак, меняющий правило.',
      'Никаких ходов по очереди. У каждой фигуры своё значение действия: пешки и кони ходят часто, ферзь и король — редко.',
      'После вашего хода очередь продолжает идти: быстрые фигуры возвращаются скоро, а соперник может сходить дважды подряд.',
      'Несколько ваших фигур могут быть готовы одновременно — выбор, кто идёт, уже стратегия.',
      'Взятие отбрасывает часы соперника назад, так что удачный удар даёт вам ещё один ход.',
    ],
    cam: 'Проведите, чтобы вращать · щипок для масштаба · ⟳ сбрасывает вид',
  },
};

const ORDER = ['en', 'zh', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru'];

/* 设置面板用到的少量词条，单独补齐，避免改动上面的大字典 */
const EXTRA = {
  en: { opts: 'SETTINGS', quality: 'Quality', qHigh: 'High', qLow: 'Low', sound: 'Sound', on: 'On', off: 'Off', ctxLost: 'Graphics paused — restoring the night…' },
  zh: { opts: '设置', quality: '画质', qHigh: '高', qLow: '低', sound: '音效', on: '开', off: '关', ctxLost: '画面暂时中断，正在恢复星空…' },
  'zh-TW': { opts: '設定', quality: '畫質', qHigh: '高', qLow: '低', sound: '音效', on: '開', off: '關', ctxLost: '畫面暫時中斷，正在恢復星空…' },
  ja: { opts: '設定', quality: '画質', qHigh: '高', qLow: '低', sound: 'サウンド', on: 'オン', off: 'オフ', ctxLost: '描画が一時停止しました — 夜空を復元中…' },
  ko: { opts: '설정', quality: '화질', qHigh: '높음', qLow: '낮음', sound: '소리', on: '켬', off: '끔', ctxLost: '화면이 잠시 멈췄습니다 — 밤하늘을 복구하는 중…' },
  es: { opts: 'AJUSTES', quality: 'Calidad', qHigh: 'Alta', qLow: 'Baja', sound: 'Sonido', on: 'Sí', off: 'No', ctxLost: 'Gráficos en pausa — restaurando la noche…' },
  fr: { opts: 'RÉGLAGES', quality: 'Qualité', qHigh: 'Haute', qLow: 'Basse', sound: 'Son', on: 'Oui', off: 'Non', ctxLost: 'Affichage en pause — on restaure la nuit…' },
  de: { opts: 'EINSTELLUNGEN', quality: 'Qualität', qHigh: 'Hoch', qLow: 'Niedrig', sound: 'Ton', on: 'An', off: 'Aus', ctxLost: 'Grafik pausiert — die Nacht wird wiederhergestellt…' },
  pt: { opts: 'AJUSTES', quality: 'Qualidade', qHigh: 'Alta', qLow: 'Baixa', sound: 'Som', on: 'Ligado', off: 'Desligado', ctxLost: 'Gráficos em pausa — restaurando a noite…' },
  ru: { opts: 'НАСТРОЙКИ', quality: 'Качество', qHigh: 'Высокое', qLow: 'Низкое', sound: 'Звук', on: 'Вкл', off: 'Выкл', ctxLost: 'Графика на паузе — восстанавливаем ночь…' },
};


/* 三处新手反馈用到的词条：常驻提示行、危险提示、入夜三页说明。
   单独补齐，避免再去动上面那本大字典。 */
const EXTRA2 = {
  en: {
    hintReady: 'Lit pieces move free · dim ones borrow time',
    hintBorrow: 'Borrow +{n} — your ready pieces re-queue',
    hintBlack: 'Black is acting',
    hintStuck: 'This piece cannot move right now',
    warnStar: 'One more black star ends the night',
    warnActions: '{n} actions left',
    youWord: 'You',
    themWord: 'Black',
    tutNext: 'Next',
    tutSkip: 'Skip',
    tut1t: 'Action order',
    tut1b: 'No turns. Every piece has its own action value and acts when it fills. The strip above the board is the queue.',
    tut2t: 'Borrowing time',
    tut2b: 'A lit piece moves for free. A dim piece can move too — that is borrowing time: your ready pieces slide back in the queue.',
    tut3t: 'The goal of the night',
    tut3b: 'The top line is the goal. Two stars win it; if black gathers two first, the night ends. The same line tells you how you can lose.',
  },
  zh: {
    hintReady: '亮的棋子免费走 · 暗的也能走，但要抢时',
    hintBorrow: '抢时 +{n} · 已就绪的队友会重新排队',
    hintBlack: '黑方正在行动',
    hintStuck: '这枚棋子现在无处可走',
    warnStar: '黑方再摘一颗星，这一夜就结束',
    warnActions: '只剩 {n} 次行动',
    youWord: '你',
    themWord: '黑方',
    tutNext: '下一步',
    tutSkip: '跳过',
    tut1t: '行动序',
    tut1b: '没有回合。每枚棋子有自己的行动值，谁先攒满谁先动，棋盘上方那条就是接下来的顺序。',
    tut2t: '抢时',
    tut2b: '亮的棋子免费走。暗的也能走，但那叫抢时：已经就绪的队友会被推回队列，代价就写在棋子下面。',
    tut3t: '这一夜的目标',
    tut3b: '顶部那行写着目标，也写着输法。摘到两颗星就赢；黑方先摘到两颗，这一夜就结束了。',
  },
  'zh-TW': {
    hintReady: '亮的棋子免費走 · 暗的也能走，但要搶時',
    hintBorrow: '搶時 +{n} · 已就緒的隊友會重新排隊',
    hintBlack: '黑方正在行動',
    hintStuck: '這枚棋子現在無處可走',
    warnStar: '黑方再摘一顆星，這一夜就結束',
    warnActions: '只剩 {n} 次行動',
    youWord: '你',
    themWord: '黑方',
    tutNext: '下一步',
    tutSkip: '跳過',
    tut1t: '行動序',
    tut1b: '沒有回合。每枚棋子有自己的行動值，誰先攢滿誰先動，棋盤上方那條就是接下來的順序。',
    tut2t: '搶時',
    tut2b: '亮的棋子免費走。暗的也能走，但那叫搶時：已經就緒的隊友會被推回隊列，代價就寫在棋子下面。',
    tut3t: '這一夜的目標',
    tut3b: '頂部那行寫著目標，也寫著輸法。摘到兩顆星就贏；黑方先摘到兩顆，這一夜就結束了。',
  },
  ja: {
    hintReady: '光る駒は無料 · 暗い駒は時間を借りて動く',
    hintBorrow: '先取り +{n} · 準備済みの味方が列に戻る',
    hintBlack: '黒が動いている',
    hintStuck: 'この駒は今動けない',
    warnStar: '黒があと一つ星を取れば夜が終わる',
    warnActions: '残り {n} 手',
    youWord: '自分',
    themWord: '黒',
    tutNext: '次へ',
    tutSkip: 'スキップ',
    tut1t: '行動順',
    tut1b: '手番はない。駒ごとに行動値があり、満たした順に動く。盤の上の帯が次の順番。',
    tut2t: '先取り',
    tut2b: '光る駒は無料。暗い駒も動かせるが、それは先取りで、準備済みの味方が列の後ろに戻る。',
    tut3t: 'この夜の目的',
    tut3b: '上の行が目的で、負け方もそこに書いてある。星を二つ取れば勝ち、黒が先に二つ取れば夜は終わる。',
  },
  ko: {
    hintReady: '밝은 기물은 무료 · 어두운 기물은 시간을 빌립니다',
    hintBorrow: '시간 당기기 +{n} · 대기 중인 아군이 다시 줄을 섭니다',
    hintBlack: '흑이 움직이는 중',
    hintStuck: '이 기물은 지금 움직일 수 없습니다',
    warnStar: '흑이 별 하나만 더 가져가면 밤이 끝납니다',
    warnActions: '남은 행동 {n}회',
    youWord: '나',
    themWord: '흑',
    tutNext: '다음',
    tutSkip: '건너뛰기',
    tut1t: '행동 순서',
    tut1b: '턴이 없습니다. 기물마다 행동값이 있고, 먼저 차는 쪽이 움직입니다. 판 위의 띠가 다음 순서입니다.',
    tut2t: '시간 당기기',
    tut2b: '밝은 기물은 무료입니다. 어두운 기물도 움직일 수 있지만, 대기 중인 아군이 줄 뒤로 밀립니다.',
    tut3t: '이 밤의 목표',
    tut3b: '맨 위 줄이 목표이고 패배 조건도 함께 적혀 있습니다. 별 둘을 모으면 승리, 흑이 먼저 두 개를 모으면 밤이 끝납니다.',
  },
  es: {
    hintReady: 'Iluminada = gratis · apagada = pedir tiempo',
    hintBorrow: 'Pedir tiempo +{n} · tus piezas listas vuelven a la cola',
    hintBlack: 'Las negras están actuando',
    hintStuck: 'Esta pieza no puede moverse ahora',
    warnStar: 'Una estrella negra más y cae la noche',
    warnActions: 'Quedan {n} acciones',
    youWord: 'Tú',
    themWord: 'Negras',
    tutNext: 'Siguiente',
    tutSkip: 'Saltar',
    tut1t: 'Orden de acción',
    tut1b: 'No hay turnos. Cada pieza tiene su valor de acción y actúa cuando se llena. La banda sobre el tablero es la cola.',
    tut2t: 'Pedir tiempo',
    tut2b: 'Una pieza iluminada se mueve gratis. Una apagada también puede, pero eso es pedir tiempo: tus piezas listas vuelven a la cola.',
    tut3t: 'El objetivo de la noche',
    tut3b: 'La línea de arriba es el objetivo y también dice cómo se pierde. Dos estrellas ganan; si las negras juntan dos antes, la noche termina.',
  },
  fr: {
    hintReady: 'Allumée = gratuite · éteinte = emprunter du temps',
    hintBorrow: 'Emprunt +{n} · vos pièces prêtes reculent dans la file',
    hintBlack: 'Les noirs agissent',
    hintStuck: 'Cette pièce ne peut pas bouger',
    warnStar: 'Une étoile noire de plus et la nuit tombe',
    warnActions: 'Encore {n} actions',
    youWord: 'Vous',
    themWord: 'Noirs',
    tutNext: 'Suivant',
    tutSkip: 'Passer',
    tut1t: "Ordre d'action",
    tut1b: "Pas de tours. Chaque pièce a sa valeur d'action et agit quand elle est pleine. La bande au-dessus du plateau est la file.",
    tut2t: 'Emprunt de temps',
    tut2b: "Une pièce allumée joue gratis. Une pièce éteinte aussi, mais c'est un emprunt : vos pièces prêtes reculent dans la file.",
    tut3t: 'Le but de la nuit',
    tut3b: "La ligne du haut donne le but et la façon de perdre. Deux étoiles gagnent ; si les noirs en prennent deux avant, la nuit s'achève.",
  },
  de: {
    hintReady: 'Hell = gratis · dunkel = Zeit leihen',
    hintBorrow: 'Zeit leihen +{n} · bereite Figuren rutschen zurück',
    hintBlack: 'Schwarz zieht',
    hintStuck: 'Diese Figur kann gerade nicht ziehen',
    warnStar: 'Noch ein schwarzer Stern und die Nacht endet',
    warnActions: 'Noch {n} Aktionen',
    youWord: 'Du',
    themWord: 'Schwarz',
    tutNext: 'Weiter',
    tutSkip: 'Überspringen',
    tut1t: 'Aktionsreihenfolge',
    tut1b: 'Keine Runden. Jede Figur hat ihren Aktionswert und zieht, wenn er voll ist. Der Streifen über dem Brett ist die Reihe.',
    tut2t: 'Zeit leihen',
    tut2b: 'Eine helle Figur zieht gratis. Eine dunkle auch, aber das ist Leihen: deine bereiten Figuren rutschen zurück.',
    tut3t: 'Das Ziel der Nacht',
    tut3b: 'Die obere Zeile nennt das Ziel und wie du verlierst. Zwei Sterne gewinnen; holt Schwarz zuerst zwei, endet die Nacht.',
  },
  pt: {
    hintReady: 'Acesa = grátis · apagada = pedir tempo',
    hintBorrow: 'Pedir tempo +{n} · suas peças prontas voltam à fila',
    hintBlack: 'As negras estão agindo',
    hintStuck: 'Esta peça não pode se mover agora',
    warnStar: 'Mais uma estrela negra e a noite acaba',
    warnActions: 'Restam {n} ações',
    youWord: 'Você',
    themWord: 'Negras',
    tutNext: 'Próximo',
    tutSkip: 'Pular',
    tut1t: 'Ordem de ação',
    tut1b: 'Não há turnos. Cada peça tem seu valor de ação e age quando enche. A faixa acima do tabuleiro é a fila.',
    tut2t: 'Pedir tempo',
    tut2b: 'Uma peça acesa joga de graça. Uma apagada também, mas isso é pedir tempo: suas peças prontas voltam para a fila.',
    tut3t: 'O objetivo da noite',
    tut3b: 'A linha do topo é o objetivo e também diz como se perde. Duas estrelas vencem; se as negras fizerem duas antes, a noite termina.',
  },
  ru: {
    hintReady: 'Светится — бесплатно · тусклая — занять время',
    hintBorrow: 'Занять время +{n} · готовые фигуры уходят назад',
    hintBlack: 'Чёрные действуют',
    hintStuck: 'Эта фигура сейчас не может ходить',
    warnStar: 'Ещё одна звезда чёрных — и ночь кончится',
    warnActions: 'Осталось {n} действий',
    youWord: 'Вы',
    themWord: 'Чёрные',
    tutNext: 'Далее',
    tutSkip: 'Пропустить',
    tut1t: 'Порядок действий',
    tut1b: 'Ходов по очереди нет. У каждой фигуры свой запас действия, она ходит, когда он полон. Полоса над доской — это очередь.',
    tut2t: 'Занять время',
    tut2b: 'Светящаяся фигура ходит бесплатно. Тусклая тоже может, но это заём: готовые союзники уходят назад в очередь.',
    tut3t: 'Цель ночи',
    tut3b: 'Верхняя строка — цель и условие поражения. Две звезды приносят победу; если чёрные соберут две раньше, ночь закончится.',
  },
};


/* 玩法页第 4 条：把「抢时」写进去，这是玩家最容易卡住的地方 */
const RULE4 = {
  en: 'Lit pieces move for free. Dim pieces can move too — that is borrowing time, and it pushes your ready pieces back in the queue.',
  zh: '亮的棋子免费走。暗的也能走，但那是「抢时」：已就绪的队友会被推回队列。',
  'zh-TW': '亮的棋子免費走。暗的也能走，但那是「搶時」：已就緒的隊友會被推回隊列。',
  ja: '光る駒は無料で動ける。暗い駒も動けるが、それは先取りで、準備済みの味方が列の後ろに戻る。',
  ko: '밝은 기물은 무료로 움직입니다. 어두운 기물도 움직일 수 있지만, 대기 중인 아군이 줄 뒤로 밀립니다.',
  es: 'Las piezas iluminadas se mueven gratis. Las apagadas también, pero eso es pedir tiempo: tus piezas listas vuelven a la cola.',
  fr: "Les pièces allumées jouent gratis. Les éteintes aussi, mais c'est un emprunt : vos pièces prêtes reculent dans la file.",
  de: 'Helle Figuren ziehen gratis. Dunkle auch, aber das ist Zeit leihen: deine bereiten Figuren rutschen zurück.',
  pt: 'Peças acesas jogam de graça. As apagadas também, mas isso é pedir tempo: suas peças prontas voltam à fila.',
  ru: 'Светящиеся фигуры ходят бесплатно. Тусклые тоже, но это заём времени: готовые союзники уходят назад в очередь.',
};
for (const id of Object.keys(RULE4)) if (L[id] && L[id].rules) L[id].rules[3] = RULE4[id];

/* 第一课（教学关）用到的词条 */
const EXTRA3 = {
  en: {
    lessonsBtn: 'Lessons', lessonsTitle: 'First lessons',
    lessonsSub: 'Twelve small boards. One idea each.',
    lessonsProg: '{n} / {m} done', lessonStart: 'Start',
    lessonSkip: 'Skip', lessonRetry: 'Restart', lessonNext: 'Next lesson',
    lessonAll: 'All lessons', lessonLearned: 'Lesson learned',
    lessonNudge: 'Not that square — follow the star', lessonNow: 'Try it',
    lessonWhy: 'This lesson wants {a} → {b}', lessonDead: 'That piece has no move right now',
  },
  zh: {
    lessonsBtn: '第一课', lessonsTitle: '第一课',
    lessonsSub: '十二个小棋盘，每关只讲一件事。',
    lessonsProg: '已完成 {n}/{m}', lessonStart: '开始',
    lessonSkip: '跳过', lessonRetry: '重来', lessonNext: '下一课',
    lessonAll: '全部课', lessonLearned: '学会了',
    lessonNudge: '目标不是那一格——跟着星走', lessonNow: '试试看',
    lessonWhy: '这一关要走 {a} → {b}', lessonDead: '这枚棋子现在动不了',
  },
  'zh-TW': {
    lessonsBtn: '第一課', lessonsTitle: '第一課',
    lessonsSub: '十二個小棋盤，每關只講一件事。',
    lessonsProg: '已完成 {n}/{m}', lessonStart: '開始',
    lessonSkip: '跳過', lessonRetry: '重來', lessonNext: '下一課',
    lessonAll: '全部課', lessonLearned: '學會了',
    lessonNudge: '目標不是那一格——跟著星走', lessonNow: '試試看',
    lessonWhy: '這一關要走 {a} → {b}', lessonDead: '這枚棋子現在動不了',
  },
  ja: {
    lessonsBtn: 'レッスン', lessonsTitle: 'はじめのレッスン',
    lessonsSub: '12の小さな盤。1つずつ覚えます。',
    lessonsProg: '{n} / {m} 完了', lessonStart: '開始',
    lessonSkip: 'スキップ', lessonRetry: 'やり直す', lessonNext: '次のレッスン',
    lessonAll: 'レッスン一覧', lessonLearned: '覚えました',
    lessonNudge: 'そのマスではありません。星を目指して。', lessonNow: 'やってみよう',
    lessonWhy: 'このレッスンは {a} → {b} です', lessonDead: 'その駒は今動けません',
  },
  ko: {
    lessonsBtn: '레슨', lessonsTitle: '첫 레슨',
    lessonsSub: '열두 개의 작은 판, 하나씩 배웁니다.',
    lessonsProg: '{n} / {m} 완료', lessonStart: '시작',
    lessonSkip: '건너뛰기', lessonRetry: '다시', lessonNext: '다음 레슨',
    lessonAll: '레슨 목록', lessonLearned: '익혔습니다',
    lessonNudge: '그 칸이 아닙니다. 별을 따라가세요.', lessonNow: '해 보세요',
    lessonWhy: '이 레슨은 {a} → {b} 입니다', lessonDead: '그 기물은 지금 움직일 수 없습니다',
  },
  es: {
    lessonsBtn: 'Lecciones', lessonsTitle: 'Primeras lecciones',
    lessonsSub: 'Doce tableros cortos. Una idea cada uno.',
    lessonsProg: '{n} / {m} hechas', lessonStart: 'Empezar',
    lessonSkip: 'Saltar', lessonRetry: 'Reiniciar', lessonNext: 'Siguiente lección',
    lessonAll: 'Todas', lessonLearned: 'Aprendido',
    lessonNudge: 'Esa casilla no — sigue la estrella', lessonNow: 'Pruébalo',
    lessonWhy: 'Esta lección pide {a} → {b}', lessonDead: 'Esa pieza no puede moverse ahora',
  },
  fr: {
    lessonsBtn: 'Leçons', lessonsTitle: 'Premières leçons',
    lessonsSub: 'Douze petits plateaux. Une idée chacun.',
    lessonsProg: '{n} / {m} faites', lessonStart: 'Commencer',
    lessonSkip: 'Passer', lessonRetry: 'Recommencer', lessonNext: 'Leçon suivante',
    lessonAll: 'Toutes', lessonLearned: 'Acquis',
    lessonNudge: 'Pas cette case — suivez l’étoile', lessonNow: 'À vous',
    lessonWhy: 'Cette leçon demande {a} → {b}', lessonDead: 'Cette pièce ne peut pas bouger',
  },
  de: {
    lessonsBtn: 'Lektionen', lessonsTitle: 'Erste Lektionen',
    lessonsSub: 'Zwölf kleine Bretter. Je eine Idee.',
    lessonsProg: '{n} / {m} fertig', lessonStart: 'Starten',
    lessonSkip: 'Überspringen', lessonRetry: 'Neu', lessonNext: 'Nächste Lektion',
    lessonAll: 'Alle', lessonLearned: 'Gelernt',
    lessonNudge: 'Nicht dieses Feld — folge dem Stern', lessonNow: 'Probier es',
    lessonWhy: 'Diese Lektion will {a} → {b}', lessonDead: 'Diese Figur kann jetzt nicht ziehen',
  },
  pt: {
    lessonsBtn: 'Lições', lessonsTitle: 'Primeiras lições',
    lessonsSub: 'Doze tabuleiros curtos. Uma ideia cada.',
    lessonsProg: '{n} / {m} feitas', lessonStart: 'Começar',
    lessonSkip: 'Pular', lessonRetry: 'Reiniciar', lessonNext: 'Próxima lição',
    lessonAll: 'Todas', lessonLearned: 'Aprendido',
    lessonNudge: 'Não essa casa — siga a estrela', lessonNow: 'Experimente',
    lessonWhy: 'Esta lição pede {a} → {b}', lessonDead: 'Essa peça não pode se mover agora',
  },
  ru: {
    lessonsBtn: 'Уроки', lessonsTitle: 'Первые уроки',
    lessonsSub: 'Двенадцать маленьких досок. По одной идее.',
    lessonsProg: '{n} / {m} готово', lessonStart: 'Начать',
    lessonSkip: 'Пропустить', lessonRetry: 'Заново', lessonNext: 'Следующий урок',
    lessonAll: 'Все', lessonLearned: 'Усвоено',
    lessonNudge: 'Не это поле — идите к звезде', lessonNow: 'Попробуйте',
    lessonWhy: 'В этом уроке нужно {a} → {b}', lessonDead: 'Эта фигура сейчас не может ходить',
  },
};


/* 第四批词条：结算账目、求和/认输、连吃、教程提示、和棋原因 */
const EXTRA4 = {
  en: {
    combo: 'Double capture!',
    hintWait: 'Nothing is ready yet — tap any of your pieces to borrow time',
    lessonTapHint: 'Tap the piece with the halo, then the starred square',
    drawOffer: 'Offer draw', resignBtn: 'Resign', resignWhy: 'You resigned',
    elapsedWord: 'Time', movesWord: 'Moves', capturesWord: 'Captures',
    repetition: 'Threefold repetition', material: 'Not enough material to mate',
    agreement: 'Draw agreed',
    drawNo: 'Black declines — the position is not equal',
    noDraw: 'An expedition has no draws — only the goal',
  },
  zh: {
    combo: '连吃！',
    hintWait: '暂时没有就绪的棋子 · 点任意己方棋子可以抢时',
    lessonTapHint: '点带光环的棋子，再点星星那一格',
    drawOffer: '求和', resignBtn: '认输', resignWhy: '你认输了',
    elapsedWord: '用时', movesWord: '步数', capturesWord: '吃子',
    repetition: '三次重复局面', material: '子力不足，无法将死',
    agreement: '双方同意和棋',
    drawNo: '黑方拒绝 · 局面还没到和棋',
    noDraw: '远征里没有和棋，只有达成或失败',
  },
  'zh-TW': {
    combo: '連吃！',
    hintWait: '暫時沒有就緒的棋子 · 點任意己方棋子可以搶時',
    lessonTapHint: '點帶光環的棋子，再點星星那一格',
    drawOffer: '求和', resignBtn: '認輸', resignWhy: '你認輸了',
    elapsedWord: '用時', movesWord: '步數', capturesWord: '吃子',
    repetition: '三次重複局面', material: '子力不足，無法將死',
    agreement: '雙方同意和棋',
    drawNo: '黑方拒絕 · 局面還沒到和棋',
    noDraw: '遠征裡沒有和棋，只有達成或失敗',
  },
  ja: {
    combo: '連続捕獲！',
    hintWait: '手番の駒がありません。自分の駒をタップすると時間を借りられます',
    lessonTapHint: '光る駒をタップし、星のマスをタップ',
    drawOffer: '引き分けを提案', resignBtn: '投了', resignWhy: '投了しました',
    elapsedWord: '時間', movesWord: '手数', capturesWord: '捕獲',
    repetition: '同一局面が3回', material: '詰みに必要な駒が足りない',
    agreement: '引き分けに合意',
    drawNo: '黒は拒否。局面は互角ではない',
    noDraw: '遠征に引き分けはない。目標を果たすか失敗するか',
  },
  ko: {
    combo: '연속 잡기!',
    hintWait: '준비된 기물이 없습니다. 아무 기물이나 눌러 시간을 빌리세요',
    lessonTapHint: '빛나는 기물을 누르고 별 칸을 누르세요',
    drawOffer: '무승부 제안', resignBtn: '기권', resignWhy: '기권했습니다',
    elapsedWord: '시간', movesWord: '수', capturesWord: '잡은 수',
    repetition: '같은 국면 3회', material: '메이트할 기물이 부족',
    agreement: '무승부 합의',
    drawNo: '흑이 거절했습니다. 아직 대등하지 않습니다',
    noDraw: '원정에는 무승부가 없습니다. 목표 달성 아니면 실패',
  },
  es: {
    combo: '¡Doble captura!',
    hintWait: 'Ninguna pieza está lista: toca cualquiera de las tuyas para pedir tiempo',
    lessonTapHint: 'Toca la pieza con el halo y luego la casilla con estrella',
    drawOffer: 'Ofrecer tablas', resignBtn: 'Abandonar', resignWhy: 'Has abandonado',
    elapsedWord: 'Tiempo', movesWord: 'Jugadas', capturesWord: 'Capturas',
    repetition: 'Triple repetición', material: 'Material insuficiente para dar mate',
    agreement: 'Tablas acordadas',
    drawNo: 'Las negras rechazan: la posición no está igualada',
    noDraw: 'En una expedición no hay tablas, solo el objetivo',
  },
  fr: {
    combo: 'Double prise !',
    hintWait: 'Aucune pièce prête : touchez l’une des vôtres pour emprunter du temps',
    lessonTapHint: 'Touchez la pièce au halo, puis la case étoilée',
    drawOffer: 'Proposer la nulle', resignBtn: 'Abandonner', resignWhy: 'Vous avez abandonné',
    elapsedWord: 'Temps', movesWord: 'Coups', capturesWord: 'Prises',
    repetition: 'Triple répétition', material: 'Matériel insuffisant pour mater',
    agreement: 'Nulle conclue',
    drawNo: 'Les noirs refusent : la position n’est pas égale',
    noDraw: 'Une expédition ne connaît pas la nulle, seulement l’objectif',
  },
  de: {
    combo: 'Doppelschlag!',
    hintWait: 'Nichts ist bereit – tippe eine eigene Figur an, um Zeit zu leihen',
    lessonTapHint: 'Tippe die Figur mit dem Hof an, dann das Sternfeld',
    drawOffer: 'Remis anbieten', resignBtn: 'Aufgeben', resignWhy: 'Du hast aufgegeben',
    elapsedWord: 'Zeit', movesWord: 'Züge', capturesWord: 'Schläge',
    repetition: 'Dreifache Stellung', material: 'Zu wenig Material für Matt',
    agreement: 'Remis vereinbart',
    drawNo: 'Schwarz lehnt ab – die Stellung ist nicht ausgeglichen',
    noDraw: 'Eine Expedition kennt kein Remis, nur das Ziel',
  },
  pt: {
    combo: 'Captura dupla!',
    hintWait: 'Nenhuma peça pronta: toque em qualquer peça sua para pedir tempo',
    lessonTapHint: 'Toque na peça com o halo e depois na casa com a estrela',
    drawOffer: 'Propor empate', resignBtn: 'Desistir', resignWhy: 'Você desistiu',
    elapsedWord: 'Tempo', movesWord: 'Jogadas', capturesWord: 'Capturas',
    repetition: 'Tripla repetição', material: 'Material insuficiente para dar mate',
    agreement: 'Empate acordado',
    drawNo: 'As pretas recusam: a posição não está igualada',
    noDraw: 'Numa expedição não há empates, só o objetivo',
  },
  ru: {
    combo: 'Двойной захват!',
    hintWait: 'Готовых фигур нет — нажмите любую свою, чтобы занять время',
    lessonTapHint: 'Нажмите фигуру с ореолом, затем клетку со звездой',
    drawOffer: 'Предложить ничью', resignBtn: 'Сдаться', resignWhy: 'Вы сдались',
    elapsedWord: 'Время', movesWord: 'Ходы', capturesWord: 'Взятия',
    repetition: 'Троекратное повторение', material: 'Недостаточно материала для мата',
    agreement: 'Ничья по согласию',
    drawNo: 'Чёрные отказываются — позиция не равна',
    noDraw: 'В походе ничьих нет — только цель',
  },
};


/* 第五批词条：将军横幅、音乐/音效分路开关 */
const EXTRA5 = {
  en: {
    bannerCheckMine: 'CHECK — your king is exposed',
    bannerCheckTheirs: 'CHECK — the black king is running',
    musicOn: 'Music', sfxOn: 'Sound', muteBtn: 'Mute all', unmuteBtn: 'Unmute',
    vol: 'Volume',
  },
  zh: {
    bannerCheckMine: '将军 —— 你的王被盯上了',
    bannerCheckTheirs: '将军 —— 黑王在逃',
    musicOn: '音乐', sfxOn: '音效', muteBtn: '全部静音', unmuteBtn: '打开声音',
    vol: '音量',
  },
  'zh-TW': {
    bannerCheckMine: '將軍 —— 你的王被盯上了',
    bannerCheckTheirs: '將軍 —— 黑王在逃',
    musicOn: '音樂', sfxOn: '音效', muteBtn: '全部靜音', unmuteBtn: '打開聲音',
    vol: '音量',
  },
  ja: {
    bannerCheckMine: 'チェック —— あなたのキングが危ない',
    bannerCheckTheirs: 'チェック —— 黒のキングが逃げている',
    musicOn: '音楽', sfxOn: '効果音', muteBtn: 'すべて消音', unmuteBtn: '音を出す',
    vol: '音量',
  },
  ko: {
    bannerCheckMine: '체크 — 당신의 킹이 위험합니다',
    bannerCheckTheirs: '체크 — 흑 킹이 도망치는 중',
    musicOn: '음악', sfxOn: '효과음', muteBtn: '전체 음소거', unmuteBtn: '소리 켜기',
    vol: '볼륨',
  },
  es: {
    bannerCheckMine: 'Jaque — tu rey está expuesto',
    bannerCheckTheirs: 'Jaque — el rey negro huye',
    musicOn: 'Música', sfxOn: 'Sonido', muteBtn: 'Silenciar todo', unmuteBtn: 'Activar sonido',
    vol: 'Volumen',
  },
  fr: {
    bannerCheckMine: 'Échec — votre roi est exposé',
    bannerCheckTheirs: 'Échec — le roi noir fuit',
    musicOn: 'Musique', sfxOn: 'Sons', muteBtn: 'Tout couper', unmuteBtn: 'Rétablir le son',
    vol: 'Volume',
  },
  de: {
    bannerCheckMine: 'Schach — dein König steht offen',
    bannerCheckTheirs: 'Schach — der schwarze König flieht',
    musicOn: 'Musik', sfxOn: 'Effekte', muteBtn: 'Alles stumm', unmuteBtn: 'Ton an',
    vol: 'Lautstärke',
  },
  pt: {
    bannerCheckMine: 'Xeque — seu rei está exposto',
    bannerCheckTheirs: 'Xeque — o rei negro está fugindo',
    musicOn: 'Música', sfxOn: 'Som', muteBtn: 'Silenciar tudo', unmuteBtn: 'Ativar som',
    vol: 'Volume',
  },
  ru: {
    bannerCheckMine: 'Шах — ваш король под ударом',
    bannerCheckTheirs: 'Шах — чёрный король бежит',
    musicOn: 'Музыка', sfxOn: 'Звуки', muteBtn: 'Выключить всё', unmuteBtn: 'Включить звук',
    vol: 'Громкость',
  },
};


/* 第六批词条：夜晚列表、每夜胜负条件、星象卡备注 */
const EXTRA6 = {
  en: {
    nightsTitle: 'FIVE NIGHTS', nightsSub: 'Pick a night. Locked ones show the goal only.',
    nightLocked: 'Locked — clear night {n} first', nightEnter: 'Enter',
    ruleGather: 'Win: take {t} stars. Lose: black takes {t} first.',
    ruleEscort: 'Win: get the lantern pawn to the far rank. Lose: it dies.',
    ruleHunt: 'Win: take the black queen within {t} actions. Lose: run out or get mated.',
    ruleHold: 'Win: survive to action value {t}. Lose: king mated.',
    ruleMate: 'Win: mate the black king within {t} actions. Lose: run out.',
    tagPassive: 'Whole night', tagOnce: 'Once per night', tagStack: 'Stacks',
    tagNoStack: 'Does not stack',
    rewardNote: 'One boon per night, carried to the next. Passive boons stay all night; charged ones come back every night.',
    exitRun: 'Leave expedition',
    stepOf: 'Step {a} of {b}',
    lessonHud: 'Lesson {a} / {b}',
  },
  zh: {
    nightsTitle: '五个夜晚', nightsSub: '选一夜。没解锁的只能看目标，不能进局。',
    nightLocked: '未解锁 —— 先通过第 {n} 夜', nightEnter: '进入这一夜',
    ruleGather: '胜：先摘到 {t} 颗星。负：黑方先摘到 {t} 颗。',
    ruleEscort: '胜：把提灯兵送到对面底线。负：提灯兵被吃掉。',
    ruleHunt: '胜：在你自己 {t} 次行动之内吃掉黑后。负：超时，或王被将死。',
    ruleHold: '胜：撑到行动值 {t}。负：王被将死。',
    ruleMate: '胜：在你自己 {t} 次行动之内将死黑王。负：超时。',
    tagPassive: '整夜有效', tagOnce: '每夜一次', tagStack: '可叠加',
    tagNoStack: '不叠加',
    rewardNote: '每夜挑一张星象，带进后面的夜晚。被动类整夜有效；主动类每夜回满一次。',
    exitRun: '离开远征',
    stepOf: '第 {a} 步 / 共 {b} 步',
    lessonHud: '第 {a} 课 / 共 {b} 课',
  },
  'zh-TW': {
    nightsTitle: '五個夜晚', nightsSub: '選一夜。沒解鎖的只能看目標，不能進局。',
    nightLocked: '未解鎖 —— 先通過第 {n} 夜', nightEnter: '進入這一夜',
    ruleGather: '勝：先摘到 {t} 顆星。負：黑方先摘到 {t} 顆。',
    ruleEscort: '勝：把提燈兵送到對面底線。負：提燈兵被吃掉。',
    ruleHunt: '勝：在你自己 {t} 次行動之內吃掉黑后。負：超時，或王被將死。',
    ruleHold: '勝：撐到行動值 {t}。負：王被將死。',
    ruleMate: '勝：在你自己 {t} 次行動之內將死黑王。負：超時。',
    tagPassive: '整夜有效', tagOnce: '每夜一次', tagStack: '可疊加',
    tagNoStack: '不疊加',
    rewardNote: '每夜挑一張星象，帶進後面的夜晚。被動類整夜有效；主動類每夜回滿一次。',
    exitRun: '離開遠征',
    stepOf: '第 {a} 步 / 共 {b} 步',
    lessonHud: '第 {a} 课 / 共 {b} 课',
  },
  ja: {
    nightsTitle: '五つの夜', nightsSub: '夜を選ぶ。未解放の夜は目標だけ見られます。',
    nightLocked: '未解放 —— まず第{n}夜をクリア', nightEnter: 'この夜へ',
    ruleGather: '勝ち：星を{t}つ先取。負け：黒に{t}つ先取される。',
    ruleEscort: '勝ち：提灯のポーンを最奥へ。負け：提灯が取られる。',
    ruleHunt: '勝ち：自分の手番{t}回以内に黒のクイーンを取る。負け：時間切れ、または王が詰む。',
    ruleHold: '勝ち：行動値{t}まで耐える。負け：王が詰む。',
    ruleMate: '勝ち：自分の手番{t}回以内に黒王を詰ます。負け：時間切れ。',
    tagPassive: '夜通し', tagOnce: '夜に一度', tagStack: '重複可',
    tagNoStack: '重複不可',
    rewardNote: '夜ごとに星象を一枚。次の夜へ持ち越します。常時型は夜通し、回数型は毎夜回復。',
    exitRun: '遠征を離れる',
    stepOf: 'ステップ {a} / {b}',
    lessonHud: 'レッスン {a} / {b}',
  },
  ko: {
    nightsTitle: '다섯 밤', nightsSub: '밤을 고르세요. 잠긴 밤은 목표만 보입니다.',
    nightLocked: '잠김 — {n}번째 밤을 먼저 통과', nightEnter: '이 밤으로',
    ruleGather: '승리: 별 {t}개 선점. 패배: 흑이 먼저 {t}개.',
    ruleEscort: '승리: 등불 폰을 끝줄로. 패배: 등불이 잡힘.',
    ruleHunt: '승리: 내 행동 {t}회 안에 흑 퀸을 잡기. 패배: 시간 초과 또는 왕 체크메이트.',
    ruleHold: '승리: 행동값 {t}까지 버티기. 패배: 왕 체크메이트.',
    ruleMate: '승리: 내 행동 {t}회 안에 흑 왕 체크메이트. 패배: 시간 초과.',
    tagPassive: '밤새', tagOnce: '밤마다 1회', tagStack: '중첩 가능',
    tagNoStack: '중첩 불가',
    rewardNote: '밤마다 별자리 하나. 다음 밤으로 이어집니다. 지속형은 밤새, 충전형은 매 밤 회복.',
    exitRun: '원정 떠나기',
    stepOf: '{b}단계 중 {a}단계',
    lessonHud: '레슨 {a} / {b}',
  },
  es: {
    nightsTitle: 'CINCO NOCHES', nightsSub: 'Elige una noche. Las bloqueadas solo muestran el objetivo.',
    nightLocked: 'Bloqueada: supera la noche {n}', nightEnter: 'Entrar',
    ruleGather: 'Ganas: tomas {t} estrellas. Pierdes: las toma antes el negro.',
    ruleEscort: 'Ganas: llevas el peón linterna al final. Pierdes: lo capturan.',
    ruleHunt: 'Ganas: comes la dama negra en {t} de tus acciones. Pierdes: se acaba el tiempo o te dan mate.',
    ruleHold: 'Ganas: sobrevives hasta el valor {t}. Pierdes: te dan mate.',
    ruleMate: 'Ganas: das mate en {t} de tus acciones. Pierdes: se acaba el tiempo.',
    tagPassive: 'Toda la noche', tagOnce: 'Una vez por noche', tagStack: 'Se acumula',
    tagNoStack: 'No se acumula',
    rewardNote: 'Una estrella por noche, y la llevas a la siguiente. Las pasivas duran toda la noche; las de carga se reponen cada noche.',
    exitRun: 'Dejar la expedición',
    stepOf: 'Paso {a} de {b}',
    lessonHud: 'Lección {a} / {b}',
  },
  fr: {
    nightsTitle: 'CINQ NUITS', nightsSub: 'Choisissez une nuit. Les nuits verrouillées montrent seulement l’objectif.',
    nightLocked: 'Verrouillée — finissez la nuit {n}', nightEnter: 'Entrer',
    ruleGather: 'Gagnez : {t} étoiles. Perdez : l’adversaire les prend avant.',
    ruleEscort: 'Gagnez : menez le pion lanterne au bout. Perdez : il est capturé.',
    ruleHunt: 'Gagnez : prenez la dame noire en {t} de vos actions. Perdez : temps écoulé ou mat subi.',
    ruleHold: 'Gagnez : survivez jusqu’à la valeur {t}. Perdez : mat subi.',
    ruleMate: 'Gagnez : matez en {t} de vos actions. Perdez : temps écoulé.',
    tagPassive: 'Toute la nuit', tagOnce: 'Une fois par nuit', tagStack: 'Cumulable',
    tagNoStack: 'Non cumulable',
    rewardNote: 'Une étoile par nuit, conservée pour la suivante. Les passives durent toute la nuit ; les charges reviennent chaque nuit.',
    exitRun: 'Quitter l’expédition',
    stepOf: 'Étape {a} sur {b}',
    lessonHud: 'Leçon {a} / {b}',
  },
  de: {
    nightsTitle: 'FÜNF NÄCHTE', nightsSub: 'Wähle eine Nacht. Gesperrte zeigen nur das Ziel.',
    nightLocked: 'Gesperrt — schaffe zuerst Nacht {n}', nightEnter: 'Eintreten',
    ruleGather: 'Sieg: {t} Sterne holen. Niederlage: Schwarz holt sie zuerst.',
    ruleEscort: 'Sieg: Laternenbauer ans Ende bringen. Niederlage: er wird geschlagen.',
    ruleHunt: 'Sieg: schwarze Dame in {t} eigenen Aktionen schlagen. Niederlage: Zeit um oder matt.',
    ruleHold: 'Sieg: bis Aktionswert {t} überleben. Niederlage: matt.',
    ruleMate: 'Sieg: in {t} eigenen Aktionen mattsetzen. Niederlage: Zeit um.',
    tagPassive: 'Ganze Nacht', tagOnce: 'Einmal pro Nacht', tagStack: 'Stapelbar',
    tagNoStack: 'Nicht stapelbar',
    rewardNote: 'Ein Sternbild pro Nacht, mitgenommen in die nächste. Passive gelten die ganze Nacht, Ladungen füllen sich jede Nacht.',
    exitRun: 'Expedition verlassen',
    stepOf: 'Schritt {a} von {b}',
    lessonHud: 'Lektion {a} / {b}',
  },
  pt: {
    nightsTitle: 'CINCO NOITES', nightsSub: 'Escolha uma noite. As bloqueadas mostram só o objetivo.',
    nightLocked: 'Bloqueada — passe a noite {n} primeiro', nightEnter: 'Entrar',
    ruleGather: 'Vence: {t} estrelas. Perde: o negro as toma antes.',
    ruleEscort: 'Vence: leve o peão lanterna ao fim. Perde: ele é capturado.',
    ruleHunt: 'Vence: coma a dama negra em {t} das suas ações. Perde: acaba o tempo ou leva mate.',
    ruleHold: 'Vence: sobreviva até o valor {t}. Perde: leva mate.',
    ruleMate: 'Vence: dê mate em {t} das suas ações. Perde: acaba o tempo.',
    tagPassive: 'A noite toda', tagOnce: 'Uma vez por noite', tagStack: 'Acumula',
    tagNoStack: 'Não acumula',
    rewardNote: 'Uma constelação por noite, levada para a seguinte. As passivas duram a noite toda; as de carga voltam a cada noite.',
    exitRun: 'Sair da expedição',
    stepOf: 'Passo {a} de {b}',
    lessonHud: 'Lição {a} / {b}',
  },
  ru: {
    nightsTitle: 'ПЯТЬ НОЧЕЙ', nightsSub: 'Выберите ночь. У закрытых видна только цель.',
    nightLocked: 'Закрыто — сначала пройдите ночь {n}', nightEnter: 'Войти',
    ruleGather: 'Победа: взять {t} звезды. Поражение: чёрные возьмут их первыми.',
    ruleEscort: 'Победа: пешка-фонарь до края. Поражение: её съели.',
    ruleHunt: 'Победа: взять чёрного ферзя за {t} своих действий. Поражение: время вышло или мат.',
    ruleHold: 'Победа: дожить до значения {t}. Поражение: мат.',
    ruleMate: 'Победа: поставить мат за {t} своих действий. Поражение: время вышло.',
    tagPassive: 'Всю ночь', tagOnce: 'Раз за ночь', tagStack: 'Складывается',
    tagNoStack: 'Не складывается',
    rewardNote: 'Одно созвездие за ночь, переносится в следующую. Пассивные действуют всю ночь, заряжаемые восстанавливаются каждую ночь.',
    exitRun: 'Покинуть поход',
    stepOf: 'Шаг {a} из {b}',
    lessonHud: 'Урок {a} / {b}',
  },
};


/* 第七批词条：顶栏图标的文字标注（回正 / 悔棋）、暂停菜单里的悔棋、
   以及「悔棋回滚到哪」这一句说明 */
const EXTRA7 = {
  en: {
    undoBtn: 'Undo', undoHint: 'Back to before your last action — the reply it caused is rolled back too',
    camResetBtn: 'View', menuBtn: 'Menu',
  },
  zh: {
    undoBtn: '悔棋', undoHint: '回到你上一步行动之前，对手之后的应手一起回滚',
    camResetBtn: '回正', menuBtn: '菜单',
  },
  'zh-TW': {
    undoBtn: '悔棋', undoHint: '回到你上一步行動之前，對手之後的應手一起回滾',
    camResetBtn: '回正', menuBtn: '選單',
  },
  ja: {
    undoBtn: '待った', undoHint: '自分の直前の行動の前に戻る。相手の応手も一緒に戻ります',
    camResetBtn: '視点', menuBtn: 'メニュー',
  },
  ko: {
    undoBtn: '무르기', undoHint: '내 직전 행동 이전으로 돌아갑니다. 상대의 응수도 함께 취소됩니다',
    camResetBtn: '시점', menuBtn: '메뉴',
  },
  es: {
    undoBtn: 'Deshacer', undoHint: 'Vuelve a antes de tu última acción: también se deshace la respuesta',
    camResetBtn: 'Centro', menuBtn: 'Menú',
  },
  fr: {
    undoBtn: 'Annuler', undoHint: 'Revient avant votre dernière action : la réponse est annulée aussi',
    camResetBtn: 'Vue', menuBtn: 'Menu',
  },
  de: {
    undoBtn: 'Zurück', undoHint: 'Zurück vor deine letzte Aktion – die Antwort wird mit zurückgenommen',
    camResetBtn: 'Mitte', menuBtn: 'Menü',
  },
  pt: {
    undoBtn: 'Desfazer', undoHint: 'Volta a antes da sua última ação: a resposta também é desfeita',
    camResetBtn: 'Centro', menuBtn: 'Menu',
  },
  ru: {
    undoBtn: 'Отменить', undoHint: 'Возврат к моменту до вашего действия: ответ соперника тоже отменяется',
    camResetBtn: 'Центр', menuBtn: 'Меню',
  },
};




/* 八张词条补丁表（大字典 L + 7 张 EXTRA）统一在这里合一次：
   后写的覆盖先写的（与原来逐表 Object.assign 的顺序一致），
   同时把跨表重复的键记下来 —— 同一个键在两处各写一份，改一处就会漏一处。 */
const EXTRA_TABLES = [EXTRA, EXTRA2, EXTRA3, EXTRA4, EXTRA5, EXTRA6, EXTRA7];
export const I18N_DUPLICATE_KEYS = [];
for (const tbl of EXTRA_TABLES) {
  for (const id of Object.keys(tbl)) {
    const dst = L[id];
    if (!dst) continue;
    for (const k of Object.keys(tbl[id])) {
      if (Object.prototype.hasOwnProperty.call(dst, k)) I18N_DUPLICATE_KEYS.push(id + '.' + k);
      dst[k] = tbl[id][k];
    }
  }
}



/* 词条体检：跨表重复键 + 各语言相对英文缺的键（供 tools/test-i18n.mjs 用） */
export function i18nReport() {
  const missing = [];
  const en = Object.keys(L.en);
  for (const id of ORDER) {
    if (id === 'en') continue;
    for (const k of en) if (!Object.prototype.hasOwnProperty.call(L[id], k)) missing.push(id + '.' + k);
  }
  return { dupes: I18N_DUPLICATE_KEYS.slice(), missing };
}

export function normalizeLocale(raw) {
  const v = String(raw || '').toLowerCase().replace('_', '-');
  if (v.startsWith('zh')) {
    return /(tw|hk|mo|hant)/.test(v) ? 'zh-TW' : 'zh';
  }
  for (const id of ORDER) {
    if (id === 'zh' || id === 'zh-TW') continue;
    if (v.startsWith(id)) return id;
  }
  return 'en';
}

export function createUI(platform) {
  const ctx = platform.ctx;
  let lang = 'en';
  let paintedToast = null;
  const hits = [];

  const T = () => L[lang] || L.en;

  function setLang(id) {
    if (L[id]) lang = id;
    return lang;
  }

  function font(size, weight, serif) {
    ctx.font = `${weight || '400'} ${size}px ${serif ? '"Iowan Old Style", Georgia, "Songti SC", "Noto Serif SC", serif' : '-apple-system, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif'}`;
  }

  function text(str, x, y, o = {}) {
    if (str == null) return;
    font(o.size || 14, o.weight || '400', o.serif);
    ctx.fillStyle = o.color || CREAM;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = (o.spacing || 0) + 'px';
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    // 天空是油画，浅色字容易糊进去：可选一圈极淡的暗影把字托出来
    if (o.shadow) {
      ctx.shadowColor = 'rgba(3,6,14,0.85)';
      ctx.shadowBlur = o.shadow === true ? 6 : o.shadow;
      ctx.shadowOffsetY = 1;
    }
    ctx.fillText(String(str), x, y);
    if (o.shadow) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
    ctx.globalAlpha = 1;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  function measure(str, size, weight, serif) {
    font(size, weight, serif);
    return ctx.measureText(String(str)).width;
  }

  /* 按词换行（拉丁文）；CJK 按字换行 */
  function wrap(str, maxW, size, weight, serif) {
    font(size, weight, serif);
    const out = [];
    const src = String(str);
    const cjk = /[\u3000-\u9fff\uff00-\uffef]/.test(src);
    if (cjk) {
      let line = '';
      for (const ch of src) {
        const t = line + ch;
        if (ctx.measureText(t).width > maxW && line) { out.push(line); line = ch; }
        else line = t;
      }
      if (line) out.push(line);
      return out;
    }
    let line = '';
    for (const word of src.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = word; }
      else line = t;
    }
    if (line) out.push(line);
    return out;
  }

  /* 单行放不下就收尾加省略号，别让字贴着边框被裁断 */
  function ellip(str, maxW, size, weight) {
    let t = String(str || '');
    if (measure(t, size, weight) <= maxW) return t;
    while (t.length > 1 && measure(t + '…', size, weight) > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function button(id, label, x, y, w, h, o = {}) {
    const primary = o.primary;
    ctx.save();
    roundRect(x, y, w, h, o.radius || 14);
    ctx.fillStyle = primary ? 'rgba(232,197,122,0.15)' : 'rgba(10,16,34,0.55)';
    ctx.fill();
    ctx.lineWidth = primary ? 1.4 : 1;
    ctx.strokeStyle = primary ? 'rgba(232,197,122,0.85)' : 'rgba(244,232,205,0.2)';
    ctx.stroke();
    ctx.restore();
    text(label, x + w / 2, y + h / 2 + (o.dy || 0), {
      size: o.size || 16,
      weight: o.weight || (primary ? '600' : '400'),
      color: o.color || (primary ? GOLD : CREAM),
      align: 'center',
      baseline: 'middle',
      serif: o.serif,
    });
    if (!o.disabled) hits.push({ id, x, y, w, h });
  }

  function glyph(type) {
    return T().letters[type] || type;
  }

  function vignette(w, h) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    g.addColorStop(0, 'rgba(4,7,18,0)');
    g.addColorStop(1, 'rgba(4,7,18,0.8)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function column(w) {
    const cw = Math.min(w, 472);
    return { x: (w - cw) / 2, w: cw };
  }

  /* 触屏横屏：w>h 且 h<560（844×390 / 812×375 / 932×430 …）。
     竖屏那一列往下排的版式在这里排不下，这套屏另有横屏分支。 */
  function isWide(v) {
    return v.w > v.h && v.h < 560;
  }

  /* 横屏浮层：面板把安全区让出来，宽度上限 720（两列用） */
  function sheetWide(v, cw, wantH) {
    const { w, h, safe } = v;
    ctx.fillStyle = 'rgba(4,7,18,0.82)';
    ctx.fillRect(0, 0, w, h);
    const top = safe.top + 8;
    const bot = safe.bottom + 8;
    const avail = h - top - bot;
    const panelH = Math.min(avail, wantH || 300);
    const px = (w - cw) / 2;
    const py = top + (avail - panelH) / 2;
    ctx.save();
    roundRect(px, py, cw, panelH, 20);
    ctx.fillStyle = 'rgba(9,14,30,0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,197,122,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(232,197,122,0.55)';
    ctx.fillRect(w / 2 - 22, py + 18, 44, 1);
    return { py, panelH };
  }

  /* 一局的账：用时 / 步数 / 双方吃子（自由对弈结算卡与夜卡共用） */
  function statRow(cx, y, rowW, secs, ply, wc, bc) {
    const s = Math.max(0, secs || 0);
    const clock = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    const cells = [
      [T().elapsedWord, clock],
      [T().movesWord, String(ply || 0)],
      [T().capturesWord, (wc || 0) + ' : ' + (bc || 0)],
    ];
    const cwid = rowW / 3;
    const x0 = cx - rowW / 2;
    cells.forEach((cell, i) => {
      const cx2 = x0 + cwid * i + cwid / 2;
      text(cell[1], cx2, y + 16, { size: 17, align: 'center', color: CREAM, serif: true, weight: '600' });
      text(cell[0], cx2, y + 33, { size: 9, align: 'center', color: DIM, spacing: 1.1 });
    });
    ctx.fillStyle = 'rgba(232,197,122,0.2)';
    ctx.fillRect(x0 + cwid, y + 2, 1, 34);
    ctx.fillRect(x0 + cwid * 2, y + 2, 1, 34);
  }

  /* ---------------- 行动序导轨（对局与演示共用） ----------------
     标签单独占一行，棋子排在其下一行；轴线 + 相对时刻让顺序一眼可读 */
  function rail(v, x, cw, y) {
    // 底下垫一层极淡的暗雾，让导轨压得住油画的高光
    const bg = ctx.createRadialGradient(x + cw * 0.5, y + 16, 4, x + cw * 0.5, y + 16, cw * 0.6);
    bg.addColorStop(0, 'rgba(4,7,16,0.46)');
    bg.addColorStop(0.55, 'rgba(4,7,16,0.24)');
    bg.addColorStop(1, 'rgba(4,7,16,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(x - 12, y - 26, cw + 24, 92);

    text(T().order, x, y, { size: 9.5, color: GOLD, spacing: 1.8, alpha: 0.92, shadow: 5 });
    const items = v.timeline || [];
    const gap = Math.min(36, (cw - 26) / 6);
    const cy = y + 22;
    const last = Math.min(items.length, 6) - 1;

    // 轴线：从左（现在）向右（稍后）
    if (last > 0) {
      const lx0 = x + 13;
      const lx1 = x + 13 + last * gap;
      const lg = ctx.createLinearGradient(lx0, 0, lx1, 0);
      lg.addColorStop(0, 'rgba(232,197,122,0.55)');
      lg.addColorStop(1, 'rgba(232,197,122,0.08)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx0, cy);
      ctx.lineTo(lx1, cy);
      ctx.stroke();
    }

    const pulse = 0.5 + Math.sin((v.t || 0) * 3) * 0.5;

    for (let i = 0; i < items.length && i <= last; i++) {
      const it = items[i];
      const cx = x + 13 + i * gap;
      if (cx + 13 > x + cw) break;
      const r = i === 0 ? 13 : 10.5;

      // 即将行动的那一枚：外扩一层呼吸光环
      if (i === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 3.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = it.color === 'w' ? 'rgba(232,197,122,0.85)' : 'rgba(127,240,216,0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = it.color === 'w' ? 'rgba(248,236,212,0.96)' : 'rgba(26,36,64,0.96)';
      ctx.fill();
      ctx.lineWidth = i === 0 ? 2 : 1;
      ctx.strokeStyle = i === 0 ? (it.color === 'w' ? GOLD : TEAL) : 'rgba(232,197,122,0.3)';
      ctx.stroke();
      text(glyph(it.type), cx, cy + 0.5, {
        size: i === 0 ? 12 : 9.5,
        align: 'center',
        baseline: 'middle',
        color: it.color === 'w' ? '#1a1408' : CREAM,
        weight: '600',
      });

      // 相对行动值：第一个就是现在，后面的数字越大越晚
      if (it.d != null) {
        const d = it.d < 0.05 ? '0' : (it.d < 10 ? (Math.round(it.d * 10) / 10).toFixed(1) : String(Math.round(it.d)));
        text(d, cx, cy + r + 11, {
          size: 8.5, align: 'center', baseline: 'middle',
          color: it.color === 'w' ? GOLD : TEAL, alpha: i === 0 ? 1 : 0.78, shadow: 4,
        });
      }
    }
  }

  /* ---------------- 首页 / 演示 ---------------- */
  /* 横屏手机（w > h 且 h < 560）：两列版式。左列标题 / 导轨 / 点题句，右列按钮，
     整屏压暗当底。竖屏那套按 h 定位的底部按钮在 844×390 会和标题、导轨互压，这里重新排。 */
  function drawHomeWide(v) {
    const { w, h, safe } = v;
    vignette(w, h);
    const shade = ctx.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0, 'rgba(5,8,20,0.88)');
    shade.addColorStop(0.6, 'rgba(5,8,20,0.76)');
    shade.addColorStop(1, 'rgba(5,8,20,0.52)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);

    const L = safe.left + 26;
    const R = w - safe.right - 26;
    const inner = R - L;

    // 顶栏：设置（左）/ 语言（右）
    const barY = safe.top + 6;
    text(T().opts, L, barY + 20, { size: 10.5, color: GOLD, alpha: 0.85, spacing: 1.2 });
    hits.push({ id: 'opts', x: L - 6, y: barY, w: measure(T().opts, 10.5, '400') + 16, h: 30 });
    text(lang.toUpperCase(), R, barY + 20, { size: 11.5, align: 'right', color: GOLD, alpha: 0.9 });
    hits.push({ id: 'lang', x: R - 62, y: barY, w: 62, h: 30 });

    const gapCol = Math.max(26, Math.round(inner * 0.06));
    const btnW = Math.min(320, Math.max(230, Math.round(inner * 0.42)));
    const leftW = Math.max(200, inner - btnW - gapCol);

    const topY = barY + 34;
    const bottomY = h - safe.bottom - 10;
    const availH = Math.max(120, bottomY - topY);

    const titleSize = Math.min(40, Math.max(26, Math.round(leftW * 0.11)));
    const lh = 22;
    const tag = v.demo ? wrap(T().demo, leftW, 14.5, '500', true) : [];
    let leftH = 22 + titleSize + 14 + 24;
    if (v.demo) leftH += 96 + tag.length * lh + 22;
    const rightH = 196;
    const startY = topY + Math.max(0, Math.round((availH - Math.max(leftH, rightH)) / 2));

    // ---- 左列 ----
    let y = startY;
    text(T().kicker, L, y + 10, { size: 9.5, color: GOLD, spacing: 1.4, alpha: 0.9 });
    y += 22;
    text(T().title, L, y + titleSize * 0.82, {
      size: titleSize, color: CREAM, serif: true, weight: '600',
    });
    y += titleSize + 14;
    text(T().sub, L, y + 8, { size: 11.5, color: DIM, spacing: 0.8 });
    y += 24;
    if (v.demo) {
      rail(v, L, Math.min(leftW, 312), y + 26);
      y += 96;
      tag.forEach((ln, i) => {
        text(ln, L, y + i * lh + 12, { size: 14.5, color: CREAM, serif: true, weight: '500' });
      });
      y += tag.length * lh;
      text(T().demoHint, L, y + 18, { size: 10.5, color: TEAL, alpha: 0.85 });
    }

    // ---- 右列：按钮 / 难度三档 / 玩法 ----
    const bx = R - btnW;
    let ry = startY;
    const lp = v.lessonProg && v.lessonProg !== '0/0' ? '   ' + v.lessonProg : '';
    button('lessons', T().lessonsBtn + lp, bx, ry, btnW, 52, { primary: true, size: 16, serif: true });
    ry += 62;
    const halfW = (btnW - 10) / 2;
    button('start', T().start, bx, ry, halfW, 44, { size: 13 });
    button('free', T().free, bx + halfW + 10, ry, halfW, 44, { size: 13 });
    ry += 58;

    const cur = v.aiDiff == null ? 0 : v.aiDiff;
    const chipW = (btnW - 16) / 3;
    [T().d0, T().d1, T().d2].forEach((lb, i) => {
      const on = i === cur;
      const cx = bx + i * (chipW + 8);
      ctx.save();
      roundRect(cx, ry, chipW, 32, 11);
      ctx.fillStyle = on ? 'rgba(232,197,122,0.18)' : 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.strokeStyle = on ? 'rgba(232,197,122,0.7)' : 'rgba(244,232,205,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      text(lb, cx + chipW / 2, ry + 16, {
        size: 11, align: 'center', baseline: 'middle', color: on ? GOLD : DIM,
      });
      hits.push({ id: 'hdiff:' + i, x: cx, y: ry, w: chipW, h: 32 });
    });
    ry += 32;
    const dr = (v.aiRows || [])[cur];
    const note = (T()['d' + cur + 'n'] || '')
      + (dr ? ' · depth ' + dr.depth + ' · ' + (dr.ms / 1000).toFixed(2) + 's' : '');
    text(note, bx + btnW / 2, ry + 18, {
      size: 9.5, align: 'center', color: 'rgba(244,232,205,0.5)',
    });
    ry += 26;
    text(T().how, bx + btnW / 2, ry + 18, { size: 12, align: 'center', color: TEAL, alpha: 0.9, spacing: 0.8 });
    hits.push({ id: 'how', x: bx + btnW / 2 - 80, y: ry + 4, w: 160, h: 30 });
  }

  function drawHome(v) {
    const { w, h, safe } = v;
    if (w > h && h < 560) { drawHomeWide(v); return; }
    const col = column(w);
    vignette(w, h);

    const g = ctx.createLinearGradient(0, h * 0.46, 0, h);
    g.addColorStop(0, 'rgba(5,8,20,0)');
    g.addColorStop(0.34, 'rgba(5,8,20,0.72)');
    g.addColorStop(1, 'rgba(5,8,20,0.98)');
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.46, w, h * 0.54);

    const top = safe.top + 4;
    text(T().kicker, w / 2, top + 22, { size: 9, align: 'center', color: GOLD, spacing: 1.4, alpha: 0.9 });
    const titleSize = Math.min(v.demo ? 30 : 44, w * (v.demo ? 0.085 : 0.12));
    text(T().title, w / 2, top + (v.demo ? 52 : 70), {
      size: titleSize, align: 'center', color: CREAM, serif: true, weight: '600',
    });
    text(T().sub, w / 2, top + (v.demo ? 70 : 94), { size: 11.5, align: 'center', color: DIM, spacing: 0.8 });

    // 语言入口
    const lx = w - col.x - 8;
    text(lang.toUpperCase(), w - col.x - 12, top + 22, { size: 11.5, align: 'right', color: GOLD, alpha: 0.9 });
    hits.push({ id: 'lang', x: lx - 62, y: top + 2, w: 62, h: 30 });

    // 设置入口（画质 / 音效）
    text(T().opts, col.x + 12, top + 22, { size: 10, color: GOLD, alpha: 0.85, spacing: 1.2 });
    hits.push({ id: 'opts', x: col.x + 6, y: top + 2, w: measure(T().opts, 10, '400') + 16, h: 30 });

    const by = h - safe.bottom - 262;

    // 演示中：行动序导轨 + 点题句
    if (v.demo) {
      rail(v, col.x + 24, col.w - 48, top + 104);
      const tag = wrap(T().demo, col.w - 44, 14.5, '500', true);
      const lh = 24;
      const tagY = by - tag.length * lh - 34;
      ctx.fillStyle = 'rgba(232,197,122,0.5)';
      ctx.fillRect(w / 2 - 18, tagY - 30, 36, 1);
      tag.forEach((ln, i) => {
        text(ln, w / 2, tagY + i * lh, { size: 14.5, align: 'center', color: CREAM, serif: true, weight: '500' });
      });
      text(T().demoHint, w / 2, tagY + tag.length * lh + 10, { size: 10.5, align: 'center', color: TEAL, alpha: 0.85 });
    }

    // 底部按钮：第一课在最前，学完再进远征。第二模式的入口已撤下（文件保留）。
    const lp = v.lessonProg && v.lessonProg !== '0/0' ? '   ' + v.lessonProg : '';
    button('lessons', T().lessonsBtn + lp, col.x + 24, by, col.w - 48, 52,
      { primary: true, size: 17, serif: true });
    const halfW = (col.w - 56) / 2;
    button('start', T().start, col.x + 24, by + 64, halfW, 44, { size: 13 });
    button('free', T().free, col.x + 32 + halfW, by + 64, halfW, 44, { size: 13 });

    /* 难度三档：以前只在夜卡里有，自由对弈完全没得选，碰上「走错一步对面连动」
       只能认。现在首页就能挑，选中的那一档同时是远征的默认值。 */
    const cur = v.aiDiff == null ? 0 : v.aiDiff;
    const chipY = by + 120;
    const chipW = (col.w - 48 - 16) / 3;
    [T().d0, T().d1, T().d2].forEach((lb, i) => {
      const on = i === cur;
      const cx = col.x + 24 + i * (chipW + 8);
      ctx.save();
      roundRect(cx, chipY, chipW, 32, 11);
      ctx.fillStyle = on ? 'rgba(232,197,122,0.18)' : 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.strokeStyle = on ? 'rgba(232,197,122,0.7)' : 'rgba(244,232,205,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      text(lb, cx + chipW / 2, chipY + 16, {
        size: 11, align: 'center', baseline: 'middle', color: on ? GOLD : DIM,
      });
      hits.push({ id: 'hdiff:' + i, x: cx, y: chipY, w: chipW, h: 32 });
    });
    // 选中档位后面直接跟真参数：深度 / 每手思考时间，别只给一句形容词
    const dr = (v.aiRows || [])[cur];
    const note = (T()['d' + cur + 'n'] || '')
      + (dr ? ' · depth ' + dr.depth + ' · ' + (dr.ms / 1000).toFixed(2) + 's' : '');
    text(note, w / 2, chipY + 46, {
      size: 9.5, align: 'center', color: 'rgba(244,232,205,0.5)',
    });

    text(T().how, w / 2, by + 188, { size: 11.5, align: 'center', color: TEAL, alpha: 0.9, spacing: 0.8 });
    hits.push({ id: 'how', x: w / 2 - 80, y: by + 174, w: 160, h: 30 });
  }

  /* ---------------- 设置（画质 / 音效） ---------------- */
  function seg(id, label, x, y, w, h, on) {
    ctx.save();
    roundRect(x, y, w, h, 11);
    ctx.fillStyle = on ? 'rgba(232,197,122,0.18)' : 'rgba(10,16,34,0.55)';
    ctx.fill();
    ctx.strokeStyle = on ? 'rgba(232,197,122,0.9)' : 'rgba(244,232,205,0.16)';
    ctx.lineWidth = on ? 1.4 : 1;
    ctx.stroke();
    ctx.restore();
    text(label, x + w / 2, y + h / 2 + 1, {
      size: 14, align: 'center', baseline: 'middle',
      color: on ? GOLD : CREAM, weight: on ? '600' : '400',
    });
    hits.push({ id, x, y, w, h });
  }

  /* 横屏设置：左列 画质 + 音乐，右列 音效 + 返回 */
  function drawOptsWide(v) {
    const { w, h, safe } = v;
    const cw = Math.min(w - safe.left - safe.right - 48, 640);
    const px = (w - cw) / 2;
    const pw = cw - 48;
    const colGap = 22;
    const colW = (pw - colGap) / 2;
    const Lx = px + 24;
    const Rx = px + 24 + colW + colGap;
    const { py, panelH } = sheetWide(v, cw, 248);
    text(T().opts, w / 2, py + 40, { size: 18, align: 'center', serif: true, color: CREAM, weight: '600' });
    const half = (colW - 10) / 2;
    const sh = 44;
    const A = v.audio || { music: true, musicVol: 0.5, sfx: true, sfxVol: 0.85 };
    const yC = py + 52;

    text(T().quality, Lx, yC + 12, { size: 11, color: DIM, spacing: 1.2 });
    seg('qHigh', T().qHigh, Lx, yC + 18, half, sh, v.quality === 'high');
    seg('qLow', T().qLow, Lx + half + 10, yC + 18, half, sh, v.quality === 'low');

    text(T().musicOn, Lx, yC + 84, { size: 11, color: DIM, spacing: 1.2 });
    seg('mOn', T().on, Lx, yC + 90, half, sh, A.music);
    seg('mOff', T().off, Lx + half + 10, yC + 90, half, sh, !A.music);
    volBars('mvol', Lx, yC + 144, colW, A.musicVol, A.music);

    text(T().sfxOn, Rx, yC + 12, { size: 11, color: DIM, spacing: 1.2 });
    seg('xOn', T().on, Rx, yC + 18, half, sh, A.sfx);
    seg('xOff', T().off, Rx + half + 10, yC + 18, half, sh, !A.sfx);
    volBars('xvol', Rx, yC + 72, colW, A.sfxVol, A.sfx);
    if (v.version) text('v' + v.version, Lx, py + panelH - 14, { size: 9.5, color: DIM, alpha: 0.62, spacing: 0.6 });
    button('optsClose', T().back, Rx, yC + 126, colW, 46, { size: 14 });
    void panelH;
  }

  function drawOpts(v) {
    if (isWide(v)) { drawOptsWide(v); return; }
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 24, 360);
    const { py, panelH } = sheet(w, h, cw, 470);
    text(T().opts, w / 2, py + 56, { size: 18, align: 'center', serif: true, color: CREAM, weight: '600' });

    const bx = (w - cw) / 2 + 22;
    const bw = cw - 44;
    const half = (bw - 10) / 2;
    const sh = 44;
    const A = v.audio || { music: true, musicVol: 0.5, sfx: true, sfxVol: 0.85 };

    text(T().quality, bx, py + 96, { size: 11, color: DIM, spacing: 1.2 });
    seg('qHigh', T().qHigh, bx, py + 106, half, sh, v.quality === 'high');
    seg('qLow', T().qLow, bx + half + 10, py + 106, half, sh, v.quality === 'low');

    /* 音乐 / 音效：各一行开关 + 一格一格点的音量条 */
    text(T().musicOn, bx, py + 182, { size: 11, color: DIM, spacing: 1.2 });
    seg('mOn', T().on, bx, py + 192, half, sh, A.music);
    seg('mOff', T().off, bx + half + 10, py + 192, half, sh, !A.music);
    volBars('mvol', bx, py + 244, bw, A.musicVol, A.music);

    text(T().sfxOn, bx, py + 300, { size: 11, color: DIM, spacing: 1.2 });
    seg('xOn', T().on, bx, py + 310, half, sh, A.sfx);
    seg('xOff', T().off, bx + half + 10, py + 310, half, sh, !A.sfx);
    volBars('xvol', bx, py + 362, bw, A.sfxVol, A.sfx);

    if (v.version) text('v' + v.version, bx, py + panelH - 78, { size: 9.5, color: DIM, alpha: 0.62, spacing: 0.6 });
    button('optsClose', T().back, bx, py + panelH - 66, bw, 46, { size: 14 });
  }

  /* 音量条：四格，点哪格就是哪一档，比拖滑块好按 */
  function volBars(id, x, y, w, vol, enabled) {
    const n = 4;
    const gap = 6;
    const bw = (w - gap * (n - 1)) / n;
    const on = Math.round((vol || 0) * n);
    for (let i = 0; i < n; i++) {
      const bx = x + i * (bw + gap);
      ctx.save();
      roundRect(bx, y, bw, 12, 6);
      ctx.fillStyle = i < on && enabled ? 'rgba(232,197,122,0.85)' : 'rgba(10,16,34,0.7)';
      ctx.fill();
      ctx.strokeStyle = i < on && enabled ? 'rgba(232,197,122,0.95)' : 'rgba(244,232,205,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      // 命中框 44 高：12 高的细条手指点不中；上缘贴着上一排按钮的下缘，不重叠
      hits.push({ id: id + ':' + (i + 1), x: bx - 2, y: y - 6, w: bw + 4, h: 44 });
    }
  }

  /* ---------------- 语言菜单 ---------------- */
  function drawLang(v) {
    const { w, h } = v;
    ctx.fillStyle = 'rgba(5,8,20,0.9)';
    ctx.fillRect(0, 0, w, h);
    const col = column(w);
    text(T().lang, w / 2, v.safe.top + 56, { size: 22, align: 'center', serif: true, weight: '600', color: CREAM });

    const gap = 10;
    const bw = (col.w - 48 - gap) / 2;
    const bh = 44;
    let y = v.safe.top + 86;
    LANGS.forEach((it, i) => {
      const cx = col.x + 24 + (i % 2) * (bw + gap);
      const cy = y + Math.floor(i / 2) * (bh + gap);
      const on = it.id === lang;
      ctx.save();
      roundRect(cx, cy, bw, bh, 12);
      ctx.fillStyle = on ? 'rgba(232,197,122,0.16)' : 'rgba(10,16,34,0.55)';
      ctx.fill();
      ctx.strokeStyle = on ? 'rgba(232,197,122,0.9)' : 'rgba(244,232,205,0.14)';
      ctx.lineWidth = on ? 1.4 : 1;
      ctx.stroke();
      ctx.restore();
      text(it.name, cx + bw / 2, cy + bh / 2 + 1, {
        size: 14, align: 'center', baseline: 'middle', color: on ? GOLD : CREAM, weight: on ? '600' : '400',
      });
      hits.push({ id: 'lang:' + it.id, x: cx, y: cy, w: bw, h: bh });
    });

    const rows = Math.ceil(LANGS.length / 2);
    const doneY = y + rows * (bh + gap) + 6;
    button('back', T().back, col.x + 24, doneY, col.w - 48, 46, { size: 14 });
  }

  /* ---------------- 玩法 ---------------- */
  function drawHow(v) {
    const { w, h, safe } = v;
    const col = column(w);
    ctx.fillStyle = 'rgba(4,7,18,0.92)';
    ctx.fillRect(0, 0, w, h);
    text(T().how, col.x + 24, safe.top + 42, { size: 24, serif: true, weight: '600', color: CREAM });

    let y = safe.top + 80;
    T().rules.forEach((r, i) => {
      text(String(i + 1).padStart(2, '0'), col.x + 24, y + 4, { size: 11, weight: '700', color: GOLD });
      const lines = wrap(r, col.w - 76, 13.5, '400');
      lines.forEach((ln, j) => text(ln, col.x + 52, y + 4 + j * 20, { size: 13.5, color: CREAM, alpha: 0.94 }));
      y += lines.length * 20 + 16;
    });

    y += 6;
    wrap(T().cam, col.w - 48, 12, '400').forEach((ln, j) => text(ln, col.x + 24, y + j * 18, { size: 12, color: TEAL, alpha: 0.9 }));

    button('back', T().back, col.x + 24, h - safe.bottom - 72, col.w - 48, 52, { primary: true, size: 16 });
  }

  /* ---------------- 对局 HUD ---------------- */
  function drawGame(v) {
    const { w, h, safe } = v;
    const col = column(w);
    /* 竖屏时镜头按宽度把棋盘顶满，棋盘下沿稳定落在 0.66h 上下（教学关缩到 1.2 倍也一样）。
       底部这组 HUD（该谁走子 / 提示 / 击破计数）贴着棋盘下沿排成一块，
       不再一个沉到屏幕最底、一个浮在半空。 */
    const hudBase = Math.min(h - safe.bottom, Math.round(h * 0.8));

    let g = ctx.createLinearGradient(0, 0, 0, 168);
    g.addColorStop(0, 'rgba(4,7,18,0.94)');
    g.addColorStop(1, 'rgba(4,7,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, 168);

    text('‹', col.x + 20, safe.top + 32, { size: 30, color: CREAM, baseline: 'middle' });
    hits.push({ id: 'back', x: col.x + 6, y: safe.top + 6, w: 44, h: 44 });

    if (v.lesson) {
      text(T().lessonHud.replace('{a}', String(v.lesson.i + 1)).replace('{b}', String(v.lesson.total)),
        col.x + 54, safe.top + 26, { size: 12, color: GOLD, spacing: 1.1 });
    } else if (v.night) {
      text(nightLabel(v.night, T()), col.x + 54, safe.top + 26, { size: 12, color: GOLD, spacing: 1.1 });
      text(v.night.objTitle, col.x + 54, safe.top + 43, { size: 9.5, color: DIM, spacing: 0.5 });
    } else {
      text(T().moves + ' ' + v.ply, col.x + 54, safe.top + 26, { size: 13, color: CREAM, alpha: 0.92 });
      text(v.demo ? T().demoHint : T().sub, col.x + 54, safe.top + 43, { size: 9.5, color: DIM, spacing: 0.6 });
    }

    /* 顶栏右角：每个图标下面挂一行小字，说明它到底是什么。
       以前 ⟳（回正视角）和 ↺（悔棋）只差一个弯的方向，玩家分不清哪个是悔棋。 */
    text('⟳', col.x + col.w - 20, safe.top + 26, { size: 18, color: CREAM, align: 'right', baseline: 'middle', alpha: 0.85 });
    text(T().camResetBtn, col.x + col.w - 20, safe.top + 42, { size: 8.5, color: DIM, align: 'right', baseline: 'middle', spacing: 0.4 });
    hits.push({ id: 'reset', x: col.x + col.w - 54, y: safe.top + 6, w: 44, h: 44 });
    text('≡', col.x + col.w - 62, safe.top + 26, { size: 17, color: CREAM, align: 'right', baseline: 'middle', alpha: 0.85 });
    text(T().menuBtn, col.x + col.w - 62, safe.top + 42, { size: 8.5, color: DIM, align: 'right', baseline: 'middle', spacing: 0.4 });
    hits.push({ id: 'menu', x: col.x + col.w - 98, y: safe.top + 6, w: 44, h: 44 });

    // 静音：一键闭嘴，不动设置里的音量
    const muteOn = !(v.audio && v.audio.muted);
    const mx = col.x + col.w - 168;
    text(muteOn ? '♪' : '♪', mx, safe.top + 30, {
      size: 20, color: muteOn ? CREAM : DIM, baseline: 'middle', align: 'center', alpha: muteOn ? 0.95 : 0.45,
    });
    if (!muteOn) {
      ctx.save();
      ctx.strokeStyle = 'rgba(240,164,140,0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx - 8, safe.top + 38);
      ctx.lineTo(mx + 8, safe.top + 21);
      ctx.stroke();
      ctx.restore();
    }
    hits.push({ id: 'mute', x: mx - 16, y: safe.top + 8, w: 32, h: 40 });

    // 悔棋：回到自己上一次行动之前（对手之后的应手一起回滚）
    const canUndo = !!v.canUndo && !v.result && !v.menu && !v.promo;
    text('↺', col.x + col.w - 106, safe.top + 26, {
      size: 19, color: canUndo ? GOLD : DIM, align: 'right', baseline: 'middle',
      alpha: canUndo ? 0.95 : 0.3,
    });
    text(T().undoBtn, col.x + col.w - 106, safe.top + 42, {
      size: 8.5, color: canUndo ? GOLD : DIM, align: 'right', baseline: 'middle',
      alpha: canUndo ? 0.9 : 0.3, spacing: 0.4,
    });
    if (canUndo) hits.push({ id: 'undo', x: col.x + col.w - 142, y: safe.top + 6, w: 44, h: 44 });

    // 导轨：单独一行，不再与棋子重叠。教学关里只有讲「行动序 / 抢时」的两关需要它
    if (!v.lesson) {
      rail(v, col.x + 24, col.w - 48, safe.top + (v.night ? 100 : 78));
    }
    if (v.lesson) {
      drawCoach(v);

    }

    g = ctx.createLinearGradient(0, h - 200, 0, h);
    g.addColorStop(0, 'rgba(4,7,18,0)');
    g.addColorStop(1, 'rgba(4,7,18,0.95)');
    ctx.fillStyle = g;
    ctx.fillRect(0, h - 200, w, 200);

    if (v.night && !v.result) goalBar(v, col.x + 24, safe.top + 66, col.w - 48);

    // 将军横幅：横跨棋盘的一条，2 秒淡出，和被将王身上的红脉冲同时出现
    if (v.banner && platform.now() < (v.bannerUntil || 0)) {
      const k = 1 - (v.bannerUntil - platform.now()) / 1800;
      const a = k < 0.1 ? k / 0.1 : k > 0.72 ? (1 - k) / 0.28 : 1;
      const txt = v.banner.mine ? T().bannerCheckMine : T().bannerCheckTheirs;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      const bw = col.w - 24;
      const bh = 34;
      const by = safe.top + 118;
      const bg = ctx.createLinearGradient(0, by, 0, by + bh);
      bg.addColorStop(0, 'rgba(120,20,34,0)');
      bg.addColorStop(0.5, 'rgba(120,20,34,0.62)');
      bg.addColorStop(1, 'rgba(120,20,34,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(w / 2 - bw / 2, by, bw, bh);
      ctx.strokeStyle = 'rgba(255,120,132,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2 - bw / 2 + 10, by + bh / 2);
      ctx.lineTo(w / 2 + bw / 2 - 10, by + bh / 2);
      ctx.stroke();
      text(txt, w / 2, by + bh / 2 + 0.5, {
        size: 13, align: 'center', baseline: 'middle', color: '#ffb9c2', weight: '700', spacing: 0.6, shadow: 8,
      });
      ctx.restore();
    }

    // 连吃：画面正中闪一下就走，不挡视线
    if (v.combo && platform.now() < (v.combo.until || 0)) {
      const k = 1 - (v.combo.until - platform.now()) / 1100;
      const a = k < 0.18 ? k / 0.18 : k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      text(T().combo + ' ×' + v.combo.n, w / 2, h * 0.44, {
        size: 30, align: 'center', baseline: 'middle', color: GOLD, serif: true, weight: '700', shadow: 12,
      });
      ctx.restore();
    }

    /* 求和回话：答应就进和棋结算，拒绝也必须有明确一句 —— 不许点完静默关菜单。
       放在画面中部，不受「轮到你 / 黑方行动」那几行 HUD 的显示条件影响。 */
    const toastKind = v.toast && v.toast.kind;
    if ((toastKind === 'drawNo' || toastKind === 'noDraw' || toastKind === 'breath')
        && platform.now() < (v.toast.until || 0)) {
      paintedToast = toastKind;
      const left = v.toast.until - platform.now();
      const total = toastKind === 'drawNo' ? 2400 : toastKind === 'breath' ? 1500 : 2200;
      const k = 1 - left / total;
      const a = k < 0.12 ? k / 0.12 : k > 0.76 ? (1 - k) / 0.24 : 1;
      const msg = toastKind === 'drawNo' ? T().drawNo
        : toastKind === 'breath' ? T().breath
          : T().noDraw;
      const lines = wrap(msg, Math.min(col.w - 56, 360), 12.5, '600').slice(0, 2);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      const tw = Math.max(...lines.map((ln) => measure(ln, 12.5, '600'))) + 34;
      const th = 24 + lines.length * 17;
      const ty = h * 0.5 - th / 2;
      roundRect(w / 2 - tw / 2, ty, tw, th, 12);
      ctx.fillStyle = 'rgba(10,16,34,0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,197,122,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      lines.forEach((ln, i) => {
        text(ln, w / 2, ty + 21 + i * 17, {
          size: 12.5, align: 'center', baseline: 'middle', color: CREAM, weight: '600', shadow: 6,
        });
      });
      ctx.restore();
    }

    /* v.over：棋盘上已经出结果（将死 / 认输），但结算卡还要等 1s 才弹。
       这段时间不能再喊「该你走子 / 没棋子能动」—— 局已经完了。 */
    if (!v.result && !v.card && !v.over) {
      const base = hudBase;
      const isWhite = v.turn === 'w';

      // 危险提示：先于一切，说明「你再不动就要输了」
      if (v.warn) {
        const wtxt = v.warn.kind === 'star'
          ? T().warnStar
          : (T().warnActions || '').replace('{n}', String(v.warn.n));
        ctx.save();
        const tw = measure(wtxt, 11.5, '600');
        roundRect(w / 2 - tw / 2 - 12, base - 136, tw + 24, 24, 12);
        ctx.fillStyle = 'rgba(228,120,96,0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(228,120,96,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        text(wtxt, w / 2, base - 124, { size: 11.5, align: 'center', baseline: 'middle', color: '#f0a48c', weight: '600' });
      }

      // 抬头与说明必须说同一件事：一个喊「轮到你了」、一个喊「黑方正在行动」是最伤人的矛盾
      const headTxt = v.lesson ? T().lessonNow : (isWhite ? T().yourTurn : T().blackTurn);
      text(headTxt, w / 2, base - 96, {
        size: 15, align: 'center', color: isWhite ? CREAM : DIM, serif: true, weight: '600',
      });

      const hint = v.hint || { kind: 'ready' };
      let sub;
      let subColor = DIM;
      let subWeight = '400';
      if (v.lesson) {
        sub = T().lessonTapHint;
        subColor = TEAL;
      } else if (!isWhite) {
        sub = T().hintBlack;
      } else if (!v.readyCount) {
        sub = T().hintWait;
      } else if (hint.kind === 'borrow') {
        sub = T().hintBorrow.replace('{n}', hint.n.toFixed(1));
        subColor = GOLD;
        subWeight = '600';
      } else {
        sub = T().hintReady;
      }
      // 按可用宽度换行：长句不再被面板边缘切掉半截
      wrap(sub, Math.min(col.w - 32, 400), 11, subWeight).slice(0, 3).forEach((ln, i) => {
        text(ln, w / 2, base - 74 + i * 15, {
          size: 11, align: 'center', color: subColor, weight: subWeight,
        });
      });

      // 点了枚没路可走的棋子：给一句明确的反馈，不要静默
      if (v.toast && v.toast.kind === 'stuck' && platform.now() < (v.toast.until || 0)) {
        text(T().hintStuck, w / 2, base - 54, { size: 10.5, align: 'center', color: '#f0a48c', alpha: 0.9 });
      }
      if (v.toast && v.toast.kind === 'nudge' && platform.now() < (v.toast.until || 0)) {
        // 走错时说清「为什么」：动不了 / 这关要走 a→b；没有具体原因才用通用句
        const msg = v.toast.text || T().lessonNudge;
        text(msg, w / 2, base - 54, { size: 10.5, align: 'center', color: '#f0c9a4', alpha: 0.95 });
      }
      if (v.toast && v.toast.kind === 'muted' && platform.now() < (v.toast.until || 0)) {
        text(T().muteBtn, w / 2, base - 54, { size: 10.5, align: 'center', color: DIM, alpha: 0.95 });
      }

      /* 教学关顶部是提示卡，CHECK 两个字会压在卡片正文上；提示卡本身已经说明被将 */
      if (v.inCheck && !v.lesson) {
        text(T().check, w / 2, safe.top + 130, { size: 11, align: 'center', color: '#ff6b7a', weight: '700', spacing: 2 });
      }
    }

    // 击破计数（教学关没有对手可言，不摆这一行）
    if (v.lesson) return;
    const ty = v.result || v.card ? h - safe.bottom - 34 : hudBase + 16;
    text(T().captured, col.x + 24, ty, { size: 9.5, color: DIM, spacing: 1.2 });
    const tx = col.x + 24 + measure(T().captured, 9.5, '400') + 22;
    ctx.beginPath();
    ctx.arc(tx, ty - 4, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(248,236,212,0.95)';
    ctx.fill();
    text(String(v.tally.w), tx + 9, ty, { size: 11, color: CREAM });
    ctx.beginPath();
    ctx.arc(tx + 34, ty - 4, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(34,48,82,0.98)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,197,122,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(String(v.tally.b), tx + 43, ty, { size: 11, color: CREAM, alpha: 0.75 });
  }

  /* ---------------- 弹层（结算 / 升变 / 菜单 统一卡片样式） ---------------- */
  /* ---------------- 远征：目标进度 ---------------- */
  function nightLabel(night, t) {
    if (t.nightWord2) return t.nightWord + night.i + '/' + night.total + t.nightWord2;
    return t.nightWord + ' ' + night.i + '/' + night.total;
  }

  function goalBar(v, x, y, cw) {
    const p = v.night.prog;
    if (!p) return;
    text(T().goal, x, y - 6, { size: 9, color: GOLD, spacing: 1.7, alpha: 0.85, shadow: 5 });

    if (p.kind === 'pips') {
      // 黑方的进度必须一直可见：这一夜的输法就是「黑方先摘到两颗」
      text(T().themWord + ' ' + p.theirs + '/' + p.total, x, y + 4, {
        size: 10, color: TEAL, shadow: 5, alpha: 0.92,
      });
      text(T().youWord + ' ' + p.mine + '/' + p.total, x + cw, y - 6, {
        size: 10, align: 'right', color: GOLD, shadow: 5,
      });
      for (let i = 0; i < p.total; i++) {
        const cx = x + cw - 12 - i * 22;
        const on = i < p.mine;
        text('✦', cx, y + 2, {
          size: 15, align: 'center', color: on ? GOLD : 'rgba(244,232,205,0.32)', shadow: 5,
        });
      }
    } else {
      const val = Math.max(0, Math.min(1, p.value));
      ctx.save();
      roundRect(x, y, cw, 5, 2.5);
      ctx.fillStyle = 'rgba(244,232,205,0.18)';
      ctx.fill();
      roundRect(x, y, Math.max(4, cw * val), 5, 2.5);
      ctx.fillStyle = 'rgba(232,197,122,0.92)';
      ctx.fill();
      ctx.restore();
      text(p.label, x + cw, y - 4, { size: 10.5, align: 'right', color: CREAM, alpha: 0.9, shadow: 5 });
    }

    // 主动技（借时 / 静滞）：一次性，点了就消耗
    const powers = (v.night.powers || []).filter((pw) => pw.charge > 0);
    const base = v.h - v.safe.bottom;
    powers.forEach((pw, i) => {
      const bw = 46;
      const bh = 30;
      const bx = x + cw - (powers.length - i) * (bw + 8) + 8;
      const by = base - 128;
      ctx.save();
      roundRect(bx, by, bw, bh, 10);
      ctx.fillStyle = 'rgba(232,197,122,0.2)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,197,122,0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      text(pw.icon, bx + bw / 2, by + bh / 2, {
        size: 15, align: 'center', baseline: 'middle', color: GOLD,
      });
      hits.push({ id: 'power:' + pw.id, x: bx, y: by, w: bw, h: bh });
    });
  }

  /* ---------------- 远征：夜卡 / 星象 / 结算 ----------------
     高度先算再画：小屏手机（~600h）也一定能整块放下 */
  /* ---------------- 横屏卡片：两列（左=说明，右=选择与按钮） ---------------- */
  function drawCardWide(v, c) {
    const { w, h, safe } = v;
    const cw = Math.min(w - safe.left - safe.right - 48, 720);
    const px = (w - cw) / 2;
    const pw = cw - 48;
    const colGap = 22;
    const colW = (pw - colGap) / 2;
    const Lx = px;
    const Rx = px + colW + colGap;
    const Lc = Lx + colW / 2;
    const Rc = Rx + colW / 2;
    const top = safe.top + 8;
    const bot = safe.bottom + 8;
    const avail = h - top - bot;
    const padT = 26;
    const padB = 24;

    ctx.save();
    ctx.fillStyle = 'rgba(3,6,14,0.74)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const drawPanel = (panelH) => {
      const py = top + Math.max(0, (avail - panelH) / 2);
      ctx.save();
      roundRect(px, py, cw, panelH, 22);
      ctx.fillStyle = 'rgba(9,14,30,0.97)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,197,122,0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(232,197,122,0.55)';
      ctx.fillRect(w / 2 - 22, py + 12, 44, 1);
      return py;
    };

    if (c.kind === 'brief') {
      const briefL = wrap(c.brief || '', colW, 12, '400').slice(0, 4);
      const ruleL = wrap(c.rule || '', colW - 4, 11.5, '600').slice(0, 3);
      const leftH = 16 + 30 + briefL.length * 18 + (ruleL.length ? 8 + ruleL.length * 17 : 0);
      const rightH2 = 44 + 12 + 3 * 16 + 16 + 48 + 10 + 44;
      const panelH = Math.min(avail, Math.max(leftH, rightH2) + padT + padB);
      const py = drawPanel(panelH);
      let y = py + padT;

      // 左列：是哪一夜、要干什么
      text(nightLabel(v.night, T()), Lx, y + 12, { size: 10, color: GOLD, spacing: 2.2 });
      text(c.name, Lx, y + 42, { size: 26, serif: true, weight: '600', color: CREAM });
      y += 58;
      briefL.forEach((ln, i) => text(ln, Lx, y + 14 + i * 18, { size: 12, color: 'rgba(244,232,205,0.78)' }));
      y += briefL.length * 18 + 6;
      ruleL.forEach((ln, i) => text(ln, Lx, y + 14 + i * 17, { size: 11.5, color: TEAL, weight: '600' }));

      // 右列：三档难度（整块可点）+ 每档真参数 + 两个按钮
      let ry = py + padT;
      const labels = [T().d0, T().d1, T().d2];
      const sw = (colW - 16) / 3;
      labels.forEach((lb, i) => {
        const on = i === c.difficulty;
        const sx = Rx + i * (sw + 8);
        ctx.save();
        roundRect(sx, ry, sw, 44, 12);
        ctx.fillStyle = on ? 'rgba(232,197,122,0.18)' : 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.strokeStyle = on ? 'rgba(232,197,122,0.7)' : 'rgba(244,232,205,0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        text(lb, sx + sw / 2, ry + 22, {
          size: 11, align: 'center', baseline: 'middle', color: on ? GOLD : DIM,
        });
        hits.push({ id: 'diff:' + i, x: sx, y: ry, w: sw, h: 44 });
      });
      ry += 44 + 12;
      const rows = c.diffRows || [{ depth: 2, ms: 60 }, { depth: 3, ms: 140 }, { depth: 4, ms: 260 }];
      rows.forEach((pr, i) => {
        const on = (c.difficulty == null ? 1 : c.difficulty) === i;
        const line = (T().diffLine || '')
          .replace('{name}', T()['d' + i])
          .replace('{d}', String(pr.depth))
          .replace('{ms}', (pr.ms / 1000).toFixed(2))
          .replace('{slip}', T()['slip' + i] || '');
        text(line, Rc, ry + 8 + i * 16, {
          size: 9.5, align: 'center', color: on ? GOLD : 'rgba(244,232,205,0.42)',
          weight: on ? '600' : '400',
        });
      });
      ry += 3 * 16 + 14;
      button('cardOk', T().begin, Rx, ry, colW, 48, { primary: true, size: 15.5, serif: true });
      ry += 48 + 10;
      button('exitRun', T().exitRun, Rx, ry, colW, 44, { size: 13.5 });
      return;
    }

    if (c.kind === 'clear') {
      const boons = c.boons || [];
      const noteL = wrap(T().rewardNote, colW, 9.5, '400').slice(0, 3);
      const leftH = 52 + 44 + (c.mine > 0 ? 22 : 0) + noteL.length * 13 + 14 + 44;
      const rightH2 = 22 + boons.length * 98 + Math.max(0, boons.length - 1) * 8;
      const panelH = Math.min(avail, Math.max(leftH, rightH2, 44 + 60) + padT + padB);
      const py = drawPanel(panelH);
      let y = py + padT;

      text(T().win, Lc, y + 36, { size: 36, align: 'center', serif: true, weight: '600', color: GOLD });
      y += 52;
      statRow(Lc, y, colW, (c.stat && c.stat.secs) || 0, (c.stat && c.stat.ply) || 0, (c.stat && c.stat.w) || 0, (c.stat && c.stat.b) || 0);
      y += 44;
      if (c.mine > 0) { text(T().moves + ' ' + c.mine, Lc, y + 12, { size: 11.5, align: 'center', color: DIM, spacing: 1.1 }); y += 22; }
      noteL.forEach((ln, i) => text(ln, Lc, y + 10 + i * 13, { size: 9.5, align: 'center', color: 'rgba(244,232,205,0.45)' }));
      y += noteL.length * 13 + 14;
      button('nights', T().nightsTitle, Lx, y, colW, 44, { size: 13.5 });

      let ry = py + padT;
      text(T().boonPick, Rc, ry + 14, { size: 10, align: 'center', color: GOLD, spacing: 2.2 });
      ry += 22;
      boons.forEach((b, i) => {
        const on = c.picked === i;
        ctx.save();
        roundRect(Rx, ry, colW, 98, 16);
        ctx.fillStyle = on ? 'rgba(232,197,122,0.16)' : 'rgba(255,255,255,0.045)';
        ctx.fill();
        ctx.strokeStyle = on ? 'rgba(232,197,122,0.85)' : 'rgba(244,232,205,0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        text(b.icon, Rx + 24, ry + 46, { size: 20, align: 'center', baseline: 'middle', color: GOLD });
        text(b.name, Rx + 46, ry + 32, { size: 13.5, serif: true, weight: '600', color: CREAM });
        if (b.tag) {
          const tw = measure(b.tag, 9, '600') + 14;
          ctx.save();
          roundRect(Rx + colW - tw - 12, ry + 20, tw, 18, 9);
          ctx.fillStyle = 'rgba(232,197,122,0.14)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(232,197,122,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
          text(b.tag, Rx + colW - tw / 2 - 12, ry + 29, { size: 9, align: 'center', color: GOLD, weight: '600' });
        }
        wrap(b.desc, colW - 62, 10, '400').slice(0, 2).forEach((ln, k) => {
          text(ln, Rx + 46, ry + 50 + k * 14, { size: 10, color: 'rgba(244,232,205,0.66)' });
        });
        hits.push({ id: 'boon:' + i, x: Rx, y: ry, w: colW, h: 98 });
        ry += 98 + 8;
      });
      return;
    }

    if (c.kind === 'lwin') {
      const cw2 = Math.min(cw, 540);
      const px2 = (w - cw2) / 2;
      const bw = cw2 - 48;
      const nBtn = c.next ? 3 : 2;
      const panelH = Math.min(avail, 26 + 34 + 24 + 30 + 18 + 50 + 24);
      const { py, panelH: pH } = sheetWide(v, cw2, panelH);
      text('✦', w / 2, py + 36, { size: 26, align: 'center', color: GOLD });
      text(T().lessonLearned, w / 2, py + 62, { size: 10, align: 'center', color: GOLD, spacing: 2.2 });
      text(c.name, w / 2, py + 92, { size: 20, align: 'center', serif: true, weight: '600', color: CREAM });
      const gap = 10;
      const each = (bw - gap * (nBtn - 1)) / nBtn;
      let bx = px2 + 24;
      const by = py + pH - 50 - 18;
      if (c.next) { button('lnext', T().lessonNext, bx, by, each, 50, { primary: true, size: 14, serif: true }); bx += each + gap; }
      button('lretry', T().lessonRetry, bx, by, each, 50, { size: 13.5 }); bx += each + gap;
      button('lback', T().lessonAll, bx, by, each, 50, { size: 13.5 });
      return;
    }

    if (c.kind === 'fail') {
      const whyL = wrap(c.why || '', colW, 13, '600').slice(0, 3);
      const briefL = wrap(c.brief || '', colW, 11.5, '400').slice(0, 3);
      const leftH = 52 + 44 + (c.why ? whyL.length * 19 + 8 : 0) + briefL.length * 17;
      const rightH2 = 48 + 10 + 44 + 10 + 44;
      const panelH = Math.min(avail, Math.max(leftH, rightH2) + padT + padB);
      const py = drawPanel(panelH);
      let y = py + padT;
      text(T().lose, Lc, y + 36, { size: 34, align: 'center', serif: true, weight: '600', color: '#c9d2e6' });
      y += 52;
      statRow(Lc, y, colW, (c.stat && c.stat.secs) || 0, (c.stat && c.stat.ply) || 0, (c.stat && c.stat.w) || 0, (c.stat && c.stat.b) || 0);
      y += 44;
      whyL.forEach((ln, i) => text(ln, Lc, y + 14 + i * 19, { size: 13, align: 'center', color: '#f0c9a4', weight: '600', serif: true }));
      if (whyL.length) y += whyL.length * 19 + 8;
      briefL.forEach((ln, i) => text(ln, Lc, y + 12 + i * 17, { size: 11.5, align: 'center', color: 'rgba(244,232,205,0.78)' }));
      let ry = py + padT;
      button('retryNight', T().retry, Rx, ry, colW, 48, { primary: true, size: 15, serif: true });
      ry += 48 + 10;
      button('nights', T().nightsTitle, Rx, ry, colW, 44, { size: 13.5 });
      ry += 44 + 10;
      button('home2', T().home, Rx, ry, colW, 44, { size: 13.5 });
      return;
    }

    // 远征通关（done）：左列成绩，右列按钮
    const panelH = Math.min(avail, Math.max(26 + 34 + 44 + 22 + 40 + 20, 48 + 10 + 44 + 10 + 44) + padT + padB);
    const py = drawPanel(panelH);
    let y = py + padT;
    text(T().runDone, Lc, y + 30, { size: 28, align: 'center', serif: true, weight: '600', color: GOLD });
    y += 44;
    statRow(Lc, y, colW, (c.stat && c.stat.secs) || 0, (c.stat && c.stat.ply) || 0, (c.stat && c.stat.w) || 0, (c.stat && c.stat.b) || 0);
    y += 44;
    text(T().clearedWord, Lc, y + 12, { size: 10, align: 'center', color: DIM, spacing: 1.2 });
    text(c.cleared + ' / ' + c.total, Lc, y + 40, { size: 24, align: 'center', serif: true, weight: '600', color: CREAM });
    const boons = c.boons || [];
    boons.forEach((b, i) => {
      text(b.icon, Lc - (boons.length - 1) * 18 + i * 36, y + 92, { size: 20, align: 'center', color: GOLD, alpha: 0.9 });
    });
    let ry = py + padT;
    button('againRun', T().againRun, Rx, ry, colW, 48, { primary: true, size: 15, serif: true });
    ry += 48 + 10;
    button('nights', T().nightsTitle, Rx, ry, colW, 44, { size: 13.5 });
    ry += 44 + 10;
    button('home2', T().home, Rx, ry, colW, 44, { size: 13.5 });
  }

  function drawCard(v) {
    const c = v.card;
    if (!c) return;
    if (isWide(v)) { drawCardWide(v, c); return; }
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 16, 380);
    const x = (w - cw) / 2;
    const px = x + 22;
    const pw = cw - 44;

    ctx.save();
    ctx.fillStyle = 'rgba(3,6,14,0.74)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // 先排版，算出卡片高度
    const parts = [];
    let cy = 26;
    if (c.kind === 'brief') {
      parts.push(['label', cy + 12]); cy += 30;
      parts.push(['name', cy + 34]); cy += 46;
      const bl = wrap(c.brief, pw, 12.5, '400');
      bl.forEach((ln, i) => parts.push(['text', cy + 18 + i * 20, ln]));
      cy += bl.length * 20 + 16;
      // 胜负条件独立一行，进局之前必须看得见
      if (c.rule) {
        const rl = wrap(c.rule, pw - 8, 11.5, '600');
        rl.slice(0, 3).forEach((ln, i) => parts.push(['rule', cy + 14 + i * 18, ln]));
        cy += Math.min(3, rl.length) * 18 + 18;
      }
      parts.push(['diff', cy]); cy += 34 + 14;
      // 三档各一行真参数（深度 / 每手思考时间 / 会不会失误），选哪档一眼看得出差别
      parts.push(['diffRows', cy]); cy += 3 * 16 + 10;
      parts.push(['btn', cy, 'cardOk', T().begin, 50]); cy += 50 + 10;
      parts.push(['btn', cy, 'exitRun', T().exitRun, 40]); cy += 40 + 22;
    } else if (c.kind === 'clear') {
      parts.push(['big', cy + 42, T().win, GOLD]); cy += 50;
      parts.push(['stats', cy]); cy += 44;
      if (c.mine > 0) { parts.push(['why', cy + 8, T().moves + ' ' + c.mine]); cy += 24; }
      parts.push(['label', cy + 10, T().boonPick]); cy += 26;
      (c.boons || []).forEach((b, i) => {
        parts.push(['boon', cy, b, i]);
        cy += 124;
      });
      const nl = wrap(T().rewardNote, pw, 9.5, '400');
      nl.slice(0, 3).forEach((ln, i) => parts.push(['note', cy + 6 + i * 13, ln]));
      cy += Math.min(3, nl.length) * 13 + 14;
      parts.push(['btn', cy, 'nights', T().nightsTitle, 40]); cy += 40 + 20;
    } else if (c.kind === 'lwin') {
      parts.push(['big', cy + 40, '✦', GOLD]); cy += 46;
      parts.push(['label', cy + 10, T().lessonLearned]); cy += 24;
      parts.push(['name', cy + 26, c.name]); cy += 38;
      if (c.next) { parts.push(['btn', cy, 'lnext', T().lessonNext, 50]); cy += 50 + 10; }
      parts.push(['btn', cy, 'lretry', T().lessonRetry, 44]); cy += 44 + 10;
      parts.push(['btn', cy, 'lback', T().lessonAll, 44]); cy += 44 + 22;
    } else if (c.kind === 'fail') {
      parts.push(['big', cy + 42, T().lose, '#c9d2e6']); cy += 50;
      parts.push(['stats', cy]); cy += 44;
      // 第一行必须是「为什么结束」，然后才是关卡说明
      if (c.why) {
        const wl = wrap(c.why, pw, 14, '600');
        wl.slice(0, 3).forEach((ln, i) => parts.push(['reason', cy + 16 + i * 21, ln]));
        cy += Math.min(3, wl.length) * 21 + 16;
      }
      const bl = wrap(c.brief || '', pw, 11.5, '400');
      bl.slice(0, 3).forEach((ln, i) => parts.push(['text', cy + 14 + i * 18, ln]));
      cy += Math.min(3, bl.length) * 18 + 22;
      parts.push(['btn', cy, 'retryNight', T().retry, 50]); cy += 50 + 10;
      parts.push(['btn', cy, 'nights', T().nightsTitle, 42]); cy += 42 + 10;
      parts.push(['btn', cy, 'home2', T().home, 42]); cy += 42 + 22;
    } else {
      parts.push(['big', cy + 42, T().runDone, GOLD]); cy += 50;
      parts.push(['stats', cy]); cy += 44;
      parts.push(['label', cy + 12, T().clearedWord]); cy += 24;
      parts.push(['num', cy + 30, c.cleared + ' / ' + c.total]); cy += 42;
      (c.boons || []).forEach((b, i) => {
        parts.push(['icon', cy + 14, b.icon, i]);
      });
      cy += 34;
      parts.push(['btn', cy, 'againRun', T().againRun, 50]); cy += 50 + 10;
      parts.push(['btn', cy, 'nights', T().nightsTitle, 42]); cy += 42 + 10;
      parts.push(['btn', cy, 'home2', T().home, 42]); cy += 42 + 22;
    }
    const ch = Math.min(cy, h - 32);
    const py = Math.max(16, (h - ch) / 2);

    ctx.save();
    roundRect(x, py, cw, ch, 22);
    ctx.fillStyle = 'rgba(9,14,30,0.97)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,197,122,0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(232,197,122,0.55)';
    ctx.fillRect(w / 2 - 22, py + 12, 44, 1);

    const boonCount = (c.boons || []).length;
    for (const pt of parts) {
      const y0 = py + pt[1];
      if (pt[0] === 'label') {
        text(pt[2] == null ? nightLabel(v.night, T()) : pt[2], w / 2, y0, {
          size: 10, align: 'center', color: GOLD, spacing: 2.2,
        });
      } else if (pt[0] === 'name') {
        text(c.name, w / 2, y0, { size: 32, align: 'center', serif: true, weight: '600', color: CREAM });
      } else if (pt[0] === 'big') {
        text(pt[2], w / 2, y0, { size: 36, align: 'center', serif: true, weight: '600', color: pt[3] });
      } else if (pt[0] === 'num') {
        text(pt[2], w / 2, y0, { size: 30, align: 'center', serif: true, weight: '600', color: CREAM });
      } else if (pt[0] === 'text') {
        text(pt[2], w / 2, y0, { size: 12.5, align: 'center', color: 'rgba(244,232,205,0.78)' });
      } else if (pt[0] === 'rule') {
        text(pt[2], w / 2, y0, { size: 11.5, align: 'center', color: TEAL, weight: '600' });
      } else if (pt[0] === 'note') {
        text(pt[2], w / 2, y0, { size: 9.5, align: 'center', color: 'rgba(244,232,205,0.45)' });
      } else if (pt[0] === 'why') {
        text(pt[2], w / 2, y0, { size: 11.5, align: 'center', color: DIM, spacing: 1.1 });
      } else if (pt[0] === 'reason') {
        text(pt[2], w / 2, y0, { size: 14, align: 'center', color: '#f0c9a4', weight: '600', serif: true });
      } else if (pt[0] === 'icon') {
        text(pt[2], w / 2 - (boonCount - 1) * 18 + pt[3] * 36, y0, {
          size: 18, align: 'center', color: GOLD, alpha: 0.9,
        });
      } else if (pt[0] === 'diff') {
        const labels = [T().d0, T().d1, T().d2];
        const sw = (pw - 16) / 3;
        labels.forEach((lb, i) => {
          const on = i === c.difficulty;
          const sx = px + i * (sw + 8);
          ctx.save();
          roundRect(sx, y0, sw, 34, 11);
          ctx.fillStyle = on ? 'rgba(232,197,122,0.18)' : 'rgba(255,255,255,0.04)';
          ctx.fill();
          ctx.strokeStyle = on ? 'rgba(232,197,122,0.7)' : 'rgba(244,232,205,0.14)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
          text(lb, sx + sw / 2, y0 + 17, {
            size: 11, align: 'center', baseline: 'middle', color: on ? GOLD : DIM,
          });
          hits.push({ id: 'diff:' + i, x: sx, y: y0, w: sw, h: 34 });
        });
      } else if (pt[0] === 'diffRows') {
        /* 每一档都把「读几层 / 每手想多久 / 会不会放水」写出来。
           以前只有一句定性描述，玩家看不出三档到底差在哪。 */
        const rows = c.diffRows || [{ depth: 2, ms: 60 }, { depth: 3, ms: 140 }, { depth: 4, ms: 260 }];
        rows.forEach((pr, i) => {
          const k = i;
          const on = (c.difficulty == null ? 1 : c.difficulty) === k;
          const line = (T().diffLine || '')
            .replace('{name}', T()['d' + k])
            .replace('{d}', String(pr.depth))
            .replace('{ms}', (pr.ms / 1000).toFixed(2))
            .replace('{slip}', T()['slip' + k] || '');
          text(line, w / 2, y0 + i * 16, {
            size: 9.5, align: 'center', color: on ? GOLD : 'rgba(244,232,205,0.42)',
            weight: on ? '600' : '400',
          });
          // 这三行只是把每档参数写出来；选档的命中框是上面那排 chip（整块 44 高），
          // 这里不再叠 15 高的窄命中框——太窄的命中框手指点不中
          void k;
        });
      } else if (pt[0] === 'btn') {
        button(pt[2], pt[3], px, y0, pw, pt[4], {
          primary: pt[2] === 'cardOk' || pt[2] === 'retryNight' || pt[2] === 'againRun' || pt[2] === 'lnext',
          size: pt[4] > 46 ? 15.5 : 13.5,
          serif: pt[4] > 46,
        });
      } else if (pt[0] === 'stats') {
        // 一局的账：用时 / 步数 / 双方吃子（与自由对弈结算卡同一套字段）
        const st = c.stat || {};
        const secs = Math.max(0, st.secs || 0);
        const clock = Math.floor(secs / 60) + ':' + String(Math.floor(secs % 60)).padStart(2, '0');
        const cells = [
          [T().elapsedWord, clock],
          [T().movesWord, String(st.ply || 0)],
          [T().capturesWord, (st.w || 0) + ' : ' + (st.b || 0)],
        ];
        const cwid = pw / 3;
        cells.forEach((cell, i) => {
          const cx2 = px + cwid * i + cwid / 2;
          text(cell[1], cx2, y0 + 16, { size: 17, align: 'center', color: CREAM, serif: true, weight: '600' });
          text(cell[0], cx2, y0 + 33, { size: 9, align: 'center', color: DIM, spacing: 1.1 });
        });
        ctx.fillStyle = 'rgba(232,197,122,0.2)';
        ctx.fillRect(px + cwid, y0 + 2, 1, 34);
        ctx.fillRect(px + cwid * 2, y0 + 2, 1, 34);
      } else if (pt[0] === 'boon') {
        const b = pt[2];
        const on = c.picked === pt[3];
        ctx.save();
        roundRect(px, y0, pw, 104, 16);
        ctx.fillStyle = on ? 'rgba(232,197,122,0.16)' : 'rgba(255,255,255,0.045)';
        ctx.fill();
        ctx.strokeStyle = on ? 'rgba(232,197,122,0.85)' : 'rgba(244,232,205,0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        text(b.icon, px + 26, y0 + 52, {
          size: 22, align: 'center', baseline: 'middle', color: GOLD,
        });
        text(b.name, px + 50, y0 + 36, { size: 14, serif: true, weight: '600', color: CREAM });
        // 这张星象是整夜生效、还是每夜一次？能不能叠？直接写在名字右边
        if (b.tag) {
          const tw = measure(b.tag, 9, '600') + 14;
          ctx.save();
          roundRect(px + pw - tw - 12, y0 + 24, tw, 18, 9);
          ctx.fillStyle = 'rgba(232,197,122,0.14)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(232,197,122,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
          text(b.tag, px + pw - tw / 2 - 12, y0 + 34, {
            size: 9, align: 'center', color: GOLD, weight: '600',
          });
        }
        wrap(b.desc, pw - 68, 10.5, '400').slice(0, 3).forEach((ln, k) => {
          text(ln, px + 50, y0 + 58 + k * 15, { size: 10.5, color: 'rgba(244,232,205,0.66)' });
        });
        hits.push({ id: 'boon:' + pt[3], x: px, y: y0, w: pw, h: 104 });
      }
    }
  }

  function sheet(w, h, cw, wantH) {
    ctx.fillStyle = 'rgba(4,7,18,0.82)';
    ctx.fillRect(0, 0, w, h);
    const panelH = Math.min(h * 0.68, wantH || 300);
    const px = (w - cw) / 2;
    const py = (h - panelH) / 2;
    ctx.save();
    roundRect(px, py, cw, panelH, 20);
    ctx.fillStyle = 'rgba(9,14,30,0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,197,122,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    // 顶部一笔金色
    ctx.fillStyle = 'rgba(232,197,122,0.55)';
    ctx.fillRect(w / 2 - 22, py + 18, 44, 1);
    return { py, panelH };
  }

  /* 横屏结算卡：面板矮、按钮并排一行 */
  function drawResultWide(v) {
    const { w, h, safe } = v;
    const cw = Math.min(w - safe.left - safe.right - 48, 600);
    const px = (w - cw) / 2;
    const wantH = 236;
    const { py, panelH } = sheetWide(v, cw, wantH);
    const title = v.result.win ? T().win : v.result.draw ? T().draw : T().lose;
    text(title, w / 2, py + 62, {
      size: 46, align: 'center', serif: true, weight: '600',
      color: v.result.win ? GOLD : v.result.draw ? CREAM : '#c9d2e6',
    });
    const rr = v.result.reason;
    const reason = v.result.giveUp ? T().resign
      : rr === 'mate' ? T().mate
        : rr === 'stale' ? T().stale
          : rr === 'fifty' ? T().fifty
            : rr === 'repetition' ? T().repetition
              : rr === 'material' ? T().material
                : rr === 'agreement' ? T().agreement
                  : rr === 'resign' ? T().resign : '';
    if (reason) text(reason, w / 2, py + 84, { size: 11, align: 'center', color: DIM, spacing: 1.6 });
    statRow(w / 2, py + 98, cw - 80, v.result.elapsed || 0, v.ply || 0, v.result.w || 0, v.result.b || 0);
    const bx = px + 24;
    const bw = cw - 48;
    const half = (bw - 10) / 2;
    button('again', T().again, bx, py + panelH - 68, half, 50, { primary: true, size: 15.5, serif: true });
    button('home', T().home, bx + half + 10, py + panelH - 68, half, 50, { size: 14 });
  }

  function drawResult(v) {
    if (isWide(v)) { drawResultWide(v); return; }
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 24, 360);
    const { py, panelH } = sheet(w, h, cw, 356);

    const title = v.result.win ? T().win : v.result.draw ? T().draw : T().lose;
    text(title, w / 2, py + 92, {
      size: 52, align: 'center', serif: true, weight: '600',
      color: v.result.win ? GOLD : v.result.draw ? CREAM : '#c9d2e6',
    });

    // 一句话说清怎么结束的：将死 / 逼和 / 五十步 / 三次重复 / 子力不足 / 协议和 / 认输
    const rr = v.result.reason;
    const reason = v.result.giveUp ? T().resign
      : rr === 'mate' ? T().mate
        : rr === 'stale' ? T().stale
          : rr === 'fifty' ? T().fifty
            : rr === 'repetition' ? T().repetition
              : rr === 'material' ? T().material
                : rr === 'agreement' ? T().agreement
                  : rr === 'resign' ? T().resign : '';
    if (reason) text(reason, w / 2, py + 126, { size: 11.5, align: 'center', color: DIM, spacing: 1.6 });

    // 一局的账：用时 / 步数 / 双方吃子数
    const secs = Math.max(0, v.result.elapsed || 0);
    const clock = Math.floor(secs / 60) + ':' + String(Math.floor(secs % 60)).padStart(2, '0');
    const cells = [
      [T().elapsedWord, clock],
      [T().movesWord, String(v.ply || 0)],
      [T().capturesWord, (v.result.w || 0) + ' : ' + (v.result.b || 0)],
    ];
    const sx = (w - cw) / 2;
    const cwid = cw / 3;
    cells.forEach((c, i) => {
      const cx = sx + cwid * i + cwid / 2;
      text(c[1], cx, py + 184, { size: 19, align: 'center', color: CREAM, serif: true, weight: '600' });
      text(c[0], cx, py + 204, { size: 9.5, align: 'center', color: DIM, spacing: 1.2 });
    });
    ctx.fillStyle = 'rgba(232,197,122,0.22)';
    ctx.fillRect(sx + cwid, py + 166, 1, 40);
    ctx.fillRect(sx + cwid * 2, py + 166, 1, 40);

    const bx = (w - cw) / 2 + 22;
    const bw = cw - 44;
    button('again', T().again, bx, py + panelH - 132, bw, 50, { primary: true, size: 16, serif: true });
    button('home', T().home, bx, py + panelH - 72, bw, 44, { size: 14 });
  }

  /* 横屏暂停菜单：两列（左：继续 / 难度 / 悔棋 / 回首页；右：认输·求和 / 重开 / 夜列表 / 玩法·教学） */
  function drawMenuWide(v) {
    const { w, h, safe } = v;
    const cw = Math.min(w - safe.left - safe.right - 48, 680);
    const px = (w - cw) / 2;
    const pw = cw - 48;
    const colGap = 22;
    const colW = (pw - colGap) / 2;
    const Lx = px + 24;
    const Rx = px + 24 + colW + colGap;
    const canDraw = !!v.canDraw;
    const canResign = !v.lesson;
    const canUndo = !!v.canUndoMenu;
    const diffRow = v.inRun ? 0 : 1;

    const leftH = 48 + (diffRow ? 10 + 44 + 16 : 0) + (canUndo ? 10 + 44 + 26 : 0) + 10 + 44;
    const rightH = (canDraw ? 44 + 10 : canResign ? 44 + 10 : 0) + 44 + 10
      + (v.inRun ? 44 + 10 : 0) + 44 + 10 + 44;
    const panelH = Math.min(h - safe.top - safe.bottom - 16, 54 + Math.max(leftH, rightH) + 20);
    const { py } = sheetWide(v, cw, panelH);
    text(T().pause, w / 2, py + 40, { size: 19, align: 'center', serif: true, color: CREAM, weight: '600' });

    let ly = py + 56;
    button('resume', T().resume, Lx, ly, colW, 48, { primary: true, size: 15 });
    ly += 58;
    if (!v.inRun) {
      const cur = v.aiDiff == null ? 0 : v.aiDiff;
      const cw3 = (colW - 16) / 3;
      [T().d0, T().d1, T().d2].forEach((lb, i) => {
        const on = i === cur;
        const cx = Lx + i * (cw3 + 8);
        ctx.save();
        roundRect(cx, ly, cw3, 34, 11);
        ctx.fillStyle = on ? 'rgba(232,197,122,0.18)' : 'rgba(255,255,255,0.045)';
        ctx.fill();
        ctx.strokeStyle = on ? 'rgba(232,197,122,0.7)' : 'rgba(244,232,205,0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        text(lb, cx + cw3 / 2, ly + 17, {
          size: 11, align: 'center', baseline: 'middle', color: on ? GOLD : DIM,
        });
        hits.push({ id: 'hdiff:' + i, x: cx, y: ly - 5, w: cw3, h: 44 });
      });
      text(T()['d' + cur + 'n'] || '', Lx + colW / 2, ly + 46, {
        size: 9.5, align: 'center', color: 'rgba(244,232,205,0.5)',
      });
      ly += 74;
    }
    if (canUndo) {
      button('undo', T().undoBtn, Lx, ly, colW, 44, { size: 13.5 });
      ly += 46;
      wrap(T().undoHint, colW - 8, 9, '400').slice(0, 2)
        .forEach((ln, i) => text(ln, Lx + colW / 2, ly + 10 + i * 12, { size: 9, align: 'center', color: DIM }));
      ly += 28;
    }
    button('home2', T().home, Lx, ly, colW, 44, { size: 14 });

    let ry = py + 56;
    if (canDraw) {
      const hw = (colW - 10) / 2;
      button('offerDraw', T().drawOffer, Rx, ry, hw, 44, { size: 12.5 });
      button('resign', T().resignBtn, Rx + hw + 10, ry, hw, 44, { size: 12.5 });
      ry += 54;
    } else if (canResign) {
      button('resign', T().resignBtn, Rx, ry, colW, 44, { size: 13 });
      ry += 54;
    }
    button('restart', T().restart, Rx, ry, colW, 44, { size: 14 });
    ry += 54;
    if (v.inRun) {
      button('nights', T().nightsTitle, Rx, ry, colW, 44, { size: 13.5 });
      ry += 54;
    }
    const hw2 = (colW - 10) / 2;
    button('how2', T().how, Rx, ry, hw2, 44, { size: 13 });
    button('lessonMenu', T().lessonsBtn, Rx + hw2 + 10, ry, hw2, 44, { size: 13 });
  }

  function drawMenu(v) {
    if (isWide(v)) { drawMenuWide(v); return; }
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 24, 360);
    // 自由对弈才有「求和 / 认输」；远征里认输 = 放弃这一夜，和棋不存在
    const canDraw = !!v.canDraw;
    const canResign = !v.lesson;
    const canUndo = !!v.canUndoMenu;
    // 自由对弈多一行「难度三档」（远征里难度在夜卡上选，不在这里重复）
    const diffRow = v.inRun ? 0 : 74;
    const base = (canDraw ? 470 : (v.inRun ? 462 : (canResign ? 412 : 360))) + diffRow;
    const { py, panelH } = sheet(w, h, cw, base + (canUndo ? 76 : 0));
    text(T().pause, w / 2, py + 52, { size: 20, align: 'center', serif: true, color: CREAM, weight: '600' });

    const bx = (w - cw) / 2 + 22;
    const bw = cw - 44;
    let by = py + 88;
    button('resume', T().resume, bx, by, bw, 48, { primary: true, size: 15 });
    by += 58;
    if (!v.inRun) {
      // 打着打着发现对面太狠，随时能降档，不用退回首页重开
      const cur = v.aiDiff == null ? 0 : v.aiDiff;
      const cw3 = (bw - 16) / 3;
      [T().d0, T().d1, T().d2].forEach((lb, i) => {
        const on = i === cur;
        const cx = bx + i * (cw3 + 8);
        ctx.save();
        roundRect(cx, by, cw3, 34, 11);
        ctx.fillStyle = on ? 'rgba(232,197,122,0.18)' : 'rgba(255,255,255,0.045)';
        ctx.fill();
        ctx.strokeStyle = on ? 'rgba(232,197,122,0.7)' : 'rgba(244,232,205,0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        text(lb, cx + cw3 / 2, by + 17, {
          size: 11, align: 'center', baseline: 'middle', color: on ? GOLD : DIM,
        });
        hits.push({ id: 'hdiff:' + i, x: cx, y: by, w: cw3, h: 34 });
      });
      text(T()['d' + cur + 'n'] || '', w / 2, by + 46, {
        size: 9.5, align: 'center', color: 'rgba(244,232,205,0.5)',
      });
      by += 74;
    }
    // 悔棋：回滚到「你上一次行动之前」，对手之后的应手一起作废
    if (canUndo) {
      button('undo', T().undoBtn, bx, by, bw, 42, { size: 13.5 });
      by += 44;
      wrap(T().undoHint, bw - 8, 9.5, '400').slice(0, 2)
        .forEach((ln, i) => text(ln, w / 2, by + i * 13, { size: 9.5, align: 'center', color: DIM }));
      by += 30;
    }
    if (canDraw) {
      const hw = (bw - 10) / 2;
      button('offerDraw', T().drawOffer, bx, by, hw, 42, { size: 12.5 });
      button('resign', T().resignBtn, bx + hw + 10, by, hw, 42, { size: 12.5 });
      by += 52;
    } else if (canResign) {
      // 远征里没有和棋，但认输（= 放弃这一夜）必须随时能按
      button('resign', T().resignBtn, bx, by, bw, 42, { size: 13 });
      by += 52;
    }
    button('restart', T().restart, bx, by, bw, 42, { size: 14 });
    by += 52;
    // 远征里可以直接回去挑别的夜晚，不用退到首页再进来
    if (v.inRun) {
      button('nights', T().nightsTitle, bx, by, bw, 42, { size: 13.5 });
      by += 52;
    }
    const hw2 = (bw - 10) / 2;
    button('how2', T().how, bx, by, hw2, 42, { size: 13 });
    button('lessonMenu', T().lessonsBtn, bx + hw2 + 10, by, hw2, 42, { size: 13 });
    by += 52;
    button('home2', T().home, bx, by, bw, 42, { size: 14 });
  }

  function drawPromo(v) {
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 24, 360);
    const { py } = sheet(w, h, cw, 250);
    text(T().promo, w / 2, py + 56, { size: 18, align: 'center', serif: true, color: CREAM, weight: '600' });

    const types = ['q', 'r', 'b', 'n'];
    const bx = (w - cw) / 2 + 22;
    const bw = (cw - 44 - 30) / 4;
    types.forEach((t, i) => {
      button('promo' + t, glyph(t), bx + i * (bw + 10), py + 92, bw, 62, { size: 19, primary: i === 0 });
    });
    const diff = types.some((t) => T().names[t] !== T().letters[t]);
    if (diff) {
      text(types.map((t) => T().names[t]).join('  ·  '), w / 2, py + 176, {
        size: 10.5, align: 'center', color: DIM,
      });
    }
  }

  /* ---------------- 主绘制 ----------------
     弹层叠放顺序：升变 → 菜单 → 结算 → 语言 → 设置
     只有最上层的按钮可点，避免点穿到下面的 HUD 或首页按钮          */

  /* ---------------- 第一课：课程列表 ----------------
     十二个小棋盘，一屏放得下：3 列表格，学完的打勾，下一节会呼吸 */
  /* ---------------- 五个夜晚：列表 ---------------- */
  /* 横屏夜晚列表：3 列 × 2 行，底栏取消，退出按钮挪到右上 */
  function drawNightsWide(v) {
    const { w, h, safe } = v;
    const data = v.nights;
    if (!data) return;
    ctx.fillStyle = 'rgba(3,6,14,0.9)';
    ctx.fillRect(0, 0, w, h);
    const top = safe.top + 6;
    const L = safe.left + 14;
    const R = w - safe.right - 14;
    const inner = R - L;

    text('‹', L + 16, top + 24, { size: 28, color: CREAM, baseline: 'middle' });
    hits.push({ id: 'nightsBack', x: L, y: top, w: 44, h: 44 });
    text(T().nightsTitle, w / 2, top + 22, { size: 20, align: 'center', serif: true, weight: '600', color: CREAM });
    text(T().nightsSub, w / 2, top + 40, { size: 10, align: 'center', color: DIM, alpha: 0.9 });
    const exW = Math.min(170, Math.max(120, inner * 0.22));
    button('exitRun', T().exitRun, R - exW, top, exW, 44, { size: 12 });

    const cols = 3;
    const rows = 2;
    const gap = 10;
    const y0 = top + 54;
    const cw = (inner - gap * (cols - 1)) / cols;
    const avail = h - y0 - safe.bottom - 10;
    const ch = (avail - gap * (rows - 1)) / rows;

    data.items.forEach((it, i) => {
      const x = L + (i % cols) * (cw + gap);
      const y = y0 + Math.floor(i / cols) * (ch + gap);
      const locked = it.locked;
      const cur = it.current && !locked;
      ctx.save();
      roundRect(x, y, cw, ch, 14);
      ctx.fillStyle = cur ? 'rgba(232,197,122,0.12)' : 'rgba(9,14,30,0.88)';
      ctx.fill();
      ctx.strokeStyle = cur ? 'rgba(232,197,122,0.7)' : locked ? 'rgba(244,232,205,0.10)' : 'rgba(244,232,205,0.2)';
      ctx.lineWidth = cur ? 1.5 : 1;
      ctx.stroke();
      ctx.clip();
      text(String(i + 1).padStart(2, '0'), x + 12, y + 20, {
        size: 8.5, color: locked ? 'rgba(232,197,122,0.4)' : GOLD, spacing: 1.2,
      });
      if (it.cleared) text('✓', x + cw - 14, y + 20, { size: 12, align: 'center', color: GOLD, weight: '700' });
      text(ellip(it.name, cw - 46, 15, '600'), x + 34, y + 30, {
        size: 15, serif: true, weight: '600', color: locked ? 'rgba(244,232,205,0.45)' : CREAM,
      });
      const goal = ellip(it.rule || '', cw - 46, 10.5, '500');
      text(goal, x + 34, y + 52, { size: 10.5, color: locked ? 'rgba(244,232,205,0.35)' : TEAL });
      const hint = v.nightsHint && v.nightsHint.i === i && platform.now() < (v.nightsHint.until || 0);
      if (locked) {
        text(ellip(T().nightLocked.replace('{n}', String(i)), cw - 26, 9, '400'), x + cw - 12, y + ch - 14, {
          size: 9, align: 'right', color: hint ? '#f0a48c' : 'rgba(240,164,140,0.8)',
          weight: hint ? '700' : '400',
        });
      } else {
        const dl = wrap(it.detail, cw - 46, 9, '400')[0] || '';
        text(ellip(dl, cw - 46, 9, '400'), x + 34, y + ch - 14, { size: 9, color: 'rgba(244,232,205,0.45)' });
      }
      ctx.restore();
      hits.push({ id: 'night:' + i, x, y, w: cw, h: ch });
    });
  }

  function drawNights(v) {
    if (isWide(v)) { drawNightsWide(v); return; }
    const { w, h, safe } = v;
    const col = column(w);
    const data = v.nights;
    if (!data) return;

    ctx.fillStyle = 'rgba(3,6,14,0.9)';
    ctx.fillRect(0, 0, w, h);

    const top = safe.top + 10;
    text('‹', col.x + 20, top + 26, { size: 30, color: CREAM, baseline: 'middle' });
    hits.push({ id: 'nightsBack', x: col.x + 4, y: top, w: 44, h: 44 });

    text(T().nightsTitle, w / 2, top + 30, { size: 23, align: 'center', serif: true, weight: '600', color: CREAM });
    text(T().nightsSub, w / 2, top + 54, { size: 10.5, align: 'center', color: DIM, alpha: 0.9 });

    const top0 = top + 76;
    const gap = 9;
    const avail = h - top0 - safe.bottom - 46;
    const ch = Math.max(64, Math.min(104, (avail - gap * 4) / 5));
    const blockH = ch * 5 + gap * 4;
    // 卡片整体在剩余空间里居中，别全挤在顶上
    const y0 = top0 + Math.max(0, (avail - blockH) / 2);
    const x0 = col.x + 16;
    const cw = col.w - 32;

    data.items.forEach((it, i) => {
      const y = y0 + i * (ch + gap);
      const locked = it.locked;
      const cur = it.current && !locked;

      ctx.save();
      roundRect(x0, y, cw, ch, 14);
      ctx.fillStyle = cur ? 'rgba(232,197,122,0.12)' : 'rgba(9,14,30,0.88)';
      ctx.fill();
      ctx.strokeStyle = cur ? 'rgba(232,197,122,0.7)' : locked ? 'rgba(244,232,205,0.10)' : 'rgba(244,232,205,0.2)';
      ctx.lineWidth = cur ? 1.5 : 1;
      ctx.stroke();
      // 卡片里的一切都裁在卡内：文案长短不一也不会越过边框
      ctx.clip();

      text(String(i + 1).padStart(2, '0'), x0 + 12, y + 18, {
        size: 8.5, color: locked ? 'rgba(232,197,122,0.4)' : GOLD, spacing: 1.2,
      });
      if (it.cleared) text('✓', x0 + cw - 14, y + 18, { size: 12, align: 'center', color: GOLD, weight: '700' });

      text(it.name, x0 + 34, y + 26, {
        size: 14.5, serif: true, weight: '600', color: locked ? 'rgba(244,232,205,0.45)' : CREAM,
      });
      // 一句话胜负条件：解锁与否都看得见，进局之前就有数
      const goal = ellip((wrap(it.rule, cw - 46, 10.5, '500')[0] || ''), cw - 46, 10.5, '500');
      text(goal, x0 + 34, y + 46, { size: 10.5, color: locked ? 'rgba(244,232,205,0.35)' : TEAL });

      const hint = v.nightsHint && v.nightsHint.i === i && platform.now() < (v.nightsHint.until || 0);
      if (locked) {
        text(T().nightLocked.replace('{n}', String(i)), x0 + cw - 14, y + ch - 14, {
          size: 9, align: 'right', color: hint ? '#f0a48c' : 'rgba(240,164,140,0.8)',
          weight: hint ? '700' : '400',
        });
      } else {
        const dl = wrap(it.detail, cw - 46, 9, '400')[0] || '';
        text(ellip(dl, cw - 46, 9, '400'), x0 + 34, y + ch - 12, { size: 9, color: 'rgba(244,232,205,0.45)' });
      }
      ctx.restore();
      hits.push({ id: 'night:' + i, x: x0, y, w: cw, h: ch });
    });

    button('exitRun', T().exitRun, x0, h - safe.bottom - 40, cw, 40, { size: 12 });
  }

  /* 横屏教学列表：6 列 × 2 行，安全区让开 */
  function drawLessonsWide(v) {
    const { w, h, safe } = v;
    const data = v.lessons;
    if (!data) return;
    ctx.fillStyle = 'rgba(3,6,14,0.86)';
    ctx.fillRect(0, 0, w, h);
    const top = safe.top + 6;
    const L = safe.left + 14;
    const R = w - safe.right - 14;
    const inner = R - L;

    text('‹', L + 16, top + 24, { size: 28, color: CREAM, baseline: 'middle' });
    hits.push({ id: 'lessonsBack', x: L, y: top, w: 44, h: 44 });
    text(T().lessonsTitle, w / 2, top + 22, { size: 20, align: 'center', serif: true, weight: '600', color: CREAM });
    text(T().lessonsSub, w / 2, top + 39, { size: 10, align: 'center', color: DIM, alpha: 0.9 });
    text(T().lessonsProg.replace('{n}', data.done).replace('{m}', data.total),
      R, top + 26, { size: 10, align: 'right', color: GOLD, spacing: 1.6, alpha: 0.9 });
    ctx.save();
    roundRect(L, top + 46, inner, 3, 1.5);
    ctx.fillStyle = 'rgba(244,232,205,0.16)';
    ctx.fill();
    roundRect(L, top + 46, Math.max(3, inner * (data.done / Math.max(1, data.total))), 3, 1.5);
    ctx.fillStyle = 'rgba(232,197,122,0.9)';
    ctx.fill();
    ctx.restore();

    const cols = 6;
    const gap = 8;
    const y0 = top + 58;
    const cw = (inner - gap * (cols - 1)) / cols;
    const rows = Math.max(1, Math.ceil(data.items.length / cols));
    const avail = h - y0 - safe.bottom - 10;
    const ch = (avail - gap * (rows - 1)) / rows;

    data.items.forEach((it, i) => {
      const x = L + (i % cols) * (cw + gap);
      const y = y0 + Math.floor(i / cols) * (ch + gap);
      const fresh = it.fresh && !it.done;
      const breathe = fresh ? 0.5 + Math.sin((v.t || 0) * 2.4) * 0.5 : 0;
      ctx.save();
      roundRect(x, y, cw, ch, 14);
      ctx.fillStyle = it.done ? 'rgba(232,197,122,0.10)' : 'rgba(9,14,30,0.88)';
      ctx.fill();
      ctx.strokeStyle = fresh
        ? 'rgba(232,197,122,' + (0.5 + breathe * 0.45) + ')'
        : it.done ? 'rgba(232,197,122,0.5)' : 'rgba(244,232,205,0.14)';
      ctx.lineWidth = fresh ? 1.6 : 1;
      ctx.stroke();
      ctx.restore();
      text(String(i + 1).padStart(2, '0'), x + 10, y + 17, {
        size: 8.5, color: GOLD, spacing: 1.2, alpha: it.done ? 0.55 : 0.85,
      });
      text(glyph(it.type), x + cw / 2, y + ch * 0.40, {
        size: Math.min(30, cw * 0.38), align: 'center', baseline: 'middle',
        color: it.done ? GOLD : CREAM, alpha: it.done ? 0.95 : 0.9,
      });
      const nameLines = wrap(it.title, cw - 12, 10.5, '600').slice(0, 1);
      text(nameLines[0], x + cw / 2, y + ch - 32, {
        size: 11, align: 'center', color: CREAM, weight: '600',
      });
      const subLines = wrap(it.sub, cw - 14, 8.5, '400').slice(0, 2);
      subLines.forEach((ln, k) => {
        text(ln, x + cw / 2, y + ch - 18 + k * 10.5, {
          size: 8.5, align: 'center', color: 'rgba(244,232,205,0.55)',
        });
      });
      if (it.done) text('✓', x + cw - 13, y + 18, { size: 12, align: 'center', color: GOLD, weight: '700' });
      hits.push({ id: 'lesson:' + i, x, y, w: cw, h: ch });
    });
  }

  function drawLessons(v) {
    if (isWide(v)) { drawLessonsWide(v); return; }
    const { w, h, safe } = v;
    const col = column(w);
    const data = v.lessons;
    if (!data) return;

    ctx.fillStyle = 'rgba(3,6,14,0.86)';
    ctx.fillRect(0, 0, w, h);

    const top = safe.top + 10;
    text('‹', col.x + 20, top + 26, { size: 30, color: CREAM, baseline: 'middle' });
    hits.push({ id: 'lessonsBack', x: col.x + 4, y: top, w: 44, h: 44 });

    text(T().lessonsTitle, w / 2, top + 30, { size: 23, align: 'center', serif: true, weight: '600', color: CREAM });
    text(T().lessonsSub, w / 2, top + 52, { size: 10.5, align: 'center', color: DIM, alpha: 0.9 });
    text(T().lessonsProg.replace('{n}', data.done).replace('{m}', data.total),
      w / 2, top + 72, { size: 9.5, align: 'center', color: GOLD, spacing: 1.6, alpha: 0.9 });

    // 进度细线
    const pw0 = col.w - 64;
    const px0 = col.x + 32;
    ctx.save();
    roundRect(px0, top + 84, pw0, 3, 1.5);
    ctx.fillStyle = 'rgba(244,232,205,0.16)';
    ctx.fill();
    roundRect(px0, top + 84, Math.max(3, pw0 * (data.done / Math.max(1, data.total))), 3, 1.5);
    ctx.fillStyle = 'rgba(232,197,122,0.9)';
    ctx.fill();
    ctx.restore();

    const gap = 10;
    const cols = 3;
    const cw = (col.w - 32 - gap * (cols - 1)) / cols;
    const yTop = top + 100;
    const avail = h - yTop - safe.bottom - 12;
    // 12 课 = 4 行：行数跟着课数算，别写死 3 行，否则底下空出一大块
    const rows = Math.max(1, Math.ceil(data.items.length / cols));
    const ch = Math.max(74, Math.min(146, (avail - gap * (rows - 1)) / rows));
    const blockH = rows * ch + gap * (rows - 1);
    const y0 = yTop + Math.max(0, (avail - blockH) * 0.22);
    const x0 = col.x + 16;

    data.items.forEach((it, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = x0 + c * (cw + gap);
      const y = y0 + r * (ch + gap);
      const fresh = it.fresh && !it.done;
      const breathe = fresh ? 0.5 + Math.sin((v.t || 0) * 2.4) * 0.5 : 0;

      ctx.save();
      roundRect(x, y, cw, ch, 14);
      ctx.fillStyle = it.done ? 'rgba(232,197,122,0.10)' : 'rgba(9,14,30,0.88)';
      ctx.fill();
      ctx.strokeStyle = fresh
        ? 'rgba(232,197,122,' + (0.5 + breathe * 0.45) + ')'
        : it.done ? 'rgba(232,197,122,0.5)' : 'rgba(244,232,205,0.14)';
      ctx.lineWidth = fresh ? 1.6 : 1;
      ctx.stroke();
      ctx.restore();

      text(String(i + 1).padStart(2, '0'), x + 11, y + 17, {
        size: 8.5, color: GOLD, spacing: 1.2, alpha: it.done ? 0.55 : 0.85,
      });

      text(glyph(it.type), x + cw / 2, y + ch * 0.40, {
        size: Math.min(34, cw * 0.38), align: 'center', baseline: 'middle',
        color: it.done ? GOLD : CREAM, alpha: it.done ? 0.95 : 0.9,
      });

      const nameLines = wrap(it.title, cw - 12, 11, '600').slice(0, 1);
      text(nameLines[0], x + cw / 2, y + ch - 34, {
        size: 11.5, align: 'center', color: CREAM, weight: '600',
      });
      const subLines = wrap(it.sub, cw - 14, 8.5, '400').slice(0, 2);
      subLines.forEach((ln, k) => {
        text(ln, x + cw / 2, y + ch - 19 + k * 11, {
          size: 8.5, align: 'center', color: 'rgba(244,232,205,0.55)',
        });
      });

      if (it.done) {
        text('✓', x + cw - 14, y + 18, { size: 12, align: 'center', color: GOLD, weight: '700' });
      }

      hits.push({ id: 'lesson:' + i, x, y, w: cw, h: ch });
    });
  }

  /* ---------------- 第一课：棋盘上方的教练卡 ---------------- */
  function coachBox(v) {
    const col = column(v.w);
    const cw = Math.min(col.w - 24, 420);
    return { cw, x: (v.w - cw) / 2, lines: wrap(v.lesson.aim, cw - 64, 11.5, '400').slice(0, 4) };
  }

  function coachH(v) {
    return 50 + coachBox(v).lines.length * 16 + 22;
  }

  function drawCoach(v) {
    const { safe } = v;
    const L2 = v.lesson;
    const { cw, x, lines } = coachBox(v);
    const y = safe.top + 54;
    const ph = coachH(v);
    const pad = 16;

    ctx.save();
    roundRect(x, y, cw, ph, 16);
    ctx.fillStyle = 'rgba(9,14,30,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,197,122,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(232,197,122,0.8)';
    ctx.fillRect(x + 0.5, y + 14, 2, ph - 28);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x + 32, y + 27, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232,197,122,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,197,122,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    text(glyph(L2.type), x + 32, y + 28, {
      size: 15, align: 'center', baseline: 'middle', color: GOLD, weight: '600',
    });

    text(L2.title, x + 56, y + 34, { size: 15, serif: true, weight: '600', color: CREAM });
    if (L2.steps > 1) {
      // 多步课必须一眼看出走到第几步，别让人以为一步就该过关
      text(T().stepOf.replace('{a}', String(L2.step)).replace('{b}', String(L2.steps)),
        x + cw - pad, y + 34, { size: 10.5, align: 'right', color: GOLD, weight: '600' });
    }

    lines.forEach((ln, i) => {
      text(ln, x + pad, y + 56 + i * 16, { size: 11.5, color: 'rgba(244,232,205,0.82)' });
    });

    const fy = y + ph - 14;
    for (let i = 0; i < L2.steps; i++) {
      ctx.beginPath();
      ctx.arc(x + pad + 4 + i * 12, fy, i === L2.step - 1 ? 3.4 : 2.4, 0, Math.PI * 2);
      ctx.fillStyle = i < L2.step ? 'rgba(232,197,122,0.95)' : 'rgba(244,232,205,0.26)';
      ctx.fill();
    }

    text(T().lessonSkip, x + cw - pad, fy + 1, {
      size: 9.5, align: 'right', baseline: 'middle', color: DIM,
    });
    hits.push({ id: 'lskip', x: x + cw - pad - 66, y: fy - 12, w: 66, h: 24 });

    text(T().lessonRetry, x + cw - pad - 76, fy + 1, {
      size: 9.5, align: 'right', baseline: 'middle', color: DIM,
    });
    hits.push({ id: 'lretry', x: x + cw - pad - 76 - 56, y: fy - 12, w: 56, h: 24 });
    void pad;
  }

  function draw(v) {
    paintedToast = null;
    const { w, h } = v;
    ctx.clearRect(0, 0, w, h);
    hits.length = 0;

    if (v.screen === 'home') {
      if (!v.langMenu) drawHome(v);
    } else if (v.screen === 'how') {
      drawHow(v);
    } else if (v.screen === 'lessons') {
      drawLessons(v);
    } else if (v.screen === 'nights') {
      drawNights(v);
    } else if (v.screen === 'game') {
      drawGame(v);
    }

    const layers = [];
    if (v.screen === 'game') {
      if (v.promo) layers.push(drawPromo);
      if (v.menu) layers.push(drawMenu);
      if (v.result) layers.push(drawResult);
      if (v.card) layers.push(drawCard);
    }
    if (v.langMenu) layers.push(drawLang);
    if (v.opts) layers.push(drawOpts);

    if (layers.length) {
      let topStart = hits.length;
      for (const fn of layers) {
        topStart = hits.length;
        fn(v);
      }
      hits.splice(0, topStart);
    }

    /* 触控目标下限：命中框小于 44 的（顶栏 30、难度 chip 32、音量条、mute 32×40…）
       以视觉中心为轴撑到 44，画面一个像素不动，只是可点区域变大。
       撑完夹回屏内（且不压进安全区），免得把目标伸到刘海或屏幕外。 */
    const safe = v.safe || { top: 0, bottom: 0, left: 0, right: 0 };
    for (const b of hits) {
      if (b.h < 44) {
        const c = b.y + b.h / 2;
        b.h = 44;
        b.y = Math.max(safe.top, Math.min(h - safe.bottom - 44, c - 22));
      }
      if (b.w < 44) {
        const c = b.x + b.w / 2;
        b.w = 44;
        b.x = Math.max(safe.left, Math.min(w - safe.right - 44, c - 22));
      }
    }

    /* 键盘焦点：Tab 选中的命中框套一圈金边（画在框外 3px，不盖住原按钮） */
    if (v.kbFocus) {
      const b = hits.find((x) => x.id === v.kbFocus);
      if (b) {
        ctx.save();
        roundRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6, 10);
        ctx.strokeStyle = 'rgba(232,197,122,0.95)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(232,197,122,0.22)';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      }
    }

    /* 键盘棋盘光标：四角括号 + 极淡填充，和发光的手势点击区分开 */
    if (v.kbSqAt && v.screen === 'game' && !v.fade) {
      const [sx, sy, sr] = v.kbSqAt;
      const r = Math.max(14, Math.min(sr || 22, 46));
      const k = r * 0.46;
      ctx.save();
      roundRect(sx - r, sy - r, r * 2, r * 2, 4);
      ctx.fillStyle = 'rgba(232,197,122,0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,197,122,0.95)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'square';
      for (const [ax, ay] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(sx + ax * r, sy + ay * r - ay * k);
        ctx.lineTo(sx + ax * r, sy + ay * r);
        ctx.lineTo(sx + ax * r - ax * k, sy + ay * r);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* 首屏加载指示
       贴图一到（view.loading 变 false）就消失。 */
    if (v.loading && v.screen === 'home' && !v.fade) {
      const tt = (v.t || 0) * 3.2;
      for (let i = 0; i < 3; i++) {
        const a = 0.5 + 0.5 * Math.sin(tt - i * 0.7);
        ctx.beginPath();
        ctx.arc(w / 2 - 14 + i * 14, h - safe.bottom - 18, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(232,197,122,' + (0.25 + 0.65 * a).toFixed(3) + ')';
        ctx.fill();
      }
    }

    /* 显卡上下文丢了：顶部压一条提示，恢复后自己消失 */
    if (v.ctxLost) {
      ctx.save();
      const bh = 40;
      const by = safe.top + 10;
      const bw = Math.min(w - safe.left - safe.right - 32, 320);
      roundRect((w - bw) / 2, by, bw, bh, 12);
      ctx.fillStyle = 'rgba(9,14,30,0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,197,122,0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      text(T().ctxLost, w / 2, by + bh / 2 + 1, { size: 12, align: 'center', baseline: 'middle', color: CREAM });
    }

    // 场景切换的遮罩（压暗 → 换场 → 亮回来），永远画在最上面
    if (v.fade) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, v.fade));
      ctx.fillStyle = '#040712';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      hits.length = 0;
    }
  }

  function hit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const b = hits[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  }

  return {
    draw, hit, setLang, T,
    /* 验收用：上一次 draw 真的把「求和被拒 / 远征没有和棋」这句画出来了没有 */
    paintedToast: () => paintedToast,
    buttons: () => hits.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })),
    get lang() { return lang; },
    langName: () => (LANGS.find((l) => l.id === lang) || LANGS[0]).name,
  };
}

/* 给 tools/test-i18n.mjs 用：字典是模块级常量，测试要能整本读出来对账 */
export { L as DICT };
