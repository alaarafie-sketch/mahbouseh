import type { Level } from '@mahbouseh/ai';
import type { Player, WinType } from '@mahbouseh/engine';

export type Language = 'ar' | 'en';

export interface Strings {
  title: string;
  opponent: string;
  mode: { computer: string; online: string; 'two-players': string };
  level: string;
  levels: Record<Level, string>;
  /** Shown during the turn of the computer or an online opponent. */
  opponentTurn: string;
  otherLanguage: string;
  player: Record<Player, string>;
  /** Choosing a colour, and saying which one a player has. */
  yourColor: string;
  colors: Record<Player | 'random', string>;
  houseRules: string;
  matchTarget: string;
  motherWinValue: string;
  motherValue: { mars: string; match: string };
  atRisk: string;
  atRiskHelp: string;
  atRiskValue: { 'play-on': string; 'win-immediately': string };
  start: string;
  resume: string;
  rollToStart: string;
  openingHelp: string;
  openingTie: (die: string) => string;
  openingResult: (white: string, black: string, starter: Player) => string;
  roll: string;
  done: string;
  undo: string;
  yourTurn: (player: Player) => string;
  noMove: string;
  pickChecker: string;
  pickPoint: string;
  pressDone: string;
  race: string;
  off: string;
  score: (score: string, target: string) => string;
  matches: string;
  matchesWon: (count: string) => string;
  pointsTitle: string;
  addsMatch: string;
  motherPinned: string;
  menu: string;
  close: string;
  flipBoard: string;
  resign: string;
  resignConfirm: (player: Player) => string;
  cancel: string;
  newMatch: string;
  newMatchConfirm: string;
  draw: string;
  drawDetail: string;
  gameWon: (player: Player) => string;
  matchWon: (player: Player) => string;
  winType: Record<WinType, string>;
  resigned: string;
  points: (points: number, text: string) => string;
  nextGame: string;
  rematch: string;
  changeRules: string;
  viewBoard: string;
  showResult: string;
  board: string;
  point: (n: string) => string;
  pointHolds: (count: string, player: Player, pinned: boolean) => string;
  empty: string;
  bearOff: string;
  nickname: string;
  createRoom: string;
  haveCode: string;
  roomCode: string;
  join: string;
  openMatches: string;
  /** One match in the list. No name while the friend has not joined. */
  matchWith: (name: string | undefined, code: string) => string;
  invitation: (host: string) => string;
  waitingForFriend: string;
  lobbyHelp: string;
  share: string;
  shareText: (code: string) => string;
  copyLink: string;
  copied: string;
  copyByHand: string;
  connecting: string;
  reconnecting: string;
  opponentOffline: string;
  waitingForOpponent: string;
  opponentReady: string;
  rollOwnDie: string;
  /** Why a room cannot be opened: a title, and what it means. */
  roomProblem: Record<'missing' | 'full' | 'elsewhere' | 'unreachable', readonly [string, string]>;
  tryAgain: string;
  useHere: string;
  home: string;
  leaveRoom: string;
  leaveRoomHelp: string;
  sound: string;
  vibration: string;
  howToPlay: string;
  installTitle: string;
  installHelp: string;
  install: string;
  installFromShareMenu: string;
  replay: string;
  skip: string;
  /** Shown while the last turn of this player is played again. */
  lastMoveOf: (player: Player) => string;
  /** The button that reminds the opponent, and what they see. */
  nudge: string;
  nudgeSent: string;
  nudged: string;
  /** The button and the panel for teasing, and why there is no button. */
  tease: string;
  teaseOffThere: string;
}

/** Keeps a name or code in its own reading direction inside a sentence of the other language. */
const isolate = (text: string): string => `\u2068${text}\u2069`;

