import type { Level } from '@mahbouseh/ai';
import type { Player, WinType } from '@mahbouseh/engine';

export type Language = 'ar' | 'en';

export interface Strings {
  title: string;
  opponent: string;
  mode: { computer: string; 'two-players': string };
  level: string;
  levels: Record<Level, string>;
  thinking: string;
  otherLanguage: string;
  player: Record<Player, string>;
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
}

const en: Strings = {
  title: 'Mahbouseh',
  opponent: 'Play against',
  mode: { computer: 'The computer', 'two-players': 'A friend, here' },
  level: 'Level',
  levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  thinking: 'The computer is playing',
  otherLanguage: 'العربية',
  player: { white: 'White', black: 'Black' },
  houseRules: 'House rules',
  matchTarget: 'Play to',
  motherWinValue: 'Pinning the mother is worth',
  motherValue: { mars: '2 points', match: 'The whole match' },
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
  rematch: 'Rematch',
  changeRules: 'Change rules',
  viewBoard: 'See the board',
  showResult: 'Show result',
  board: 'Board',
  point: (n) => `Point ${n}`,
  pointHolds: (count, player, pinned) =>
    `${count} ${en.player[player]}${pinned ? ', pinning one checker' : ''}`,
  empty: 'empty',
  bearOff: 'Bear off',
};

const ar: Strings = {
  title: 'محبوسة',
  opponent: 'العب ضد',
  mode: { computer: 'الكمبيوتر', 'two-players': 'صديق على هذا الهاتف' },
  level: 'المستوى',
  levels: { easy: 'سهل', medium: 'متوسط', hard: 'صعب' },
  thinking: 'الكمبيوتر يلعب',
  otherLanguage: 'English',
  player: { white: 'الأبيض', black: 'الأسود' },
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
  rematch: 'برتية ثانية',
  changeRules: 'غيّر القوانين',
  viewBoard: 'انظر إلى الطاولة',
  showResult: 'أظهر النتيجة',
  board: 'الطاولة',
  point: (n) => `النقطة ${n}`,
  pointHolds: (count, player, pinned) =>
    `${count} ${ar.player[player]}${pinned ? '، يحبس حجراً' : ''}`,
  empty: 'فارغة',
  bearOff: 'أخرج الحجر',
};

export const STRINGS: Record<Language, Strings> = { ar, en };

/** Against the computer the players are "you" (White) and the computer, which changes some sentences. */
const AGAINST_COMPUTER: Record<Language, Partial<Strings>> = {
  en: {
    player: { white: 'You', black: 'Computer' },
    openingResult: (you, computer, starter) =>
      `You ${you}, computer ${computer}. ${starter === 'white' ? 'You start.' : 'The computer starts.'}`,
    yourTurn: () => 'Your turn to roll',
    resignConfirm: () => 'Give up this game?',
    gameWon: (player) => (player === 'white' ? 'You win the game' : 'The computer wins the game'),
    matchWon: (player) => (player === 'white' ? 'You win the match' : 'The computer wins the match'),
  },
  ar: {
    player: { white: 'أنت', black: 'الكمبيوتر' },
    openingResult: (you, computer, starter) =>
      `أنت ${you}، الكمبيوتر ${computer}. ${starter === 'white' ? 'أنت تبدأ.' : 'الكمبيوتر يبدأ.'}`,
    yourTurn: () => 'دورك',
    resignConfirm: () => 'هل تنسحب من هذه اللعبة؟',
    gameWon: (player) => (player === 'white' ? 'فزت باللعبة' : 'فاز الكمبيوتر باللعبة'),
    matchWon: (player) => (player === 'white' ? 'فزت بالبرتية' : 'فاز الكمبيوتر بالبرتية'),
  },
};

export const stringsFor = (language: Language, againstComputer: boolean): Strings =>
  againstComputer ? { ...STRINGS[language], ...AGAINST_COMPUTER[language] } : STRINGS[language];

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** Arabic text uses the digits used in Syria (٠١٢٣). */
export const formatNumber = (value: number, language: Language): string =>
  language === 'ar' ? String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]!) : String(value);
