import type { Language } from './strings.js';

/** The words of the "How to play" page. The pictures are in components/HowToPlay.tsx. */
export interface HelpText {
  title: string;
  goal: { title: string; ways: readonly [string, string]; note: string };
  path: { title: string; text: string };
  turn: { title: string; lines: readonly string[] };
  landing: { title: string; text: string; from: string; allowed: string; pins: string; blocked: string; picture: string };
  pinning: { title: string; lines: readonly string[]; picture: string };
  bearingOff: { title: string; lines: readonly string[]; picture: string };
  mother: { title: string; text: string; cases: readonly string[]; picture: string };
  scoring: { title: string; rows: readonly (readonly [string, string])[]; note: string };
  touch: { title: string; lines: readonly string[] };
}

const en: HelpText = {
  title: 'How to play',
  goal: {
    title: 'Two ways to win',
    ways: [
      'Bring your 15 checkers home and take them all off the board before your opponent does.',
      'Or pin your opponent’s mother: the last checker left on their starting point.',
    ],
    note: 'Checkers are never hit or sent back. They are pinned.',
  },
  path: {
    title: 'The way home',
    text: 'White starts at the top right, goes left along the top, then right along the bottom, to a home at the bottom right. Black sees the mirror image: from the top left to a home at the bottom left. The two always move in opposite directions.',
  },
  turn: {
    title: 'Your turn',
    lines: [
      'Roll two dice. Each die is one move, and one checker may use both. A double is played four times.',
      'Use as many dice as you can. If you can play either one but not both, play the higher.',
      'With no legal move, the turn passes by itself.',
    ],
  },
  landing: {
    title: 'Where you can land',
    text: 'On an empty point, on your own checkers, or on a single opposing checker. Two or more opposing checkers close the point.',
    from: 'From here',
    allowed: 'Yes',
    pins: 'Yes, it pins',
    blocked: 'Closed',
    picture: 'Five points. Your checker can land on an empty point, on your own checkers and on a single opposing checker, but not on two opposing checkers.',
  },
  pinning: {
    title: 'Pinning',
    lines: [
      'A checker you land on stays underneath yours and cannot move.',
      'The point is yours: you can add checkers to it, and your opponent cannot land there.',
      'The pinned checker is free once your last checker leaves the point.',
    ],
    picture: 'A dark checker pinned under two light ones.',
  },
  bearingOff: {
    title: 'Bearing off',
    lines: [
      'Once all your remaining checkers are home, you can take them off.',
      'A die takes a checker from the point with the same number. A higher die can take one from your furthest point.',
      'A pinned checker cannot come off. If it is your furthest, a higher die cannot take a nearer one.',
    ],
    picture: 'Your home, points 6 to 1. A roll of 4 takes a checker off point 4.',
  },
  mother: {
    title: 'The mother',
    text: 'The mother is a player’s last checker on their own starting point. When you pin your opponent’s:',
    cases: [
      'If none of your checkers are left on your start, you win at once.',
      'If some are, play goes on. You win when the last one leaves your start.',
      'If your own mother is pinned before that, the game is a draw.',
    ],
    picture: 'The opponent’s mother pinned on point 1, their starting point.',
  },
  scoring: {
    title: 'Points',
    rows: [
      ['Normal win', '1 point'],
      ['Mars: the loser has taken nothing off', '2 points'],
      ['Pinning the mother', 'A whole match or 2 points'],
    ],
    note: 'The score shows the matches each player has won, and the points in the match being played. When a match ends, the next one starts from zero and the winner goes first. A mother worth a whole match adds one to the winner, and the points stay as they were. The house rules set how many points win the match, what the mother is worth, and whether pinning it wins at once even with your own checkers still on your start. Resigning counts as a loss of the same kind.',
  },
  touch: {
    title: 'On the screen',
    lines: [
      'Checkers with a turquoise ring can move. Tap one, then tap where it should land, or drag it there.',
      'You can undo until you press Done. The dice cannot be rolled again.',
      'Before your first move, Replay shows your opponent’s last turn again.',
      'Online, if your friend is slow or forgot to press Done, press Remind to play a sound on their phone.',
      'Race is the total distance your checkers still have to travel.',
    ],
  },
};

