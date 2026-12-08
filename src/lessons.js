/* ============================================================
   第一课：九个独立的教学关
   - 每关只教一件事（一种棋子 / 一条规则），从走到吃，再到升变和抢时
   - 局面极小：两三个子，黑方不动（黑子 nextAt 被推到很远）
   - 目标是在棋盘上真刀真枪走出来的，不是读一页说明
   ============================================================ */
import { loadFen } from './rules.js';

const N = (en, zh, zhTW, ja, ko, es, fr, de, pt, ru) => ({
  en, zh, 'zh-TW': zhTW, ja, ko, es, fr, de, pt, ru,
});

/* sq：file + rank*8，rank 0 = 白方底线 */
const S = (name) => 'abcdefgh'.indexOf(name[0]) + (+name[1] - 1) * 8;
export const sqOf = S;

/* 黑方完全不动：把行动值推到很远，引擎永远轮不到它 */
const ASLEEP = 1e6;

const RAW_LESSONS = [
  {
    id: 'walk',
    type: 'p',
    title: N('First step', '第一步', '第一步', '最初の一歩', '첫 걸음',
      'Primer paso', 'Premier pas', 'Erster Schritt', 'Primeiro passo', 'Первый шаг'),
    sub: N('Action order', '行动序', '行動序', '行動順', '행동 순서',
      'Orden de acción', "Ordre d'action", 'Aktionsreihenfolge', 'Ordem de ação', 'Порядок действий'),
    fen: '7k/8/8/8/8/8/4P3/K7',
    ready: ['e2'],
    steps: [{
      piece: 'e2', to: ['e4'],
      aim: N('The lit piece is ready. Tap it, then tap the star.',
        '亮着的棋子已经就绪。先点它，再点那颗星。',
        '亮著的棋子已經就緒。先點它，再點那顆星。',
        '光っている駒が手番です。駒を選び、星のマスをタップ。',
        '빛나는 기물이 준비되었습니다. 기물을 누르고 별 칸을 누르세요.',
        'La pieza iluminada está lista. Tócala y luego toca la estrella.',
        'La pièce allumée est prête. Touchez-la, puis touchez l’étoile.',
        'Die leuchtende Figur ist bereit. Tippe sie an, dann das Sternfeld.',
        'A peça iluminada está pronta. Toque nela e depois na estrela.',
        'Светлая фигура готова. Нажмите её, затем звезду.'),
    }],
  },
  {
    id: 'pawn',
    type: 'p',
    title: N('The pawn', '兵', '兵', 'ポーン', '폰',
      'El peón', 'Le pion', 'Der Bauer', 'O peão', 'Пешка'),
    sub: N('Walks straight, captures diagonally', '直着走，斜着吃', '直著走，斜著吃',
      '前に進み、斜めに取る', '앞으로 걷고, 대각선으로 잡는다',
      'Avanza recto, captura en diagonal', 'Avance droit, prend en diagonale',
      'Geht gerade, schlägt diagonal', 'Anda reto, captura na diagonal',
      'Идёт прямо, бьёт по диагонали'),
    fen: '7k/8/8/3p4/4P3/8/8/K7',
    ready: ['e4'],
    steps: [{
      piece: 'e4', to: ['d5'],
      aim: N('Push the pawn forward and it cannot take; it captures one step diagonally. Take the pawn on d5.',
        '兵只能往前走，吃子却要斜一格。吃掉 d5 的黑兵。',
        '兵只能往前走，吃子卻要斜一格。吃掉 d5 的黑兵。',
        'ポーンは前へ進み、取るときは斜め。d5 のポーンを取りなさい。',
        '폰은 앞으로 가고, 잡을 때는 대각선입니다. d5의 폰을 잡으세요.',
        'El peón avanza recto pero captura en diagonal. Come el peón de d5.',
        'Le pion avance droit mais prend en diagonale. Prenez le pion en d5.',
        'Der Bauer zieht gerade, schlägt aber diagonal. Schlage den Bauern auf d5.',
        'O peão anda reto mas captura na diagonal. Coma o peão em d5.',
        'Пешка идёт прямо, а бьёт по диагонали. Возьмите пешку на d5.'),
    }],
  },
  {
    id: 'knight',
    type: 'n',
    title: N('The knight', '马', '馬', 'ナイト', '나이트',
      'El caballo', 'Le cavalier', 'Der Springer', 'O cavalo', 'Конь'),
    sub: N('Jumps in an L, over anything', '走日字，能越过棋子', '走日字，能越過棋子',
      'L字に跳び、駒を越える', 'L자로 뛰고 기물을 넘는다',
      'Salta en L por encima de todo', 'Saute en L par-dessus tout',
      'Springt im L über alles', 'Salta em L por cima de tudo',
      'Прыгает буквой Г через всё'),
    fen: '7k/8/8/8/8/8/1P1p4/KN6',
    ready: ['b1'],
    steps: [{
      piece: 'b1', to: ['d2'],
      aim: N('Two across, one up — and it does not care what stands between. Take the pawn on d2.',
        '横两步、竖一步，中间有子也照跳。吃掉 d2 的黑兵。',
        '橫兩步、豎一步，中間有子也照跳。吃掉 d2 的黑兵。',
        '横二・縦一。間に駒があっても跳べます。d2 のポーンを取りなさい。',
        '가로 2, 세로 1. 사이에 기물이 있어도 뜁니다. d2의 폰을 잡으세요.',
        'Dos y uno, sin importar lo que haya en medio. Come el peón de d2.',
        'Deux et un, peu importe ce qui est entre. Prenez le pion en d2.',
        'Zwei und eins, egal was dazwischen steht. Schlage den Bauern auf d2.',
        'Dois e um, ignorando o que está no meio. Coma o peão em d2.',
        'Два и один, не глядя, что между. Возьмите пешку на d2.'),
    }],
  },
  {
    id: 'bishop',
    type: 'b',
    title: N('The bishop', '象', '象', 'ビショップ', '비숍',
      'El alfil', 'Le fou', 'Der Läufer', 'O bispo', 'Слон'),
    sub: N('Diagonals only', '只走斜线', '只走斜線',
      '斜めだけ', '대각선만', 'Solo diagonales', 'Diagonales seulement',
      'Nur diagonal', 'Só diagonais', 'Только по диагонали'),
    fen: '7k/8/8/6p1/8/8/8/K1B5',
    ready: ['c1'],
    steps: [{
      piece: 'c1', to: ['g5'],
      aim: N('A bishop never changes colour and never turns. Take the pawn on g5.',
        '象一辈子待在同一种颜色上，不会拐弯。吃掉 g5 的黑兵。',
        '象一輩子待在同一種顏色上，不會拐彎。吃掉 g5 的黑兵。',
        'ビショップは色を変えず、曲がりません。g5 のポーンを取りなさい。',
        '비숍은 색을 바꾸지 않고 꺾이지 않습니다. g5의 폰을 잡으세요.',
        'El alfil nunca cambia de color ni gira. Come el peón de g5.',
        'Le fou ne change jamais de couleur ni de direction. Prenez le pion en g5.',
        'Ein Läufer wechselt nie die Farbe und biegt nie ab. Schlage den Bauern auf g5.',
        'O bispo nunca muda de cor nem vira. Coma o peão em g5.',
        'Слон не меняет цвет и не поворачивает. Возьмите пешку на g5.'),
    }],
  },
  {
    id: 'rook',
    type: 'r',
    title: N('The rook', '车', '車', 'ルーク', '룩',
      'La torre', 'La tour', 'Der Turm', 'A torre', 'Ладья'),
    sub: N('Straight lines, any distance', '走直线，多远都行', '走直線，多遠都行',
      '直線ならどこまでも', '직선이면 어디든', 'Líneas rectas sin límite',
      'Lignes droites, sans limite', 'Gerade Linien, beliebig weit',
      'Linhas retas, sem limite', 'Прямые линии, любая длина'),
    fen: '7k/p7/8/8/8/8/8/R3K3',
    ready: ['a1'],
    steps: [{
      piece: 'a1', to: ['a7'],
      aim: N('Rooks run along open files and ranks. The whole a-file is empty — take the pawn on a7.',
        '车走横线和竖线。整条 a 线都是空的，吃掉 a7 的黑兵。',
        '車走橫線和豎線。整條 a 線都是空的，吃掉 a7 的黑兵。',
        'ルークは縦横に走ります。a筋は空いています。a7 のポーンを取りなさい。',
        '룩은 가로세로로 달립니다. a줄이 비어 있습니다. a7의 폰을 잡으세요.',
        'La torre corre por filas y columnas. La columna a está libre: come el peón de a7.',
        'La tour file sur les colonnes. La colonne a est vide : prenez le pion en a7.',
        'Türme laufen auf Reihen und Linien. Die a-Linie ist frei — schlage den Bauern auf a7.',
        'A torre corre por colunas e fileiras. A coluna a está livre: coma o peão em a7.',
        'Ладья ходит по вертикалям и горизонталям. Линия a пуста — возьмите пешку на a7.'),
    }],
  },
  {
    id: 'queen',
    type: 'q',
    title: N('The queen', '后', '后', 'クイーン', '퀸',
      'La dama', 'La dame', 'Die Dame', 'A dama', 'Ферзь'),
    sub: N('Rook and bishop at once', '车 + 象', '車 + 象',
      'ルークとビショップの合体', '룩 + 비숍',
      'Torre y alfil a la vez', 'Tour et fou à la fois',
      'Turm und Läufer zugleich', 'Torre e bispo ao mesmo tempo',
      'Ладья и слон сразу'),
    fen: '6kp/8/8/7p/8/8/8/3QK3',
    ready: ['d1'],
    steps: [
      {
        piece: 'd1', to: ['h5'],
        aim: N('Diagonal first: take the pawn on h5.',
          '先走斜线：吃掉 h5 的黑兵。',
          '先走斜線：吃掉 h5 的黑兵。',
          'まず斜め：h5 のポーンを取りなさい。',
          '먼저 대각선: h5의 폰을 잡으세요.',
          'Primero en diagonal: come el peón de h5.',
          'D’abord en diagonale : prenez le pion en h5.',
          'Zuerst diagonal: schlage den Bauern auf h5.',
          'Primeiro na diagonal: coma o peão em h5.',
          'Сначала по диагонали: возьмите пешку на h5.'),
      },
      {
        piece: 'h5', to: ['h8'],
        aim: N('Then straight up the file: take the pawn on h8.',
          '再走竖线：吃掉 h8 的黑兵。',
          '再走豎線：吃掉 h8 的黑兵。',
          '次は縦：h8 のポーンを取りなさい。',
          '이제 세로: h8의 폰을 잡으세요.',
          'Ahora en vertical: come el peón de h8.',
          'Maintenant en colonne : prenez le pion en h8.',
          'Jetzt gerade: schlage den Bauern auf h8.',
          'Agora na coluna: coma o peão em h8.',
          'Теперь по вертикали: возьмите пешку на h8.'),
      },
    ],
  },
  {
    id: 'king',
    type: 'k',
    title: N('The king', '王', '王', 'キング', '킹',
      'El rey', 'Le roi', 'Der König', 'O rei', 'Король'),
    sub: N('Checked? Move it first', '被将军，先躲', '被將軍，先躲',
      '王手なら王を逃がす', '체크면 왕부터', 'En jaque, mueve el rey',
      'Échec ? Déplacez le roi', 'Schach? König weg', 'Em xeque, mova o rei',
      'Шах? Уводите короля'),
    fen: '4r2k/8/8/8/8/8/8/4K3',
    ready: ['e1'],
    steps: [{
      piece: 'e1', kind: 'safe',
      aim: N('The black rook is hitting your king along the e-file. Step the king off that file.',
        '黑车正沿着 e 线打你的王。把王挪到别的线上。',
        '黑車正沿著 e 線打你的王。把王挪到別的線上。',
        '黒いルークがe筋から王を狙っています。王をe筋から外しなさい。',
        '검은 룩이 e줄에서 왕을 노립니다. 왕을 e줄 밖으로 옮기세요.',
        'La torre negra ataca a tu rey por la columna e. Saca el rey de esa columna.',
        'La tour noire attaque votre roi sur la colonne e. Sortez-le de cette colonne.',
        'Der schwarze Turm greift deinen König auf der e-Linie an. Bring ihn von der Linie weg.',
        'A torre negra ataca o seu rei na coluna e. Tire o rei dessa coluna.',
        'Чёрная ладья бьёт вашего короля по линии e. Уведите короля с этой линии.'),
    }],
  },
  {
    id: 'promote',
    type: 'p',
    title: N('Promotion', '升变', '升變', 'プロモーション', '승격',
      'La coronación', 'La promotion', 'Die Umwandlung', 'A promoção', 'Превращение'),
    sub: N('A pawn that reaches the last rank', '兵到底线就变身', '兵到底線就變身',
      '最終ランクに届いたポーン', '마지막 줄에 닿은 폰',
      'Un peón que llega al final', 'Un pion qui atteint la dernière rangée',
      'Ein Bauer auf der letzten Reihe', 'Um peão que chega ao fim',
      'Пешка, дошедшая до края'),
    fen: '7k/1P6/8/8/8/8/8/K7',
    ready: ['b7'],
    steps: [{
      piece: 'b7', kind: 'promo', to: ['b8'],
      aim: N('Walk the pawn to the last rank, then choose what it becomes. A queen is almost always right.',
        '把兵推到最后一排，然后选它变成什么。九成情况下选后。',
        '把兵推到最後一排，然後選它變成什麼。九成情況下選后。',
        'ポーンを最終ランクへ。そして何になるか選びます。たいていはクイーン。',
        '폰을 마지막 줄로 밀고, 무엇이 될지 고르세요. 보통은 퀸입니다.',
        'Lleva el peón a la última fila y elige en qué se convierte. Casi siempre, dama.',
        'Menez le pion à la dernière rangée, puis choisissez sa promotion. Presque toujours dame.',
        'Bring den Bauern auf die letzte Reihe und wähle die Umwandlung. Fast immer Dame.',
        'Leve o peão à última fileira e escolha no que se transforma. Quase sempre dama.',
        'Доведите пешку до последней горизонтали и выберите фигуру. Почти всегда ферзь.'),
    }],
  },
  {
    id: 'borrow',
    type: 'n',
    title: N('Borrowing time', '抢时', '搶時', '時間の前借り', '시간 당기기',
      'Pedir tiempo', 'Emprunt de temps', 'Zeit leihen', 'Pedir tempo', 'Заём времени'),
    sub: N('Act before your turn comes', '没轮到，也能动', '沒輪到，也能動',
      '手番でなくても動ける', '차례가 아니어도 움직인다',
      'Actuar antes de tu turno', 'Agir avant son tour',
      'Handeln, bevor man dran ist', 'Agir antes da vez', 'Ходить раньше очереди'),
    fen: '7k/8/8/8/8/8/4P3/KN6',
    ready: ['e2'],
    slow: { a1: 5, b1: 5 },
    steps: [{
      piece: 'b1', to: ['d2'],
      aim: N('The knight has not come up yet — but you can still move it. That is borrowing time: your ready pieces slide back. Take the star.',
        '马还没轮到，但你照样可以走它。这叫抢时：已经就绪的队友会被推后。把马走到星格上。',
        '馬還沒輪到，但你照樣可以走它。這叫搶時：已經就緒的隊友會被推後。把馬走到星格上。',
        'ナイトはまだ手番ではありません。それでも動かせます。これが時間の前借り。用意できていた駒は後ろに下がります。星へ跳びなさい。',
        '나이트는 아직 차례가 아닙니다. 그래도 움직일 수 있습니다. 이것이 시간 당기기, 준비된 기물은 뒤로 밀립니다. 별 칸으로 가세요.',
        'El caballo aún no ha llegado, pero puedes moverlo igual. Eso es pedir tiempo: tus piezas listas retroceden. Salta a la estrella.',
        'Le cavalier n’est pas encore prêt, mais vous pouvez le jouer. C’est un emprunt de temps : vos pièces prêtes reculent. Sautez sur l’étoile.',
        'Der Springer ist noch nicht dran, aber du kannst ihn trotzdem ziehen. Das ist Zeit leihen: bereite Figuren rutschen zurück. Spring auf den Stern.',
        'O cavalo ainda não chegou, mas você pode movê-lo. Isso é pedir tempo: as peças prontas recuam. Salte para a estrela.',
        'Конь ещё не готов, но ходить им можно. Это заём времени: готовые фигуры откатываются. Прыгайте на звезду.'),
    }],
  },
];

