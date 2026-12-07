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
    demoHint: 'Tap anywhere to play',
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
    mate: 'Checkmate',
    stale: 'Stalemate',
    fifty: 'Fifty-move draw',
    resign: 'Resigned',
    names: { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' },
    letters: { p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' },
    rules: [
      'No turns. Every piece carries its own action value — pawns and knights act often, the queen and king rarely.',
      'Time only moves when you move. After your move the action order advances to the next piece.',
      'Several of your pieces can be ready at once — half the strategy is choosing which one acts now.',
      'A capture pushes the enemy timeline back, so a good strike earns you a free follow-up.',
    ],
    cam: 'Drag to orbit · pinch to zoom · double-tap to reset',
  },
  zh: {
    kicker: '星 月 夜 · 棋',
    title: '星夜弈',
    sub: '行动序 · 三维国际象棋',
    start: '开始对弈',
    how: '玩法',
    note: '开源 · MIT 许可',
    demo: '不是轮流走——每枚棋子都有自己的行动时刻。',
    demoHint: '点任意处开始对局',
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
    mate: '将死',
    stale: '无子可动',
    fifty: '五十步和棋',
    resign: '认输',
    names: { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' },
    letters: { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' },
    rules: [
      '不是回合制。每枚棋子都有自己的行动值——兵与马动得勤，后与王最慢。',
      '你不动，时间就停住。落子之后，行动序才推进到下一枚棋子。',
      '同一时刻可能有多枚己方棋子就绪，选择让谁先动，本身就是策略。',
      '吃掉对方棋子，会把它全队的时序往后推；一次好手能换回一段连走。',
    ],
    cam: '单指拖动旋转 · 双指缩放 · 双击回正',
  },
  'zh-TW': {
    kicker: '星 月 夜 · 棋',
    title: '星夜弈',
    sub: '行動序 · 三維西洋棋',
    start: '開始對弈',
    how: '玩法',
    note: '開源 · MIT 授權',
    demo: '不是輪流走——每枚棋子都有自己的行動時刻。',
    demoHint: '點任意處開始對局',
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
    mate: '將死',
    stale: '無子可動',
    fifty: '五十步和棋',
    resign: '認輸',
    names: { p: '兵', n: '馬', b: '象', r: '車', q: '后', k: '王' },
    letters: { p: '兵', n: '馬', b: '象', r: '車', q: '后', k: '王' },
    rules: [
      '不是回合制。每枚棋子都有自己的行動值——兵與馬動得勤，后與王最慢。',
      '你不動，時間就停住。落子之後，行動序才推進到下一枚棋子。',
      '同一時刻可能有多枚己方棋子就緒，選擇讓誰先動，本身就是策略。',
      '擊破對方棋子會把它全隊的時序往後推，一次好刀能換來一段連走。',
    ],
    cam: '單指拖動旋轉 · 雙指縮放 · 雙擊回正',
  },
  ja: {
    kicker: '星 月 夜 · チェス',
    title: '星夜チェス',
    sub: 'アクションオーダー · 3Dチェス',
    start: '対局開始',
    how: '遊び方',
    note: 'オープンソース · MIT',
    demo: '手番制ではありません。どの駒にも、それぞれの行動の時があります。',
    demoHint: '画面をタップして対局へ',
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
    mate: 'チェックメイト',
    stale: 'ステイルメイト',
    fifty: '50手ルールによる引き分け',
    resign: '投了',
    names: { p: 'ポーン', n: 'ナイト', b: 'ビショップ', r: 'ルーク', q: 'クイーン', k: 'キング' },
    letters: { p: '兵', n: '馬', b: '象', r: '車', q: '后', k: '王' },
    rules: [
      '手番制ではありません。駒ごとに行動値があり、ポーンやナイトは頻繁に、クイーンやキングは滅多に動けません。',
      'あなたが動かすまで時間は止まっています。指した後、行動順が次の駒へ進みます。',
      '同時に複数の駒が行動可能なことも。どれを動かすかが勝負どころです。',
      '相手の駒を取ると、相手の時計がまとめて遅れます。決め手のあとにもう一手指せます。',
    ],
    cam: 'ドラッグで回転 · ピンチで拡大 · ダブルタップで正面に戻る',
  },
  ko: {
    kicker: '별밤 · 체스',
    title: '별밤 체스',
    sub: '행동 순서 · 3D 체스',
    start: '대국 시작',
    how: '게임 방법',
    note: '오픈 소스 · MIT',
    demo: '턴제가 아닙니다. 모든 기물에게 자기만의 행동 시점이 있습니다.',
    demoHint: '화면을 탭하면 대국이 시작됩니다',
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
    mate: '체크메이트',
    stale: '스테일메이트',
    fifty: '50수 규칙 무승부',
    resign: '기권',
    names: { p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸', k: '킹' },
    letters: { p: '폰', n: '나', b: '비', r: '룩', q: '퀸', k: '킹' },
    rules: [
      '턴제가 아닙니다. 기물마다 행동 값이 있어 폰과 나이트는 자주, 퀸과 킹은 드물게 움직입니다.',
      '당신이 움직여야 시간이 흐릅니다. 한 수를 두면 행동 순서가 다음 기물로 넘어갑니다.',
      '여러 기물이 동시에 준비될 수 있습니다. 누구를 먼저 움직일지가 곧 전략입니다.',
      '상대 기물을 잡으면 상대의 시계가 통째로 밀립니다. 결정적인 한 수 뒤에 한 수를 더 둘 수 있습니다.',
    ],
    cam: '드래그로 회전 · 핀치로 확대 · 두 번 탭하면 정면',
  },
  es: {
    kicker: 'NOCHE ESTRELLADA · AJEDREZ',
    title: 'Ajedrez Estrellado',
    sub: 'Orden de acción · ajedrez 3D',
    start: 'Jugar',
    how: 'Cómo jugar',
    note: 'Código abierto · MIT',
    demo: 'No hay turnos: cada pieza tiene su propio momento para actuar.',
    demoHint: 'Toca la pantalla para jugar',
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
    mate: 'Jaque mate',
    stale: 'Rey ahogado',
    fifty: 'Tablas por 50 jugadas',
    resign: 'Abandono',
    names: { p: 'Peón', n: 'Caballo', b: 'Alfil', r: 'Torre', q: 'Dama', k: 'Rey' },
    letters: { p: 'P', n: 'C', b: 'A', r: 'T', q: 'D', k: 'R' },
    rules: [
      'No es por turnos. Cada pieza tiene su propio valor de acción: peones y caballos actúan a menudo, dama y rey casi nunca.',
      'El tiempo solo avanza cuando tú mueves. Tras tu jugada, el orden pasa a la siguiente pieza.',
      'Puede haber varias piezas tuyas listas a la vez: elegir cuál actúa ya es estrategia.',
      'Capturar empuja el reloj del rival hacia atrás, así que un buen golpe te regala otra jugada.',
    ],
    cam: 'Arrastra para girar · pellizca para acercar · doble toque para centrar',
  },
  fr: {
    kicker: 'NUIT ÉTOILÉE · ÉCHECS',
    title: 'Échecs Étoilés',
    sub: 'Ordre d’action · échecs 3D',
    start: 'Jouer',
    how: 'Comment jouer',
    note: 'Open source · MIT',
    demo: 'Pas de tours : chaque pièce a son propre instant pour agir.',
    demoHint: 'Touchez l’écran pour jouer',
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
    mate: 'Échec et mat',
    stale: 'Pat',
    fifty: 'Nulle par la règle des 50 coups',
    resign: 'Abandon',
    names: { p: 'Pion', n: 'Cavalier', b: 'Fou', r: 'Tour', q: 'Dame', k: 'Roi' },
    letters: { p: 'P', n: 'C', b: 'F', r: 'T', q: 'D', k: 'R' },
    rules: [
      'Pas de tours de jeu. Chaque pièce a sa propre valeur d’action : pions et cavaliers agissent souvent, dame et roi rarement.',
      'Le temps n’avance que lorsque vous jouez. Après votre coup, l’ordre passe à la pièce suivante.',
      'Plusieurs de vos pièces peuvent être prêtes en même temps : choisir laquelle joue fait partie de la stratégie.',
      'Une prise repousse l’horloge adverse, si bien qu’un bon coup vous offre un enchaînement.',
    ],
    cam: 'Glissez pour tourner · pincez pour zoomer · double-touchez pour recentrer',
  },
  de: {
    kicker: 'STERNNACHT · SCHACH',
    title: 'Sternennacht-Schach',
    sub: 'Aktionsreihenfolge · 3D-Schach',
    start: 'Spielen',
    how: 'Spielregeln',
    note: 'Open Source · MIT',
    demo: 'Keine Runden: Jede Figur hat ihren eigenen Moment zu handeln.',
    demoHint: 'Tippe irgendwo, um zu spielen',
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
    mate: 'Schachmatt',
    stale: 'Patt',
    fifty: 'Remis nach der 50-Züge-Regel',
    resign: 'Aufgegeben',
    names: { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' },
    letters: { p: 'B', n: 'S', b: 'L', r: 'T', q: 'D', k: 'K' },
    rules: [
      'Keine Runden. Jede Figur hat ihren eigenen Aktionswert: Bauern und Springer ziehen oft, Dame und König selten.',
      'Die Zeit läuft nur, wenn du ziehst. Danach rückt die Reihenfolge zur nächsten Figur weiter.',
      'Mehrere deiner Figuren können gleichzeitig bereit sein – welche zieht, ist Teil der Strategie.',
      'Ein Schlag schiebt die Uhr des Gegners zurück, ein guter Hieb schenkt dir also einen Anschlusszug.',
    ],
    cam: 'Ziehen zum Drehen · Pinch zum Zoomen · Doppeltippen zum Zurücksetzen',
  },
  pt: {
    kicker: 'NOITE ESTRELADA · XADREZ',
    title: 'Xadrez Estrelado',
    sub: 'Ordem de ação · xadrez 3D',
    start: 'Jogar',
    how: 'Como jogar',
    note: 'Código aberto · MIT',
    demo: 'Não há turnos: cada peça tem o seu próprio momento de agir.',
    demoHint: 'Toque em qualquer lugar para jogar',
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
    mate: 'Xeque-mate',
    stale: 'Afogamento',
    fifty: 'Empate pela regra dos 50 lances',
    resign: 'Desistência',
    names: { p: 'Peão', n: 'Cavalo', b: 'Bispo', r: 'Torre', q: 'Dama', k: 'Rei' },
    letters: { p: 'P', n: 'C', b: 'B', r: 'T', q: 'D', k: 'R' },
    rules: [
      'Não é por turnos. Cada peça tem o seu valor de ação: peões e cavalos agem muito, dama e rei quase nunca.',
      'O tempo só anda quando você joga. Depois do seu lance, a ordem passa para a próxima peça.',
      'Várias peças suas podem estar prontas ao mesmo tempo: escolher qual age já é estratégia.',
      'Uma captura empurra o relógio do adversário para trás, então um bom golpe rende um lance extra.',
    ],
    cam: 'Arraste para girar · pinça para ampliar · toque duplo para centralizar',
  },
  ru: {
    kicker: 'ЗВЁЗДНАЯ НОЧЬ · ШАХМАТЫ',
    title: 'Звёздные шахматы',
    sub: 'Порядок действий · 3D-шахматы',
    start: 'Играть',
    how: 'Как играть',
    note: 'Открытый код · MIT',
    demo: 'Здесь нет ходов по очереди: у каждой фигуры своё время действовать.',
    demoHint: 'Коснитесь экрана, чтобы играть',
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
    mate: 'Мат',
    stale: 'Пат',
    fifty: 'Ничья по правилу 50 ходов',
    resign: 'Сдача',
    names: { p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король' },
    letters: { p: 'П', n: 'К', b: 'С', r: 'Л', q: 'Ф', k: 'Кр' },
    rules: [
      'Никаких ходов по очереди. У каждой фигуры своё значение действия: пешки и кони ходят часто, ферзь и король — редко.',
      'Время идёт только когда ходите вы. После вашего хода очередь переходит к следующей фигуре.',
      'Несколько ваших фигур могут быть готовы одновременно — выбор, кто идёт, уже стратегия.',
      'Взятие отбрасывает часы соперника назад, так что удачный удар даёт вам ещё один ход.',
    ],
    cam: 'Проведите, чтобы вращать · щипок для масштаба · двойное касание — сброс',
  },
};

const ORDER = ['en', 'zh', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru'];

/* 设置面板用到的少量词条，单独补齐，避免改动上面的大字典 */
const EXTRA = {
  en: { opts: 'SETTINGS', quality: 'Quality', qHigh: 'High', qLow: 'Low', sound: 'Sound', on: 'On', off: 'Off' },
  zh: { opts: '设置', quality: '画质', qHigh: '高', qLow: '低', sound: '音效', on: '开', off: '关' },
  'zh-TW': { opts: '設定', quality: '畫質', qHigh: '高', qLow: '低', sound: '音效', on: '開', off: '關' },
  ja: { opts: '設定', quality: '画質', qHigh: '高', qLow: '低', sound: 'サウンド', on: 'オン', off: 'オフ' },
  ko: { opts: '설정', quality: '화질', qHigh: '높음', qLow: '낮음', sound: '소리', on: '켬', off: '끔' },
  es: { opts: 'AJUSTES', quality: 'Calidad', qHigh: 'Alta', qLow: 'Baja', sound: 'Sonido', on: 'Sí', off: 'No' },
  fr: { opts: 'RÉGLAGES', quality: 'Qualité', qHigh: 'Haute', qLow: 'Basse', sound: 'Son', on: 'Oui', off: 'Non' },
  de: { opts: 'EINSTELLUNGEN', quality: 'Qualität', qHigh: 'Hoch', qLow: 'Niedrig', sound: 'Ton', on: 'An', off: 'Aus' },
  pt: { opts: 'AJUSTES', quality: 'Qualidade', qHigh: 'Alta', qLow: 'Baixa', sound: 'Som', on: 'Ligado', off: 'Desligado' },
  ru: { opts: 'НАСТРОЙКИ', quality: 'Качество', qHigh: 'Высокое', qLow: 'Низкое', sound: 'Звук', on: 'Вкл', off: 'Выкл' },
};
for (const id of Object.keys(EXTRA)) Object.assign(L[id], EXTRA[id]);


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
      color: primary ? GOLD : CREAM,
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
  function drawHome(v) {
    const { w, h, safe } = v;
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

    // 演示中：行动序导轨 + 点题句
    if (v.demo) {
      rail(v, col.x + 24, col.w - 48, top + 104);
      const tag = wrap(T().demo, col.w - 44, 14.5, '500', true);
      const lh = 24;
      const tagY = h - 224;
      ctx.fillStyle = 'rgba(232,197,122,0.5)';
      ctx.fillRect(w / 2 - 18, tagY - 30, 36, 1);
      tag.forEach((ln, i) => {
        text(ln, w / 2, tagY + i * lh, { size: 14.5, align: 'center', color: CREAM, serif: true, weight: '500' });
      });
      text(T().demoHint, w / 2, tagY + tag.length * lh + 10, { size: 10.5, align: 'center', color: TEAL, alpha: 0.85 });
    }

    // 底部按钮
    const by = h - safe.bottom - 132;
    button('start', T().start, col.x + 24, by, col.w - 48, 52, { primary: true, size: 17, serif: true });
    button('how', T().how, col.x + 24, by + 64, col.w - 48, 44, { size: 13.5 });
    text(T().note, w / 2, by + 132, { size: 10, align: 'center', color: DIM, alpha: 0.75 });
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

  function drawOpts(v) {
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 24, 360);
    const { py, panelH } = sheet(w, h, cw, 330);
    text(T().opts, w / 2, py + 56, { size: 18, align: 'center', serif: true, color: CREAM, weight: '600' });

    const bx = (w - cw) / 2 + 22;
    const bw = cw - 44;
    const half = (bw - 10) / 2;
    const sh = 46;

    text(T().quality, bx, py + 102, { size: 11, color: DIM, spacing: 1.2 });
    seg('qHigh', T().qHigh, bx, py + 114, half, sh, v.quality === 'high');
    seg('qLow', T().qLow, bx + half + 10, py + 114, half, sh, v.quality === 'low');

    text(T().sound, bx, py + 194, { size: 11, color: DIM, spacing: 1.2 });
    seg('sOn', T().on, bx, py + 206, half, sh, v.sound);
    seg('sOff', T().off, bx + half + 10, py + 206, half, sh, !v.sound);

    button('optsClose', T().back, bx, py + panelH - 66, bw, 46, { size: 14 });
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

    let g = ctx.createLinearGradient(0, 0, 0, 168);
    g.addColorStop(0, 'rgba(4,7,18,0.94)');
    g.addColorStop(1, 'rgba(4,7,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, 168);

    text('‹', col.x + 20, safe.top + 32, { size: 30, color: CREAM, baseline: 'middle' });
    hits.push({ id: 'back', x: col.x + 6, y: safe.top + 6, w: 44, h: 44 });

    text(T().moves + ' ' + v.ply, col.x + 54, safe.top + 26, { size: 13, color: CREAM, alpha: 0.92 });
    text(v.demo ? T().demoHint : T().sub, col.x + 54, safe.top + 43, { size: 9.5, color: DIM, spacing: 0.6 });

    text('⟳', col.x + col.w - 20, safe.top + 30, { size: 18, color: CREAM, align: 'right', baseline: 'middle', alpha: 0.85 });
    hits.push({ id: 'reset', x: col.x + col.w - 54, y: safe.top + 6, w: 44, h: 44 });
    text('≡', col.x + col.w - 62, safe.top + 30, { size: 17, color: CREAM, align: 'right', baseline: 'middle', alpha: 0.85 });
    hits.push({ id: 'menu', x: col.x + col.w - 98, y: safe.top + 6, w: 44, h: 44 });

    // 悔棋：回到自己上一次行动之前
    const canUndo = !!v.canUndo && !v.result && !v.menu && !v.promo;
    text('↺', col.x + col.w - 106, safe.top + 29, {
      size: 19, color: canUndo ? CREAM : DIM, align: 'right', baseline: 'middle',
      alpha: canUndo ? 0.9 : 0.3,
    });
    if (canUndo) hits.push({ id: 'undo', x: col.x + col.w - 142, y: safe.top + 6, w: 44, h: 44 });

    // 导轨：单独一行，不再与棋子重叠
    rail(v, col.x + 24, col.w - 48, safe.top + 78);

    g = ctx.createLinearGradient(0, h - 200, 0, h);
    g.addColorStop(0, 'rgba(4,7,18,0)');
    g.addColorStop(1, 'rgba(4,7,18,0.95)');
    ctx.fillStyle = g;
    ctx.fillRect(0, h - 200, w, 200);

    if (!v.result) {
      const base = h - safe.bottom;
      const isWhite = v.turn === 'w';
      text(isWhite ? T().yourTurn : T().blackTurn, w / 2, base - 96, {
        size: 15, align: 'center', color: isWhite ? CREAM : DIM, serif: true, weight: '600',
      });
      const sub = !isWhite ? '···'
        : v.readyCount > 1 ? T().pick + ' · ' + v.canMove + ' ' + T().canMove
          : T().pick;
      text(sub, w / 2, base - 74, { size: 11, align: 'center', color: DIM });

      if (v.inCheck) {
        text(T().check, w / 2, safe.top + 130, { size: 11, align: 'center', color: '#ff6b7a', weight: '700', spacing: 2 });
      }
    }

    // 击破计数
    const ty = h - safe.bottom - 34;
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

  function drawResult(v) {
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 24, 360);
    const { py, panelH } = sheet(w, h, cw, 320);

    const title = v.result.win ? T().win : v.result.draw ? T().draw : T().lose;
    text(title, w / 2, py + 96, {
      size: 52, align: 'center', serif: true, weight: '600',
      color: v.result.win ? GOLD : v.result.draw ? CREAM : '#c9d2e6',
    });
    const reason = v.result.reason === 'mate' ? T().mate
      : v.result.reason === 'stale' ? T().stale
        : v.result.reason === 'fifty' ? T().fifty
          : v.result.reason === 'resign' ? T().resign : '';
    if (reason) text(reason, w / 2, py + 130, { size: 11.5, align: 'center', color: DIM, spacing: 1.6 });
    text(T().moves + ' ' + v.ply, w / 2, py + 164, { size: 13, align: 'center', color: CREAM, alpha: 0.85 });

    const bx = (w - cw) / 2 + 22;
    const bw = cw - 44;
    button('again', T().again, bx, py + panelH - 132, bw, 50, { primary: true, size: 16, serif: true });
    button('home', T().home, bx, py + panelH - 72, bw, 44, { size: 14 });
  }

  function drawMenu(v) {
    const { w, h } = v;
    const col = column(w);
    const cw = Math.min(col.w - 24, 360);
    const { py, panelH } = sheet(w, h, cw, 360);
    text(T().pause, w / 2, py + 56, { size: 20, align: 'center', serif: true, color: CREAM, weight: '600' });

    const bx = (w - cw) / 2 + 22;
    const bw = cw - 44;
    let by = py + 96;
    button('resume', T().resume, bx, by, bw, 48, { primary: true, size: 15 });
    by += 58;
    button('restart', T().restart, bx, by, bw, 44, { size: 14 });
    by += 54;
    button('how2', T().how, bx, by, bw, 44, { size: 14 });
    by += 54;
    button('home2', T().home, bx, by, bw, 44, { size: 14 });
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
  function draw(v) {
    const { w, h } = v;
    ctx.clearRect(0, 0, w, h);
    hits.length = 0;

    if (v.screen === 'home') {
      if (!v.langMenu) drawHome(v);
    } else if (v.screen === 'how') {
      drawHow(v);
    } else if (v.screen === 'game') {
      drawGame(v);
    }

    const layers = [];
    if (v.screen === 'game') {
      if (v.promo) layers.push(drawPromo);
      if (v.menu) layers.push(drawMenu);
      if (v.result) layers.push(drawResult);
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
    buttons: () => hits.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })),
    get lang() { return lang; },
    langName: () => (LANGS.find((l) => l.id === lang) || LANGS[0]).name,
  };
}
