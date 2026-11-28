export interface EntryCategory {
  readonly id: string;
  readonly label: string;
  readonly count: number;
  readonly description: string;
}

export interface TocChapter {
  readonly part: string;
  readonly title: string;
  readonly entries: string;
  readonly pages: string;
}

export interface VocabularySample {
  readonly number: number;
  readonly word: string;
  readonly partOfSpeech: string;
  readonly hinglish: string;
  readonly example: string;
}

export interface PhrasalVerbSample {
  readonly number: number;
  readonly expression: string;
  readonly hinglish: string;
  readonly example: string;
}

export interface SentenceSample {
  readonly number: number;
  readonly context: string;
  readonly english: string;
  readonly hinglish: string;
}

export const PRODUCT_META = {
  title: '6,000 English Learning Entries',
  subtitle: 'Vocabulary, Phrasal Verbs, Phrases, Sentence Patterns & Ready-to-use Sentences',
  author: 'Gyan Singh',
  pages: 192,
  totalEntries: 6000,
  priceInr: 199,
  currency: 'INR',
  language: 'English with Hindi meanings in Hinglish',
  format: 'PDF',
  defaultSupportEmail: 'gyanm775@gmail.com',
  defaultWhatsAppNumber: '918052593075',
} as const;

export const ENTRY_BREAKDOWN: readonly EntryCategory[] = [
  {
    id: 'vocabulary',
    label: 'Vocabulary Entries',
    count: 3786,
    description: 'Parts 1 to 3 (Entries 1–3786): Practical everyday, academic, and workplace words with Hinglish meanings.',
  },
  {
    id: 'phrasal-verbs',
    label: 'Phrasal Verbs',
    count: 166,
    description: 'Part 4 (Entries 3787–3952): High-frequency verb combinations used in office, travel, and spoken English.',
  },
  {
    id: 'phrases',
    label: 'Useful Phrases & Patterns',
    count: 667,
    description: 'Part 5 (Entries 3953–4619): Interview expressions, polite connectors, idioms, and ready sentence patterns.',
  },
  {
    id: 'sentences',
    label: 'Ready-to-Use Sentences',
    count: 1381,
    description: 'Parts 6 to 8 (Entries 4620–6000): Real-life sentences for interviews, office, bank, doctor, shopping, and home.',
  },
] as const;

export const PREVIEW_TOC: readonly TocChapter[] = [
  { part: 'Part 1', title: 'Words 1–1900', entries: '1,900 Entries', pages: 'Pages 6–62' },
  { part: 'Part 2', title: 'Words 1901–3000', entries: '1,100 Entries', pages: 'Pages 63–96' },
  { part: 'Part 3', title: 'Words 3001–3786', entries: '786 Entries', pages: 'Pages 97–118' },
  { part: 'Part 4', title: 'Phrasal Verbs 3787–3952', entries: '166 Entries', pages: 'Pages 119–124' },
  { part: 'Part 5', title: 'Useful Phrases 3953–4619', entries: '667 Entries', pages: 'Pages 125–145' },
  { part: 'Part 6', title: 'Ready-to-use Sentences 4620–5119', entries: '500 Entries', pages: 'Pages 146–162' },
  { part: 'Part 7', title: 'Ready-to-use Sentences 5120–5619', entries: '500 Entries', pages: 'Pages 163–178' },
  { part: 'Part 8', title: 'Ready-to-use Sentences 5620–6000', entries: '381 Entries', pages: 'Pages 179–192' },
] as const;

export const PREVIEW_VOCABULARY: readonly VocabularySample[] = [
  {
    number: 1,
    word: 'able',
    partOfSpeech: 'adjective',
    hinglish: 'saksham / kaabil',
    example: 'I am able to join the meeting.',
  },
  {
    number: 3,
    word: 'accept',
    partOfSpeech: 'verb',
    hinglish: 'sweekar karna',
    example: 'Please accept my apology.',
  },
  {
    number: 7,
    word: 'agree',
    partOfSpeech: 'verb',
    hinglish: 'sehmat hona',
    example: 'I agree with your idea.',
  },
  {
    number: 18,
    word: 'be',
    partOfSpeech: 'verb',
    hinglish: 'hona',
    example: 'Be patient in the interview.',
  },
] as const;

export const PREVIEW_PHRASAL_VERBS: readonly PhrasalVerbSample[] = [
  {
    number: 3787,
    expression: 'account for',
    hinglish: 'ka kaaran hona / hisaab dena',
    example: 'Who will account for this loss?',
  },
  {
    number: 3790,
    expression: 'break down',
    hinglish: 'kharab hona / toot jaana',
    example: 'My car broke down on the way.',
  },
  {
    number: 3796,
    expression: 'build up',
    hinglish: 'badhaana / majboot karna',
    example: 'Build up your confidence.',
  },
  {
    number: 3801,
    expression: 'carry on',
    hinglish: 'jaari rakhna',
    example: 'Carry on with your work.',
  },
] as const;

export const PREVIEW_SENTENCES: readonly SentenceSample[] = [
  {
    number: 4620,
    context: 'Bank',
    english: 'I would like to open a savings account.',
    hinglish: 'Main savings account kholna chaahta hoon.',
  },
  {
    number: 4682,
    context: 'Doctor & Clinic',
    english: 'Take a deep breath.',
    hinglish: 'Gehri saans lijiye.',
  },
  {
    number: 4932,
    context: 'Job Interview',
    english: 'Why did you leave your last job?',
    hinglish: 'Aapne pichhli naukri kyun chhodi?',
  },
  {
    number: 4989,
    context: 'Office Meeting',
    english: 'Let me share my screen.',
    hinglish: 'Mujhe apni screen saajha karne dijiye.',
  },
] as const;