/* ---------- 补的三课：易位 / 吃过路兵 / 将死 ---------- */
RAW_LESSONS.push(
  {
    id: 'castle',
    type: 'k',
    title: N('Castling', '王车易位', '王車易位', 'キャスリング', '캐슬링',
      'El enroque', 'Le roque', 'Die Rochade', 'O roque', 'Рокировка'),
    sub: N('King and rook move together', '王和车一起走', '王和車一起走',
      '王とルークが同時に動く', '왕과 룩이 함께 움직인다',
      'Rey y torre se mueven juntos', 'Roi et tour bougent ensemble',
      'König und Turm ziehen zusammen', 'Rei e torre movem-se juntos',
      'Король и ладья идут вместе'),
    fen: '5k2/8/8/8/8/8/8/R3K2R',
    ready: ['e1'],
    steps: [{
      piece: 'e1', kind: 'castle', to: ['g1'],
      aim: N('Castling is the one move where two pieces move at once. The path is clear and nothing attacks f1 or g1: drag the king two squares toward the h1 rook — they swap places in a single move.',
        '易位是唯一一手动两个子的走法。f1、g1 都是空的，也没有人攻击它们：把王向 h1 的车方向走两格，王和车一次换位。',
        '易位是唯一一手動兩個子的走法。f1、g1 都是空的，也沒有人攻擊它們：把王向 h1 的車方向走兩格，王和車一次換位。',
        'キャスリングは二手が同時に動く唯一の手です。f1 と g1 は空いていて攻撃もされていません。王を h1 のルーク方向へ二マス動かすと、一手で入れ替わります。',
        '캐슬링은 두 기물이 한 번에 움직이는 유일한 수입니다. f1, g1은 비어 있고 공격받지도 않습니다. 왕을 h1 룩 쪽으로 두 칸 움직이면 한 수로 자리를 바꿉니다.',
        'El enroque es la única jugada en la que se mueven dos piezas. f1 y g1 están libres y nadie las ataca: lleva el rey dos casillas hacia la torre de h1 y cambian de sitio en una sola jugada.',
        'Le roque est le seul coup où deux pièces bougent. f1 et g1 sont libres et non attaquées : avancez le roi de deux cases vers la tour h1, elles échangent leur place en un coup.',
        'Die Rochade ist der einzige Zug, bei dem zwei Figuren ziehen. f1 und g1 sind frei und unbedroht: zieh den König zwei Felder zum Turm auf h1 — in einem Zug tauschen sie die Plätze.',
        'O roque é o único lance em que duas peças se movem. f1 e g1 estão livres e sem ataque: leve o rei duas casas na direção da torre de h1 e eles trocam de lugar num só lance.',
        'Рокировка — единственный ход, где двигаются две фигуры. f1 и g1 свободны и не атакованы: сдвиньте короля на два поля к ладье h1 — они меняются местами за один ход.'),
    }],
  },
  {
    id: 'ep',
    type: 'p',
    title: N('En passant', '吃过路兵', '吃過路兵', 'アンパッサン', '앙파상',
      'Al paso', 'Prise en passant', 'En passant', 'Comer de passagem', 'Взятие на проходе'),
    sub: N('The pawn that ran past', '从旁边溜过去的兵', '從旁邊溜過去的兵',
      '横をすり抜けたポーン', '옆으로 지나간 폰',
      'El peón que pasó de largo', 'Le pion qui est passé',
      'Der Bauer, der vorbeilief', 'O peão que passou ao lado',
      'Пешка, проскочившая мимо'),
    fen: '7k/8/8/3pP3/8/8/8/K7',
    ep: 'd6',
    ready: ['e5'],
    steps: [{
      piece: 'e5', kind: 'ep', to: ['d6'],
      aim: N('The black pawn just ran two squares past yours. Because it crossed the square your pawn was guarding, you may take it anyway — capture onto d6 and the black pawn on d5 disappears.',
        '黑兵刚从你身边一步冲了两格。它正好越过你守的那一格，所以你可以照样吃它：走到 d6，d5 上的黑兵就消失。',
        '黑兵剛從你身邊一步衝了兩格。它正好越過你守的那一格，所以你可以照樣吃它：走到 d6，d5 上的黑兵就消失。',
        '黒のポーンが二手ぶん一気にあなたの横を通り過ぎました。あなたが利かせていたマスを越えたので、そのまま取れます。d6 へ取り、d5 のポーンは消えます。',
        '검은 폰이 방금 두 칸을 질러 지나갔습니다. 당신이 지키던 칸을 넘었기 때문에 그대로 잡을 수 있습니다. d6로 잡으면 d5의 폰이 사라집니다.',
        'El peón negro acaba de pasar dos casillas de largo. Como cruzó la casilla que tu peón vigilaba, puedes comerlo igual: captura en d6 y el peón de d5 desaparece.',
        'Le pion noir vient de passer deux cases d’un coup. Comme il a traversé la case que votre pion contrôlait, vous pouvez le prendre : capturez en d6 et le pion de d5 disparaît.',
        'Der schwarze Bauer ist gerade zwei Felder vorbeigezogen. Weil er das Feld überquerte, das dein Bauer deckte, darfst du ihn schlagen: schlage auf d6 — der Bauer auf d5 verschwindet.',
        'O peão negro passou duas casas de uma vez. Como atravessou a casa que o seu peão vigiava, pode comê-lo: capture em d6 e o peão de d5 desaparece.',
        'Чёрная пешка только что проскочила два поля. Она пересекла поле, которое держала ваша пешка, поэтому её можно взять: бейте на d6 — пешка на d5 исчезнет.'),
    }],
  },
  {
    id: 'mate',
    type: 'q',
    title: N('Checkmate', '将死', '將死', 'チェックメイト', '체크메이트',
      'Jaque mate', 'Échec et mat', 'Schachmatt', 'Xeque-mate', 'Мат'),
    sub: N('How a game ends', '棋是怎么结束的', '棋是怎麼結束的',
      '対局の終わり方', '대국의 끝',
      'Cómo acaba una partida', 'Comment finit une partie',
      'Wie eine Partie endet', 'Como termina uma partida',
      'Как заканчивается партия'),
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1',
    ready: ['e1'],
    steps: [{
      piece: 'e1', kind: 'mate', to: ['e8'],
      aim: N('Check is not enough — the king must have nowhere to go. Its own pawns block f7, g7 and h7, so slide the rook up to e8: it hits the king along the eighth rank with no escape. That is mate.',
        '将军还不够，要让王无处可走。它自己的三个兵堵住了 f7、g7、h7，把车推到 e8：车沿着第八排咬住王，无路可逃。这就是将死。',
        '將軍還不夠，要讓王無處可走。它自己的三個兵堵住了 f7、g7、h7，把車推到 e8：車沿著第八排咬住王，無路可逃。這就是將死。',
        '王手だけでは足りません。王に逃げ場がないこと。黒のポーンが f7・g7・h7 をふさいでいるので、ルークを e8 へ。8段目で王を捕まえ、逃げ場はありません。これがチェックメイト。',
        '체크만으로는 부족합니다. 왕이 갈 곳이 없어야 합니다. 검은 폰이 f7, g7, h7을 막고 있으니 룩을 e8로 올리세요. 8번 줄에서 왕을 잡고 도망갈 곳이 없습니다. 이것이 체크메이트.',
        'El jaque no basta: el rey debe quedarse sin casillas. Sus peones tapan f7, g7 y h7, así que sube la torre a e8: ataca al rey por la octava fila y no hay escapatoria.',
        'L’échec ne suffit pas : le roi doit n’avoir aucune case. Ses pions bouchent f7, g7 et h7 ; montez la tour en e8 : elle attaque le roi sur la huitième rangée, sans fuite.',
        'Schach genügt nicht — der König braucht kein Feld mehr. Seine Bauern versperren f7, g7 und h7; zieh den Turm nach e8: Schach auf der achten Reihe, kein Ausweg.',
        'Xeque não basta: o rei tem de ficar sem casas. Os peões dele tapam f7, g7 e h7; suba a torre para e8: ataca o rei na oitava fila e não há fuga.',
        'Шаха недостаточно — у короля не должно остаться полей. Его пешки заняли f7, g7 и h7; поднимите ладью на e8: шах по восьмой линии, уйти некуда.'),
    }],
  },
);