const en: Strings = {
  title: 'Mahbouseh',
  opponent: 'Play against',
  mode: { computer: 'The computer', online: 'A friend, online', 'two-players': 'A friend, here' },
  level: 'Level',
  levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  opponentTurn: 'Your friend is playing',
  otherLanguage: 'العربية',
  player: { white: 'White', black: 'Black' },
  yourColor: 'Your colour',
  colors: { white: 'White', black: 'Black', random: 'Random' },
  houseRules: 'House rules',
  matchTarget: 'Play to',
  motherWinValue: 'Pinning the mother is worth',
  motherValue: { mars: '2 points', match: 'A whole match' },
  atRisk: 'If your own mother is still at risk',
  atRiskHelp: 'When you pin the mother before your last checker has left its start.',
  atRiskValue: { 'play-on': 'Play on', 'win-immediately': 'Win at once' },
  start: 'Start match',
  resume: 'Continue saved match',
  rollToStart: 'Roll for first turn',
  openingHelp: 'One die each. The higher one starts.',
  openingTie: (die) => `Both rolled ${die}. Roll again.`,
  openingResult: (white, black, starter) =>
    `White ${white}, Black ${black}. ${en.player[starter]} starts.`,
  roll: 'Roll dice',
  done: 'Done',
  undo: 'Undo',
  yourTurn: (player) => `${en.player[player]} to roll`,
  noMove: 'No legal move. The turn passes.',
  pickChecker: 'Choose a checker',
  pickPoint: 'Choose where to land',
  pressDone: 'Press Done to finish your turn',
  race: 'Race',
  off: 'Off',
  score: (score, target) => `${score} of ${target}`,
  matches: 'Matches',
  matchesWon: (count) => `Matches ${count}`,
  pointsTitle: 'Points',
  addsMatch: 'Adds a whole match',
  motherPinned: 'Mother pinned',
  menu: 'Menu',
  close: 'Close',
  flipBoard: 'Turn the board for each player',
  resign: 'Resign this game',
  resignConfirm: (player) => `${en.player[player]} gives up this game?`,
  cancel: 'Cancel',
  newMatch: 'New match',
  newMatchConfirm: 'Leave this match and start a new one?',
  draw: 'Draw',
  drawDetail: 'Both mothers are pinned. Nobody scores.',
  gameWon: (player) => `${en.player[player]} wins the game`,
  matchWon: (player) => `${en.player[player]} wins the match`,
  winType: { normal: 'Normal win', mars: 'Mars', mother: 'The mother is pinned' },
  resigned: 'by resignation',
  points: (n, text) => (n === 1 ? '1 point' : `${text} points`),
  nextGame: 'Next game',
  rematch: 'Next match',
  changeRules: 'Change rules',
  viewBoard: 'See the board',
  showResult: 'Show result',
  board: 'Board',
  point: (n) => `Point ${n}`,
  pointHolds: (count, player, pinned) =>
    `${count} ${en.player[player]}${pinned ? ', pinning one checker' : ''}`,
  empty: 'empty',
  bearOff: 'Bear off',
  nickname: 'Your name',
  createRoom: 'Create a room',
  haveCode: 'Have a room code?',
  roomCode: 'Room code',
  join: 'Join',
  openMatches: 'Your open matches',
  matchWith: (name, code) => (name ? `${isolate(name)} · ${isolate(code)}` : `Waiting for a friend · ${isolate(code)}`),
  invitation: (host) => `${isolate(host)} invites you to a match`,
  waitingForFriend: 'Waiting for your friend',
  lobbyHelp: 'Send your friend the link. The match starts when they join.',
  share: 'Share',
  shareText: (code) => `Play Mahbouseh with me. Room ${code}`,
  copyLink: 'Copy link',
  copied: 'Link copied',
  copyByHand: 'Press and hold the link to copy it:',
  connecting: 'Connecting',
  reconnecting: 'Connection lost. Reconnecting',
  opponentOffline: 'Your friend is disconnected',
  waitingForOpponent: 'Waiting for your friend',
  opponentReady: 'Your friend is ready',
  rollOwnDie: 'Roll your die',
  roomProblem: {
    missing: ['This room is not open', 'Check the code. Rooms close after 24 hours without play.'],
    full: ['This room is full', 'Two people are already playing here. You can create your own room.'],
    elsewhere: ['Open in another tab', 'This match is being played in another tab or window.'],
    unreachable: ['Cannot reach the server', 'Check your internet connection and try again.'],
  },
  tryAgain: 'Try again',
  useHere: 'Play here instead',
  home: 'Back to the start',
  leaveRoom: 'Leave the room',
  leaveRoomHelp: 'Your place is kept for 24 hours. You can return from the first screen.',
  replay: 'Replay',
  skip: 'Skip',
  lastMoveOf: (player) => `${en.player[player]}: last move`,
  nudge: 'Remind',
  nudgeSent: 'Sent',
  nudged: 'Your friend is waiting for you',
  tease: 'Teasing',
  teaseOffThere: 'Your friend has turned teasing off',
  sound: 'Sound',
  vibration: 'Vibration',
  howToPlay: 'How to play',
  installTitle: 'Keep it on your phone',
  installHelp: 'Opens like an app, and you can play the computer without internet.',
  install: 'Install',
  installFromShareMenu: 'Open your browser’s Share menu and choose “Add to Home Screen”. It opens like an app, and you can play the computer without internet.',
};