const ar: HelpText = {
  title: 'طريقة اللعب',
  goal: {
    title: 'للفوز طريقتان',
    ways: [
      'أن تُدخل أحجارك الخمسة عشر إلى بيتك وتُخرجها كلها من الطاولة قبل خصمك.',
      'أو أن تحبس أم خصمك، وهي آخر حجر بقي له في نقطة بدايته.',
    ],
    note: 'لا ضرب في المحبوسة ولا عودة إلى البداية، بل حبس.',
  },
  path: {
    title: 'الطريق إلى البيت',
    text: 'يبدأ الأبيض من أعلى اليمين، ويسير يساراً في الأعلى ثم يميناً في الأسفل حتى بيته في أسفل اليمين. أما الأسود فيرى الطاولة معكوسة: يبدأ من أعلى اليسار، وبيته في أسفل اليسار. ويسير اللاعبان دائماً باتجاهين متعاكسين.',
  },
  turn: {
    title: 'دورك',
    lines: [
      'ارمِ زهرين. كل زهر نقلة، ويمكن لحجر واحد أن يلعب الزهرين. والدوبل يُلعب أربع مرات.',
      'عليك أن تلعب أكبر عدد ممكن من الزهر. وإذا أمكن لعب أي منهما دون الآخر، فالعب الأعلى.',
      'إذا لم توجد نقلة ممكنة، ينتقل الدور وحده.',
    ],
  },
  landing: {
    title: 'أين يمكنك النزول',
    text: 'على نقطة فارغة، أو على أحجارك، أو على حجر واحد لخصمك. أما حجران أو أكثر لخصمك فيغلقان النقطة.',
    from: 'من هنا',
    allowed: 'مسموح',
    pins: 'مسموح، ويحبس',
    blocked: 'مغلقة',
    picture: 'خمس نقاط. يمكن لحجرك النزول على نقطة فارغة أو على أحجارك أو على حجر واحد للخصم، لا على حجرين للخصم.',
  },
  pinning: {
    title: 'الحبس',
    lines: [
      'الحجر الذي تنزل عليه يبقى تحت حجرك ولا يتحرك.',
      'تصبح النقطة لك: يمكنك أن تضيف إليها أحجاراً، ولا يستطيع خصمك النزول عليها.',
      'يتحرر الحجر المحبوس عندما يغادر آخر حجر لك تلك النقطة.',
    ],
    picture: 'حجر أسود محبوس تحت حجرين أبيضين.',
  },
  bearingOff: {
    title: 'إخراج الأحجار',
    lines: [
      'عندما تصبح كل أحجارك الباقية في بيتك، يمكنك إخراجها.',
      'يُخرج الزهر حجراً من النقطة التي تحمل رقمه. والزهر الأعلى يُخرج حجراً من أبعد نقطة لك.',
      'الحجر المحبوس لا يخرج. وإذا كان أبعد أحجارك، فلا يُخرج الزهر الأعلى حجراً أقرب منه.',
    ],
    picture: 'بيتك، من النقطة ٦ إلى ١. زهر ٤ يُخرج حجراً من النقطة ٤.',
  },
  mother: {
    title: 'الأم',
    text: 'الأم هي آخر حجر للاعب في نقطة بدايته. عندما تحبس أم خصمك:',
    cases: [
      'إذا لم يبقَ لك حجر في نقطة بدايتك، تفوز فوراً.',
      'إذا بقي لك فيها أحجار، يستمر اللعب، وتفوز عندما يغادرها آخر حجر لك.',
      'إذا حُبست أمك قبل ذلك، تنتهي اللعبة بالتعادل.',
    ],
    picture: 'أم الخصم محبوسة على النقطة ١، وهي نقطة بدايته.',
  },
  scoring: {
    title: 'النقاط',
    rows: [
      ['فوز عادي', 'نقطة واحدة'],
      ['مارس: لم يُخرج الخاسر أي حجر', 'نقطتان'],
      ['حبس الأم', 'برتية كاملة أو نقطتان'],
    ],
    note: 'تُظهر النتيجة عدد البرتيات التي فاز بها كل لاعب، ونقاط البرتية الحالية. عند انتهاء البرتية تبدأ التالية من الصفر، ويبدأ الفائز. وعندما يساوي حبس الأم برتية كاملة، تُضاف برتية للفائز وتبقى النقاط كما هي. تحدد قوانين اللعب عدد نقاط البرتية، وقيمة حبس الأم، وهل يكون حبسها فوزاً فورياً حتى لو بقيت لك أحجار في نقطة بدايتك. والانسحاب يُحسب خسارة من النوع نفسه.',
  },
  touch: {
    title: 'على الشاشة',
    lines: [
      'الأحجار التي حولها حلقة فيروزية يمكنها أن تتحرك. المس الحجر ثم مكان النزول، أو اسحبه إليه.',
      'يمكنك التراجع قبل أن تضغط «تم». أما الزهر فلا يُعاد رميه.',
      'قبل أول نقلة لك، اضغط «عرض النقلة» لترى آخر دور لخصمك من جديد.',
      'عبر الإنترنت، إذا تأخر صديقك أو نسي أن يضغط «تم»، اضغط «تذكير» ليصدر صوت على هاتفه.',
      'المسافة هي مجموع ما بقي على أحجارك أن تقطعه.',
    ],
  },
};

export const HELP: Record<Language, HelpText> = { ar, en };
