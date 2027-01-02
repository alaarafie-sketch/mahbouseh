/**
 * The ready-made lines players tease each other with (تزريك). They are always shown in Arabic,
 * with their meaning underneath for someone using the game in English.
 *
 * A line travels between devices as its situation and its place in the list. Add new ones at the
 * end of a list, so that two devices with different versions of the game still show the same line.
 */
export const SITUATIONS = ['my-move', 'mother', 'their-move', 'late', 'won', 'friendly'] as const;
/** The moment a line is for, seen by the player who is teasing. */
export type Situation = (typeof SITUATIONS)[number];

/**
 * What a line is about. A person is offered the lines of both good and bad moves and chooses,
 * because the game cannot tell one from the other. The computer needs to know which is which.
 */
export type About = 'pin' | 'luck' | 'bad' | 'good' | 'stuck';

/** Who a line is said to. Everyone is addressed as a man until players have accounts that say otherwise. */
export type Gender = 'male' | 'female';

export interface Line {
  /** As said to a man. */
  readonly ar: string;
  /** As said to a woman, where that is different. To be filled in when players have accounts. */
  readonly female?: string;
  readonly en: string;
  /** Said louder: shown in bold. */
  readonly strong?: true;
  readonly about?: About;
}

export const TEASES: Readonly<Record<Situation, readonly Line[]>> = {
  'my-move': [
    { ar: 'شفت كيف؟', en: 'See that?', about: 'luck' },
    { ar: 'الزهر بحبني', en: 'The dice love me', about: 'luck' },
    { ar: 'هاذه معلمية ترا', en: 'That’s mastery, you know', about: 'luck' },
    { ar: 'اللهم لا حسد', en: 'No envy, please', about: 'luck' },
    { ar: 'خليك هون. القعدة حلوة', en: 'Stay here. It’s nice and cosy', about: 'pin' },
    { ar: 'اسمحلنا فيها', en: 'Forgive us this one', about: 'pin' },
  ],
  mother: [
    { ar: 'خشب', en: 'Wood!', strong: true },
    { ar: 'روووووح', en: 'Off you gooo' },
    { ar: 'والله ولعبت يا زهر 💃🏻', en: 'The dice are on fire 💃🏻' },
    { ar: 'اعمل نفسك ميت', en: 'Play dead' },
  ],
  'their-move': [
    { ar: 'لاه لاه!!', en: 'Oh no, no!!', about: 'bad' },
    { ar: 'قصر بختك', en: 'Your luck ran out', about: 'bad' },
    { ar: 'شكلك مش مغسل ايديك', en: 'Looks like you didn’t wash your hands', about: 'bad' },
    { ar: 'بسيطة!', en: 'No big deal!', about: 'bad' },
    { ar: 'معلش بعد وحدة؟', en: 'Never mind. One more?', about: 'bad' },
    { ar: 'من عينك 😤', en: 'That’s your evil eye 😤', about: 'good' },
    { ar: 'غشاش 😤', en: 'Cheater 😤', about: 'good' },
    { ar: 'ماشي، إلك يوم', en: 'Fine. Your day will come', about: 'good' },
    { ar: 'حظ مبتدئين! 😏', en: 'Beginner’s luck! 😏', about: 'good' },
    { ar: 'لا تفرح كتير', en: 'Don’t celebrate too much', about: 'good' },
    { ar: 'رح مرقلك ياها هالمرة', en: 'I’ll let you have this one', about: 'good' },
    { ar: 'ارتاح، أنا بلعب عنك', en: 'Relax, I’ll play for you', about: 'stuck' },
    { ar: 'وين رايح؟ كله مسكّر', en: 'Where to? It’s all closed', about: 'stuck' },
  ],
  late: [
    { ar: 'نمت؟ 😴', en: 'Asleep? 😴' },
    { ar: 'برد الشاي!', en: 'The tea’s gone cold!' },
    { ar: 'صعبة مو؟؟', en: 'Tough one, isn’t it?' },
    { ar: 'شكلك مش مركز اليوم', en: 'You don’t seem focused today' },
    { ar: 'بعدك هون؟؟', en: 'Still here?' },
    { ar: 'اعذرني مستعجل 😂', en: 'Excuse me, I’m in a hurry 😂' },
  ],
  won: [
    { ar: 'تعيش وتاكل غيرها 😄', en: 'Better luck next time 😄' },
    { ar: 'سجلي واحد عندك', en: 'Mark one down for me' },
    { ar: 'بعد وللا وجعتك ايدك؟', en: 'Another, or does your hand hurt?' },
  ],
  friendly: [
    { ar: 'حلوة 👏', en: 'Nice one 👏' },
    { ar: 'ملعوبة!', en: 'Well played!' },
  ],
};

export const lineId = (situation: Situation, index: number): string => `${situation}-${index}`;

/** null for a line this version of the game does not know. */
export function findLine(id: string): Line | null {
  const situation = SITUATIONS.find((name) => id.startsWith(`${name}-`));
  return (situation && TEASES[situation][Number(id.slice(situation.length + 1))]) ?? null;
}

export const wordsOf = (line: Line, to: Gender = 'male'): string => (to === 'female' && line.female) || line.ar;