const ar: Strings = {
  title: 'محبوسة',
  opponent: 'العب ضد',
  mode: { computer: 'الكمبيوتر', online: 'صديق عبر الإنترنت', 'two-players': 'صديق بجانبك' },
  level: 'المستوى',
  levels: { easy: 'سهل', medium: 'متوسط', hard: 'صعب' },
  opponentTurn: 'دور صديقك',
  otherLanguage: 'English',
  player: { white: 'الأبيض', black: 'الأسود' },
  yourColor: 'لونك',
  colors: { white: 'أبيض', black: 'أسود', random: 'عشوائي' },
  houseRules: 'قوانين اللعب',
  matchTarget: 'البرتية من',
  motherWinValue: 'حبس الأم يساوي',
  motherValue: { mars: 'نقطتين', match: 'برتية كاملة' },
  atRisk: 'إذا كانت أمّك ما زالت في خطر',
  atRiskHelp: 'عندما تحبس الأم قبل أن يغادر آخر حجر لك نقطة البداية.',
  atRiskValue: { 'play-on': 'يستمر اللعب', 'win-immediately': 'فوز فوري' },
  start: 'ابدأ البرتية',
  resume: 'تابع البرتية المحفوظة',
  rollToStart: 'ارمِ لتحديد من يبدأ',
  openingHelp: 'زهر واحد لكل لاعب، والأعلى يبدأ.',
  openingTie: (die) => `تعادل: ${die} لكل لاعب. ارمِ من جديد.`,
  openingResult: (white, black, starter) =>
    `الأبيض ${white}، الأسود ${black}. يبدأ ${ar.player[starter]}.`,
  roll: 'ارمِ الزهر',
  done: 'تم',
  undo: 'تراجع',
  yourTurn: (player) => `دور ${ar.player[player]}`,
  noMove: 'لا توجد نقلة ممكنة. ينتقل الدور.',
  pickChecker: 'اختر حجراً',
  pickPoint: 'اختر مكان النزول',
  pressDone: 'اضغط «تم» لإنهاء دورك',
  race: 'المسافة',
  off: 'خرج',
  score: (score, target) => `${score} من ${target}`,
  matches: 'برتيات',
  matchesWon: (count) => `برتيات ${count}`,
  pointsTitle: 'النقاط',
  addsMatch: 'تزيد برتية كاملة',
  motherPinned: 'الأم محبوسة',
  menu: 'القائمة',
  close: 'إغلاق',
  flipBoard: 'أدر الطاولة لكل لاعب',
  resign: 'انسحاب من هذه اللعبة',
  resignConfirm: (player) => `هل ينسحب ${ar.player[player]} من هذه اللعبة؟`,
  cancel: 'إلغاء',
  newMatch: 'برتية جديدة',
  newMatchConfirm: 'هل تترك هذه البرتية وتبدأ واحدة جديدة؟',
  draw: 'تعادل',
  drawDetail: 'الأمّان محبوستان. لا نقاط لأحد.',
  gameWon: (player) => `فاز ${ar.player[player]} باللعبة`,
  matchWon: (player) => `فاز ${ar.player[player]} بالبرتية`,
  winType: { normal: 'فوز عادي', mars: 'مارس', mother: 'حُبست الأم' },
  resigned: 'بالانسحاب',
  points: (n, text) => (n === 1 ? 'نقطة واحدة' : n === 2 ? 'نقطتان' : `${text} نقاط`),
  nextGame: 'اللعبة التالية',
  rematch: 'البرتية التالية',
  changeRules: 'غيّر القوانين',
  viewBoard: 'انظر إلى الطاولة',
  showResult: 'أظهر النتيجة',
  board: 'الطاولة',
  point: (n) => `النقطة ${n}`,
  pointHolds: (count, player, pinned) =>
    `${count} ${ar.player[player]}${pinned ? '، يحبس حجراً' : ''}`,
  empty: 'فارغة',
  bearOff: 'أخرج الحجر',
  nickname: 'اسمك',
  createRoom: 'أنشئ غرفة',
  haveCode: 'معك رمز غرفة؟',
  roomCode: 'رمز الغرفة',
  join: 'انضم',
  openMatches: 'برتياتك المفتوحة',
  matchWith: (name, code) => (name ? `${isolate(name)} · ${isolate(code)}` : `بانتظار صديق · ${isolate(code)}`),
  invitation: (host) => `دعوة إلى برتية من ${isolate(host)}`,
  waitingForFriend: 'بانتظار صديقك',
  lobbyHelp: 'أرسل الرابط إلى صديقك. تبدأ البرتية بعد الانضمام.',
  share: 'مشاركة',
  shareText: (code) => `تعال نلعب محبوسة. الغرفة ${code}`,
  copyLink: 'انسخ الرابط',
  copied: 'تم نسخ الرابط',
  copyByHand: 'اضغط مطولاً على الرابط لنسخه:',
  connecting: 'جارٍ الاتصال',
  reconnecting: 'انقطع الاتصال. نحاول من جديد',
  opponentOffline: 'انقطع اتصال صديقك',
  waitingForOpponent: 'بانتظار صديقك',
  opponentReady: 'صديقك جاهز',
  rollOwnDie: 'ارمِ زهرك',
  roomProblem: {
    missing: ['هذه الغرفة غير مفتوحة', 'تأكد من الرمز. تُغلق الغرفة بعد ٢٤ ساعة دون لعب.'],
    full: ['الغرفة ممتلئة', 'هناك لاعبان في هذه الغرفة. يمكنك إنشاء غرفة جديدة.'],
    elsewhere: ['مفتوحة في نافذة أخرى', 'هذه البرتية مفتوحة في نافذة أخرى.'],
    unreachable: ['تعذر الوصول إلى الخادم', 'تأكد من اتصالك بالإنترنت ثم حاول من جديد.'],
  },
  tryAgain: 'حاول من جديد',
  useHere: 'العب هنا',
  home: 'العودة إلى البداية',
  leaveRoom: 'اترك الغرفة',
  leaveRoomHelp: 'مكانك محفوظ ٢٤ ساعة، ويمكنك العودة من الشاشة الأولى.',
  replay: 'عرض النقلة',
  skip: 'تخطي',
  lastMoveOf: (player) => `آخر نقلة: ${ar.player[player]}`,
  nudge: 'تذكير',
  nudgeSent: 'أُرسل',
  nudged: 'صديقك بانتظارك',
  tease: 'تزريك',
  teaseOffThere: 'صديقك أوقف التزريك',
  sound: 'الصوت',
  vibration: 'الاهتزاز',
  howToPlay: 'طريقة اللعب',
  installTitle: 'احتفظ بها على هاتفك',
  installHelp: 'تُفتح مثل أي تطبيق، ويمكنك اللعب ضد الكمبيوتر دون إنترنت.',
  install: 'تثبيت',
  installFromShareMenu: 'افتح قائمة المشاركة في المتصفح واختر «إضافة إلى الشاشة الرئيسية». تُفتح بعدها مثل أي تطبيق، ويمكنك اللعب ضد الكمبيوتر دون إنترنت.',
};

