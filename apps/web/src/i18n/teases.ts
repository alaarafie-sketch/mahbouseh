/**
 * The ready-made lines players tease each other with (تزريك). They are always shown in Arabic,
 * with their meaning underneath for someone using the game in English.
 *
 * A line travels between devices as its situation and its place in the list. Add new ones at the
 * end of a list, so that two devices with different versions of the game still show the same line.
 */
export const SITUATIONS = ['won', 'lost', 'mother', 'pinned', 'escaped', 'stuck', 'weak-roll', 'double', 'slow', 'ahead', 'friendly'] as const;
/** What has just happened, seen by the player who is teasing. */
export type Situation = (typeof SITUATIONS)[number];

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
}

export const TEASES: Readonly<Record<Situation, readonly Line[]>> = {
  pinned: [
    { ar: 'خليك هون. القعدة حلوة', en: 'Stay here. It’s nice and cosy' },
    { ar: 'اسمحلنا فيها', en: 'Forgive us this one' },
  ],
  mother: [
    { ar: 'خشب', en: 'Wood!', strong: true },
    { ar: 'روووووح', en: 'Off you gooo' },
    { ar: 'والله ولعبت يا زهر 💃🏻', en: 'The dice are on fire 💃🏻' },
    { ar: 'اعمل نفسك ميت', en: 'Play dead' },
  ],
  double: [
    { ar: 'شفت كيف؟', en: 'See that?' },
    { ar: 'الزهر بحبني', en: 'The dice love me' },
    { ar: 'هاذه معلمية ترا', en: 'That’s mastery, you know' },
    { ar: 'اللهم لا حسد', en: 'No envy, please' },
  ],
  'weak-roll': [
    { ar: 'من عينك 😤', en: 'That’s your evil eye 😤' },
    { ar: 'عبتغش', en: 'You’re cheating' },
    { ar: 'بسيطة!', en: 'No big deal!' },
  ],
  stuck: [
    { ar: 'ارتاح، أنا بلعب عنك', en: 'Relax, I’ll play for you' },
    { ar: 'وين رايح؟ كله مسكّر', en: 'Where to? It’s all closed' },
    { ar: 'معلش بعد وحدة؟', en: 'Never mind. One more?' },
  ],
  slow: [
    { ar: 'نمت؟ 😴', en: 'Asleep? 😴' },
    { ar: 'برد الشاي!', en: 'The tea’s gone cold!' },
    { ar: 'صعبة مو؟؟', en: 'Tough one, isn’t it?' },
  ],
  ahead: [
    { ar: 'شكلك مش مركز اليوم', en: 'You don’t seem focused today' },
    { ar: 'بعدك هون؟؟', en: 'Still here?' },
    { ar: 'اعذرني مستعجل 😂', en: 'Excuse me, I’m in a hurry 😂' },
  ],
  escaped: [
    { ar: 'ماشي، إلك يوم', en: 'Fine. Your day will come' },
    { ar: 'حظ مبتدئين!', en: 'Beginner’s luck!' },
    { ar: 'لا تفرح كتير', en: 'Don’t celebrate too much' },
  ],
  won: [
    { ar: 'تعيش وتاكل غيرها 😄', en: 'Better luck next time 😄' },
    { ar: 'سجلي واحد عندك', en: 'Mark one down for me' },
    { ar: 'بعد وللا وجعتك ايدك؟', en: 'Another, or does your hand hurt?' },
  ],
  lost: [
    { ar: 'غشاش 😤', en: 'Cheater 😤' },
    { ar: 'رح مرقلك ياها هالمرة', en: 'I’ll let you have this one' },
    { ar: 'حظ مبتدئين 😏', en: 'Beginner’s luck 😏' },
  ],
  friendly: [
    { ar: 'لعبة حلوة 👏', en: 'Good game 👏' },
    { ar: 'ملعوبة!', en: 'Well played!' },
    { ar: 'الله يعطيك العافية', en: 'More strength to you' },
  ],
};

export const lineId = (situation: Situation, index: number): string => `${situation}-${index}`;

/** null for a line this version of the game does not know. */
export function findLine(id: string): Line | null {
  const situation = SITUATIONS.find((name) => id.startsWith(`${name}-`));
  return (situation && TEASES[situation][Number(id.slice(situation.length + 1))]) ?? null;
}

export const wordsOf = (line: Line, to: Gender = 'male'): string => (to === 'female' && line.female) || line.ar;