/* 课的次序：先把「行动序 / 抢时」和「王与将军」讲清楚，再逐子介绍，
   最后是易位、吃过路兵、将死三种收尾知识。 */
const LESSON_ORDER = [
  'walk', 'borrow', 'king', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'promote', 'castle', 'ep', 'mate',
];

export const LESSONS = LESSON_ORDER
  .map((id) => RAW_LESSONS.find((l) => l.id === id))
  .filter(Boolean);

/* 造一关的局面：白方课程棋子就绪，其余白子慢一点，黑子永远不动 */
export function buildLesson(index) {
  const lesson = LESSONS[Math.max(0, Math.min(LESSONS.length - 1, index))];
  const st = loadFen(lesson.fen);
  st.obj = null;
  st.now = 0;
  st.lesson = true;
  // 吃过路兵：FEN 里没法直接写「刚被双步走过」，就在这里补上那个空格
  if (lesson.ep) st.ep = S(lesson.ep);
  // loadFen 造出来的局面默认没有易位权，课上要能易位就把它打开
  if (lesson.id === 'castle') {
    st.castle = { w: { k: true, q: true }, b: { k: true, q: true } };
  }
  const ready = new Set((lesson.ready || []).map(S));
  const slow = {};
  for (const k of Object.keys(lesson.slow || {})) slow[S(k)] = lesson.slow[k];
  for (const p of st.pieces) {
    if (p.color === 'b') { p.nextAt = ASLEEP; continue; }
    if (ready.has(p.sq)) p.nextAt = 0;
    else if (slow[p.sq] != null) p.nextAt = slow[p.sq];
    else p.nextAt = 6;
  }
  return { state: st, lesson };
}

/* 这一小步算不算完成 */
export function stepDone(step, state, move) {
  if (!step || !move) return false;
  if (step.piece && move.from !== S(step.piece)) return false;
  if (step.kind === 'safe') return true;      // 调用方已经确认不再被将军
  if (step.kind === 'promo') return !!move.promo;
  if (step.kind === 'castle') return !!move.castle && (!step.to || step.to.map(S).includes(move.to));
  if (step.kind === 'ep') return !!move.ep;
  if (step.kind === 'mate') return !!(state.result && state.result.winner === 'w');
  if (step.to) return step.to.map(S).includes(move.to);
  return true;
}