export const STRINGS: Record<Language, Strings> = { ar, en };

const pair = (you: Player, yours: string, theirs: string): Record<Player, string> =>
  you === 'white' ? { white: yours, black: theirs } : { white: theirs, black: yours };

/** Against the computer the players are "you" and the computer, which changes some sentences. */
function againstComputer(language: Language, you: Player): Partial<Strings> {
  const own = (player: Player) => player === you;
  return language === 'en'
    ? {
        player: pair(you, 'You', 'Computer'),
        openingResult: (white, black, starter) =>
          `You ${own('white') ? white : black}, computer ${own('white') ? black : white}. ${own(starter) ? 'You start.' : 'The computer starts.'}`,
        opponentTurn: 'The computer is playing',
        lastMoveOf: () => 'The computer’s last move',
        yourTurn: () => 'Your turn to roll',
        resignConfirm: () => 'Give up this game?',
        gameWon: (player) => (own(player) ? 'You win the game' : 'The computer wins the game'),
        matchWon: (player) => (own(player) ? 'You win the match' : 'The computer wins the match'),
      }
    : {
        player: pair(you, 'أنت', 'الكمبيوتر'),
        openingResult: (white, black, starter) =>
          `أنت ${own('white') ? white : black}، الكمبيوتر ${own('white') ? black : white}. ${own(starter) ? 'أنت تبدأ.' : 'الكمبيوتر يبدأ.'}`,
        opponentTurn: 'الكمبيوتر يلعب',
        lastMoveOf: () => 'آخر نقلة للكمبيوتر',
        yourTurn: () => 'دورك',
        resignConfirm: () => 'هل تنسحب من هذه اللعبة؟',
        gameWon: (player) => (own(player) ? 'فزت باللعبة' : 'فاز الكمبيوتر باللعبة'),
        matchWon: (player) => (own(player) ? 'فزت بالبرتية' : 'فاز الكمبيوتر بالبرتية'),
      };
}

/** Online the players are "you" and the opponent's name. Arabic avoids verbs, which would guess at gender. */
function againstFriend(language: Language, you: Player, name: string): Partial<Strings> {
  const friend = isolate(name);
  const own = (player: Player) => player === you;
  return language === 'en'
    ? {
        player: pair(you, 'You', friend),
        opponentTurn: `${friend} is playing`,
        lastMoveOf: () => `Last move by ${friend}`,
        nudged: `${friend} is waiting for you`,
        openingResult: (white, black, starter) =>
          `You ${own('white') ? white : black}, ${friend} ${own('white') ? black : white}. ${own(starter) ? 'You start.' : `${friend} starts.`}`,
        yourTurn: () => 'Your turn to roll',
        resignConfirm: () => 'Give up this game?',
        gameWon: (player) => (own(player) ? 'You win the game' : `${friend} wins the game`),
        matchWon: (player) => (own(player) ? 'You win the match' : `${friend} wins the match`),
        opponentOffline: `${friend} is disconnected`,
        waitingForOpponent: `Waiting for ${friend}`,
        opponentReady: `${friend} is ready`,
      }
    : {
        player: pair(you, 'أنت', friend),
        opponentTurn: `الدور لـ ${friend}`,
        lastMoveOf: () => `آخر نقلة لـ ${friend}`,
        nudged: `${friend} بانتظارك`,
        openingResult: (white, black, starter) =>
          `أنت ${own('white') ? white : black}، ${friend} ${own('white') ? black : white}. ${own(starter) ? 'البداية لك.' : `البداية لـ ${friend}.`}`,
        yourTurn: () => 'دورك',
        resignConfirm: () => 'هل تنسحب من هذه اللعبة؟',
        gameWon: (player) => (own(player) ? 'فزت باللعبة' : `الفوز باللعبة لـ ${friend}`),
        matchWon: (player) => (own(player) ? 'فزت بالبرتية' : `الفوز بالبرتية لـ ${friend}`),
        opponentOffline: `انقطع اتصال ${friend}`,
        waitingForOpponent: `بانتظار ${friend}`,
        opponentReady: `${friend} على استعداد`,
      };
}

/** Who is playing: two people sharing this device, or its owner against the computer or a named friend. */
export type Opponent = 'here' | { readonly you: Player; readonly name: string | null };

export function stringsFor(language: Language, opponent: Opponent): Strings {
  if (opponent === 'here') return STRINGS[language];
  const { you, name } = opponent;
  return { ...STRINGS[language], ...(name === null ? againstComputer(language, you) : againstFriend(language, you, name)) };
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** Arabic text uses the digits used in Syria (٠١٢٣). */
export const formatNumber = (value: number, language: Language): string =>
  language === 'ar' ? String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]!) : String(value);
