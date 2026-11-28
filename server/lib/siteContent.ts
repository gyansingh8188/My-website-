import { sanitizeText } from './security';

export const ALLOWED_MEDIA_SLOTS = [
  'hero-cover',
  'gallery-0',
  'gallery-1',
  'gallery-2',
  'gallery-3',
  'author-avatar',
] as const;

export type MediaSlot = (typeof ALLOWED_MEDIA_SLOTS)[number];

export function isValidMediaSlot(raw: unknown): raw is MediaSlot {
  return typeof raw === 'string' && (ALLOWED_MEDIA_SLOTS as readonly string[]).includes(raw);
}

export function isValidHexColor(raw: unknown): raw is string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim());
}

export interface SiteThemeConfig {
  preset: string;
  accentColor: string;
  accentDarkColor: string;
  headingColor: string;
  bodyTextColor: string;
  pageBgColor: string;
  surfaceBgColor: string;
  heroBgColor: string;
  footerBgColor: string;
}

export function isSafeNavHref(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 240) return false;
  if (trimmed.startsWith('#')) return /^#[a-zA-Z0-9_-]{1,64}$/.test(trimmed);
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  return /^(https?:\/\/|mailto:)/i.test(trimmed);
}

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  visible: boolean;
}

export interface StatCardItem {
  value: string;
  label: string;
  visible: boolean;
}

export interface TitleDescItem {
  title: string;
  description: string;
  visible: boolean;
}

export interface MetaRowItem {
  label: string;
  value: string;
  visible: boolean;
}

export interface PillarCardItem {
  count: string;
  tag: string;
  title: string;
  description: string;
  visible: boolean;
}

export interface BookPartItem {
  tag: string;
  title: string;
  description: string;
  footer: string;
  visible: boolean;
}

export interface GalleryCardItem {
  slot: 'gallery-0' | 'gallery-1' | 'gallery-2' | 'gallery-3';
  pageTag: string;
  title: string;
  description: string;
  alt: string;
  visible: boolean;
  showImage: boolean;
}

export interface StepCardItem {
  stepNumber: string;
  title: string;
  description: string;
  visible: boolean;
}

export interface FeatureBulletItem {
  text: string;
  visible: boolean;
}

export interface FaqItemConfig {
  question: string;
  answer: string;
  visible: boolean;
}

export interface SiteContentConfig {
  theme: SiteThemeConfig;
  header: {
    visible: boolean;
    brandMark: string;
    brandTitle: string;
    brandSubtitle: string;
    ctaLabel: string;
    navLinks: NavLinkItem[];
    authorDrawerLabel: string;
  };
  hero: {
    visible: boolean;
    showImage: boolean;
    headline: string;
    subheadline: string;
    badges: [string, string, string];
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    imageAlt: string;
  };
  stats: {
    visible: boolean;
    items: StatCardItem[];
  };
  benefits: {
    visible: boolean;
    title: string;
    items: TitleDescItem[];
  };
  inside: {
    visible: boolean;
    title: string;
    lead: string;
    metaRows: MetaRowItem[];
    pillars: PillarCardItem[];
  };
  contents: {
    visible: boolean;
    title: string;
    parts: BookPartItem[];
  };
  preview: {
    visible: boolean;
    title: string;
    lead: string;
    readerBtnLabel: string;
    sampleBtnLabel: string;
    items: GalleryCardItem[];
  };
  audience: {
    visible: boolean;
    title: string;
    items: TitleDescItem[];
  };
  howToUse: {
    visible: boolean;
    title: string;
    items: StepCardItem[];
  };
  author: {
    visible: boolean;
    showAvatarImage: boolean;
    showStory: boolean;
    showPillars: boolean;
    showDetails: boolean;
    showQuote: boolean;
    monogram: string;
    kicker: string;
    name: string;
    role: string;
    bio: string;
    storyTitle: string;
    storyPara1: string;
    storyPara2: string;
    goalTitle: string;
    goalText: string;
    messageTitle: string;
    messageText: string;
    detailsTitle: string;
    detailEdition: string;
    detailCoverage: string;
    detailLanguage: string;
    supportTitle: string;
    supportLead: string;
    quoteText: string;
  };
  pricing: {
    visible: boolean;
    title: string;
    editionLabel: string;
    cardTitle: string;
    cardMeta: string;
    termLabel: string;
    ctaLabel: string;
    trustText: string;
    features: FeatureBulletItem[];
  };
  faq: {
    visible: boolean;
    title: string;
    items: FaqItemConfig[];
  };
  finalCta: {
    visible: boolean;
    heading: string;
    primaryBtnLabel: string;
    secondaryBtnLabel: string;
  };
  footer: {
    visible: boolean;
    sectionsTitle: string;
    supportTitle: string;
    showWhatsappLink: boolean;
    whatsappLinkLabel: string;
    copyrightText: string;
    paymentNote: string;
  };
  updatedAt: string;
}

export function getDefaultSiteContent(): SiteContentConfig {
  return {
    theme: {
      preset: 'pink-burgundy',
      accentColor: '#d84b7e',
      accentDarkColor: '#8f2149',
      headingColor: '#2a1228',
      bodyTextColor: '#55394f',
      pageBgColor: '#ffffff',
      surfaceBgColor: '#fff4f8',
      heroBgColor: '#fdecf2',
      footerBgColor: '#2b0f22',
    },
    header: {
      visible: true,
      brandMark: '6K',
      brandTitle: '6,000 English Learning Entries',
      brandSubtitle: 'By Gyan Singh',
      ctaLabel: 'Buy Now',
      authorDrawerLabel: 'About the Author',
      navLinks: [
        { id: 'home', label: 'Home', href: '#hero', visible: true },
        { id: 'benefits', label: 'Benefits', href: '#benefits', visible: true },
        { id: 'inside', label: "What's Inside", href: '#whats-inside', visible: true },
        { id: 'parts', label: '8 Learning Categories', href: '#contents', visible: true },
        { id: 'preview', label: 'Preview Ebook', href: '#preview', visible: true },
        { id: 'pricing', label: 'Pricing', href: '#pricing', visible: true },
        { id: 'faq', label: 'FAQ', href: '#faq', visible: true },
      ],
    },
    hero: {
      visible: true,
      showImage: true,
      headline: 'Master English Vocabulary with 6,000 Words Phrases Sentences',
      subheadline:
        'Learn English faster with easy Hinglish meanings practical examples daily use sentences and phrasal verbs all in one ebook',
      badges: ['6,000 Learning Entries', '192 Pages', 'English + Hinglish'],
      primaryCtaLabel: 'Buy Now',
      secondaryCtaLabel: 'Preview E-book',
      imageAlt: '6,000 English Learning Entries Digital E-book Cover by Gyan Singh',
    },
    stats: {
      visible: true,
      items: [
        { value: '6,000 Entries', label: 'Numbered Items (1–6000)', visible: true },
        { value: '192 Pages', label: 'Portable Digital Edition', visible: true },
        { value: 'PDF Format', label: 'English + Hinglish Meanings', visible: true },
      ],
    },
    benefits: {
      visible: true,
      title: 'Designed for Hindi-Speaking Learners',
      items: [
        { title: '6,000+ Entries', description: 'Words, phrases & sentences', visible: true },
        { title: 'Easy Hinglish', description: 'Simple explanations', visible: true },
        { title: 'Daily Conversations', description: 'Practical English sentences', visible: true },
        { title: 'Self Learning', description: 'Learn at your own pace', visible: true },
      ],
    },
    inside: {
      visible: true,
      title: "What's Inside the E-book",
      lead: 'Four core pillars of practical English organized in one complete guide.',
      metaRows: [
        { label: 'Language', value: 'English + Hinglish', visible: true },
        { label: 'Length & Format', value: '192 Pages · Digital PDF', visible: true },
        { label: 'Author', value: 'Gyan Singh', visible: true },
      ],
      pillars: [
        {
          count: '3,786',
          tag: 'Parts 1 – 3',
          title: 'Core & Workplace Vocabulary',
          description:
            'Everyday verbs, adjectives, nouns, and workplace terms arranged alphabetically in structured 150-word blocks.',
          visible: true,
        },
        {
          count: '166',
          tag: 'Part 4',
          title: 'High-Impact Phrasal Verbs',
          description:
            'Real-world expressions like account for, break down, carry on, and build up explained clearly.',
          visible: true,
        },
        {
          count: '667',
          tag: 'Part 5',
          title: 'Useful Phrases & Sentence Patterns',
          description:
            'Common interview phrases, polite connectors, idioms, and reusable everyday sentence starters.',
          visible: true,
        },
        {
          count: '1,381',
          tag: 'Parts 6 – 8',
          title: 'Ready-to-Use Spoken Sentences',
          description:
            'Complete situational sentences for banking, doctor visits, shopping, travel, phone calls, interviews, and home.',
          visible: true,
        },
      ],
    },
    contents: {
      visible: true,
      title: 'Eight-Part Book Contents',
      parts: [
        {
          tag: 'Part 1',
          title: 'Words 1–1900',
          description: 'Foundational everyday English words with Hinglish meanings and examples.',
          footer: 'Pages 6–62 · 1,900 Entries',
          visible: true,
        },
        {
          tag: 'Part 2',
          title: 'Words 1901–3000',
          description: 'Expanded vocabulary for clearer expression in reading and conversation.',
          footer: 'Pages 63–96 · 1,100 Entries',
          visible: true,
        },
        {
          tag: 'Part 3',
          title: 'Words 3001–3786',
          description: 'Academic, office, and formal English terms for speaking and writing.',
          footer: 'Pages 97–118 · 786 Entries',
          visible: true,
        },
        {
          tag: 'Part 4',
          title: 'Phrasal Verbs 3787–3952',
          description: 'Essential verb expressions used in daily speech and workplace emails.',
          footer: 'Pages 119–124 · 166 Entries',
          visible: true,
        },
        {
          tag: 'Part 5',
          title: 'Useful Phrases 3953–4619',
          description: 'Common conversation phrases, idioms, and reusable sentence patterns.',
          footer: 'Pages 125–145 · 667 Entries',
          visible: true,
        },
        {
          tag: 'Part 6',
          title: 'Ready-to-use Sentences 4620–5119',
          description: 'Situational lines for banking, doctor visits, shopping, travel, and interviews.',
          footer: 'Pages 146–162 · 500 Entries',
          visible: true,
        },
        {
          tag: 'Part 7',
          title: 'Ready-to-use Sentences 5120–5619',
          description: 'Everyday dialogues for school, weather, renting, online shopping, and sports.',
          footer: 'Pages 163–178 · 500 Entries',
          visible: true,
        },
        {
          tag: 'Part 8',
          title: 'Ready-to-use Sentences 5620–6000',
          description: 'Daily routine, money matters, cooking, family, office work, and emergencies.',
          footer: 'Pages 179–192 · 381 Entries',
          visible: true,
        },
      ],
    },
    preview: {
      visible: true,
      title: 'E-book Preview Gallery',
      lead: 'Inspect real sample pages from the 192-page PDF before buying.',
      readerBtnLabel: 'Open Reader Modal',
      sampleBtnLabel: 'Free 5-Page Sample PDF',
      items: [
        {
          slot: 'gallery-0',
          pageTag: 'Page 1',
          title: 'Cover Page',
          description: 'Edition title, 5 core content pillars, and structured Hinglish guide overview.',
          alt: 'Cover Page sample of 6,000 English Learning Entries',
          visible: true,
          showImage: true,
        },
        {
          slot: 'gallery-1',
          pageTag: 'Page 6',
          title: 'Vocabulary Sample Page',
          description: 'Part 1 entries #1–20: numbered words, Hinglish meanings, and clean example sentences.',
          alt: 'Vocabulary sample page showing Part 1 Words 1 to 1900 with Hinglish meanings',
          visible: true,
          showImage: true,
        },
        {
          slot: 'gallery-2',
          pageTag: 'Page 119',
          title: 'Phrasal Verbs Sample',
          description: 'Part 4 entries #3787–3806: everyday verb phrases explained for workplace and speech.',
          alt: 'Phrasal Verbs sample page showing Part 4 entries 3787 to 3952',
          visible: true,
          showImage: true,
        },
        {
          slot: 'gallery-3',
          pageTag: 'Page 146',
          title: 'Ready-to-use Sentences Sample',
          description: 'Part 6 entries #4620–4647: practical real-world bank and daily situation lines.',
          alt: 'Ready-to-use Sentences sample page showing Part 6 everyday sentences',
          visible: true,
          showImage: true,
        },
      ],
    },
    audience: {
      visible: true,
      title: 'Who Should Read This Book',
      items: [
        {
          title: 'Hindi-Medium Students',
          description: 'Build school, college, and exam vocabulary with clear Hinglish meanings.',
          visible: true,
        },
        {
          title: 'Job & Interview Candidates',
          description: 'Practice confident interview phrases and spoken answers for common questions.',
          visible: true,
        },
        {
          title: 'Working Professionals',
          description: 'Improve daily office emails, client calls, and meeting expressions.',
          visible: true,
        },
        {
          title: 'Self-Paced Learners',
          description: 'Follow a numbered study routine directly on your phone offline.',
          visible: true,
        },
      ],
    },
    howToUse: {
      visible: true,
      title: 'How to Use This Book',
      items: [
        {
          stepNumber: '01',
          title: 'Study 10 a Day',
          description: 'Read ten numbered entries daily and write one new sentence of your own.',
          visible: true,
        },
        {
          stepNumber: '02',
          title: 'Say It Aloud',
          description: 'Speak each example sentence out loud to build fluency and confidence.',
          visible: true,
        },
        {
          stepNumber: '03',
          title: 'Revise Weekly',
          description: 'Cover the Hinglish column on past entries to test your memory.',
          visible: true,
        },
        {
          stepNumber: '04',
          title: 'Use the Contents Page',
          description: 'Jump straight to word blocks, phrasal verbs, or real-life sentence topics.',
          visible: true,
        },
      ],
    },
    author: {
      visible: true,
      showAvatarImage: false,
      showStory: true,
      showPillars: true,
      showDetails: true,
      showQuote: true,
      monogram: 'GS',
      kicker: 'ABOUT THE AUTHOR',
      name: 'Gyan Singh',
      role: 'Creator of 6,000 English Learning Entries E-book',
      bio: 'Gyan Singh created this English learning resource for learners across India who think in Hindi and want to improve their everyday English vocabulary and communication skills through simple, practical Hinglish explanations.',
      storyTitle: 'WHY I CREATED THIS BOOK',
      storyPara1:
        'I believe learning English should be simple, practical, and accessible to everyone. Many learners understand concepts better when English is explained in a language they are comfortable with.',
      storyPara2:
        "That’s why I created this collection of 6,000 learning entries to make everyday English learning easier and more useful.",
      goalTitle: 'MY GOAL',
      goalText:
        'To help learners build confidence in English through vocabulary, phrasal verbs, useful phrases, and everyday sentences.',
      messageTitle: 'A MESSAGE TO LEARNERS',
      messageText:
        'Keep learning, keep practising, and never be afraid of making mistakes. Every new word you learn brings you one step closer to better English communication.',
      detailsTitle: 'BOOK DETAILS',
      detailEdition: '192 Pages Digital PDF',
      detailCoverage: '6,000 Learning Entries',
      detailLanguage: 'English + Hinglish',
      supportTitle: 'CONTACT & SUPPORT',
      supportLead: 'For E-book related questions and support:',
      quoteText: "English is not just a language to learn it’s a skill to build confidence",
    },
    pricing: {
      visible: true,
      title: 'Simple, Transparent Pricing',
      editionLabel: 'Complete Digital PDF Guide',
      cardTitle: '6,000 English Learning Entries',
      cardMeta: 'By Gyan Singh · 192 Pages · English + Hinglish',
      termLabel: 'One-time payment (INR)',
      ctaLabel: 'Buy Now & Download PDF',
      trustText: 'UPI (GPay, PhonePe, Paytm) · Cards · NetBanking · Razorpay Secured',
      features: [
        { text: 'Complete 192-page portable PDF E-book', visible: true },
        { text: 'Parts 1–3: 3,786 practical vocabulary entries', visible: true },
        { text: 'Part 4: 166 high-utility phrasal verbs', visible: true },
        { text: 'Part 5: 667 useful phrases & sentence patterns', visible: true },
        { text: 'Parts 6–8: 1,381 ready-to-use everyday sentences', visible: true },
        { text: 'Instant PDF download after payment verification', visible: true },
      ],
    },
    faq: {
      visible: true,
      title: 'Frequently Asked Questions',
      items: [
        {
          question: '1. Is this a physical printed book or a digital PDF E-book?',
          answer:
            'This is a 192-page digital PDF E-book. Nothing is shipped physically — after payment verification, you can immediately download the PDF to your phone, tablet, or computer.',
          visible: true,
        },
        {
          question: '2. What language are the explanations written in?',
          answer:
            'All 6,000 entries are in English with clear Hindi meanings written in Hinglish (Hindi using easy English letters), paired with a simple example sentence.',
          visible: true,
        },
        {
          question: '3. How do I get the PDF after payment?',
          answer:
            'Right after Razorpay payment verification, your Download Ebook button appears immediately and the link is also sent to your email address.',
          visible: true,
        },
        {
          question: '4. Can I open and read this PDF on my mobile phone offline?',
          answer:
            'Yes. It works on Android, iPhone, tablets, Windows, and Mac. Once downloaded, no internet is needed.',
          visible: true,
        },
        {
          question: '5. What if I need help with my download link or payment?',
          answer:
            'Reach support on WhatsApp (8052593075) or email gyanm775@gmail.com with your Order ID or payment reference.',
          visible: true,
        },
      ],
    },
    finalCta: {
      visible: true,
      heading: 'Get All 6,000 English Entries in One Portable 192-Page PDF',
      primaryBtnLabel: 'Buy Now',
      secondaryBtnLabel: 'View Sample Pages',
    },
    footer: {
      visible: true,
      sectionsTitle: 'Sections',
      supportTitle: 'Policies & Support',
      showWhatsappLink: true,
      whatsappLinkLabel: 'WhatsApp Support',
      copyrightText: '© 2026 Gyan Singh. All rights reserved.',
      paymentNote: 'Secure payments via Razorpay.',
    },
    updatedAt: new Date(0).toISOString(),
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function pickStr(raw: unknown, maxLen: number, fallback: string): string {
  const cleaned = sanitizeText(raw, maxLen).replace(/[<>]/g, '').trim();
  return cleaned || fallback;
}

function pickAllowEmptyStr(raw: unknown, maxLen: number, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  return sanitizeText(raw, maxLen).replace(/[<>]/g, '').trim();
}

function pickBool(raw: unknown, fallback: boolean): boolean {
  return typeof raw === 'boolean' ? raw : fallback;
}

function mergeFixedArray<T>(
  rawArr: unknown,
  defaults: T[],
  mapFn: (rawItem: Record<string, unknown>, defItem: T, idx: number) => T
): T[] {
  if (!Array.isArray(rawArr)) return defaults;
  return defaults.map((defItem, idx) => mapFn(asRecord(rawArr[idx]), defItem, idx));
}

function pickHexColor(raw: unknown, fallback: string): string {
  if (!isValidHexColor(raw)) return fallback;
  return raw.trim().toLowerCase();
}

export function resolveEffectiveSiteContent(saved: Partial<SiteContentConfig> | null | undefined): SiteContentConfig {
  const def = getDefaultSiteContent();
  if (!saved || typeof saved !== 'object') {
    return def;
  }

  const s = asRecord(saved);
  const th = asRecord(s.theme);
  const h = asRecord(s.header);
  const hero = asRecord(s.hero);
  const stats = asRecord(s.stats);
  const benefits = asRecord(s.benefits);
  const inside = asRecord(s.inside);
  const contents = asRecord(s.contents);
  const preview = asRecord(s.preview);
  const audience = asRecord(s.audience);
  const howToUse = asRecord(s.howToUse);
  const author = asRecord(s.author);
  const pricing = asRecord(s.pricing);
  const faq = asRecord(s.faq);
  const finalCta = asRecord(s.finalCta);
  const footer = asRecord(s.footer);

  const rawBadges = Array.isArray(hero.badges) ? hero.badges : def.hero.badges;
  const badges: [string, string, string] = [
    pickAllowEmptyStr(rawBadges[0], 60, def.hero.badges[0]),
    pickAllowEmptyStr(rawBadges[1], 60, def.hero.badges[1]),
    pickAllowEmptyStr(rawBadges[2], 60, def.hero.badges[2]),
  ];

  const rawFaq = Array.isArray(faq.items) ? faq.items.slice(0, 12) : null;
  const faqItems: FaqItemConfig[] = rawFaq
    ? rawFaq
        .map((item, idx) => {
          const rec = asRecord(item);
          const fallback = def.faq.items[idx] || { question: '', answer: '', visible: true };
          const question = pickStr(rec.question, 220, fallback.question);
          const answer = pickStr(rec.answer, 900, fallback.answer);
          if (!question || !answer) return null;
          return {
            question,
            answer,
            visible: pickBool(rec.visible, true),
          };
        })
        .filter((x): x is FaqItemConfig => Boolean(x))
    : def.faq.items;

  return {
    theme: {
      preset: pickStr(th.preset, 32, def.theme.preset),
      accentColor: pickHexColor(th.accentColor, def.theme.accentColor),
      accentDarkColor: pickHexColor(th.accentDarkColor, def.theme.accentDarkColor),
      headingColor: pickHexColor(th.headingColor, def.theme.headingColor),
      bodyTextColor: pickHexColor(th.bodyTextColor, def.theme.bodyTextColor),
      pageBgColor: pickHexColor(th.pageBgColor, def.theme.pageBgColor),
      surfaceBgColor: pickHexColor(th.surfaceBgColor, def.theme.surfaceBgColor),
      heroBgColor: pickHexColor(th.heroBgColor, def.theme.heroBgColor),
      footerBgColor: pickHexColor(th.footerBgColor, def.theme.footerBgColor),
    },
    header: {
      visible: pickBool(h.visible, def.header.visible),
      brandMark: pickStr(h.brandMark, 6, def.header.brandMark),
      brandTitle: pickStr(h.brandTitle, 120, def.header.brandTitle),
      brandSubtitle: pickAllowEmptyStr(h.brandSubtitle, 80, def.header.brandSubtitle),
      ctaLabel: pickStr(h.ctaLabel, 40, def.header.ctaLabel),
      authorDrawerLabel: pickStr(h.authorDrawerLabel, 40, def.header.authorDrawerLabel),
      navLinks: mergeFixedArray(h.navLinks, def.header.navLinks, (rec, item) => ({
        id: item.id,
        label: pickStr(rec.label, 40, item.label),
        href: isSafeNavHref(rec.href) ? String(rec.href).trim() : item.href,
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    hero: {
      visible: pickBool(hero.visible, def.hero.visible),
      showImage: pickBool(hero.showImage, def.hero.showImage),
      headline: pickStr(hero.headline, 180, def.hero.headline),
      subheadline: pickStr(hero.subheadline, 360, def.hero.subheadline),
      badges,
      primaryCtaLabel: pickStr(hero.primaryCtaLabel, 40, def.hero.primaryCtaLabel),
      secondaryCtaLabel: pickStr(hero.secondaryCtaLabel, 40, def.hero.secondaryCtaLabel),
      imageAlt: pickStr(hero.imageAlt, 140, def.hero.imageAlt),
    },
    stats: {
      visible: pickBool(stats.visible, def.stats.visible),
      items: mergeFixedArray(stats.items, def.stats.items, (rec, item) => ({
        value: pickStr(rec.value, 60, item.value),
        label: pickStr(rec.label, 80, item.label),
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    benefits: {
      visible: pickBool(benefits.visible, def.benefits.visible),
      title: pickStr(benefits.title, 140, def.benefits.title),
      items: mergeFixedArray(benefits.items, def.benefits.items, (rec, item) => ({
        title: pickStr(rec.title, 80, item.title),
        description: pickStr(rec.description, 160, item.description),
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    inside: {
      visible: pickBool(inside.visible, def.inside.visible),
      title: pickStr(inside.title, 140, def.inside.title),
      lead: pickStr(inside.lead, 240, def.inside.lead),
      metaRows: mergeFixedArray(inside.metaRows, def.inside.metaRows, (rec, item) => ({
        label: pickStr(rec.label, 50, item.label),
        value: pickStr(rec.value, 80, item.value),
        visible: pickBool(rec.visible, item.visible),
      })),
      pillars: mergeFixedArray(inside.pillars, def.inside.pillars, (rec, item) => ({
        count: pickStr(rec.count, 24, item.count),
        tag: pickStr(rec.tag, 40, item.tag),
        title: pickStr(rec.title, 90, item.title),
        description: pickStr(rec.description, 260, item.description),
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    contents: {
      visible: pickBool(contents.visible, def.contents.visible),
      title: pickStr(contents.title, 140, def.contents.title),
      parts: mergeFixedArray(contents.parts, def.contents.parts, (rec, item) => ({
        tag: pickStr(rec.tag, 32, item.tag),
        title: pickStr(rec.title, 90, item.title),
        description: pickStr(rec.description, 220, item.description),
        footer: pickStr(rec.footer, 80, item.footer),
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    preview: {
      visible: pickBool(preview.visible, def.preview.visible),
      title: pickStr(preview.title, 140, def.preview.title),
      lead: pickStr(preview.lead, 240, def.preview.lead),
      readerBtnLabel: pickStr(preview.readerBtnLabel, 50, def.preview.readerBtnLabel),
      sampleBtnLabel: pickStr(preview.sampleBtnLabel, 50, def.preview.sampleBtnLabel),
      items: mergeFixedArray(preview.items, def.preview.items, (rec, item) => ({
        slot: item.slot,
        pageTag: pickStr(rec.pageTag, 32, item.pageTag),
        title: pickStr(rec.title, 90, item.title),
        description: pickStr(rec.description, 220, item.description),
        alt: pickStr(rec.alt, 140, item.alt),
        visible: pickBool(rec.visible, item.visible),
        showImage: pickBool(rec.showImage, item.showImage),
      })),
    },
    audience: {
      visible: pickBool(audience.visible, def.audience.visible),
      title: pickStr(audience.title, 140, def.audience.title),
      items: mergeFixedArray(audience.items, def.audience.items, (rec, item) => ({
        title: pickStr(rec.title, 90, item.title),
        description: pickStr(rec.description, 200, item.description),
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    howToUse: {
      visible: pickBool(howToUse.visible, def.howToUse.visible),
      title: pickStr(howToUse.title, 140, def.howToUse.title),
      items: mergeFixedArray(howToUse.items, def.howToUse.items, (rec, item) => ({
        stepNumber: pickStr(rec.stepNumber, 8, item.stepNumber),
        title: pickStr(rec.title, 90, item.title),
        description: pickStr(rec.description, 200, item.description),
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    author: {
      visible: pickBool(author.visible, def.author.visible),
      showAvatarImage: pickBool(author.showAvatarImage, def.author.showAvatarImage),
      showStory: pickBool(author.showStory, def.author.showStory),
      showPillars: pickBool(author.showPillars, def.author.showPillars),
      showDetails: pickBool(author.showDetails, def.author.showDetails),
      showQuote: pickBool(author.showQuote, def.author.showQuote),
      monogram: pickStr(author.monogram, 6, def.author.monogram),
      kicker: pickStr(author.kicker, 50, def.author.kicker),
      name: pickStr(author.name, 80, def.author.name),
      role: pickStr(author.role, 120, def.author.role),
      bio: pickStr(author.bio, 500, def.author.bio),
      storyTitle: pickStr(author.storyTitle, 80, def.author.storyTitle),
      storyPara1: pickStr(author.storyPara1, 500, def.author.storyPara1),
      storyPara2: pickAllowEmptyStr(author.storyPara2, 500, def.author.storyPara2),
      goalTitle: pickStr(author.goalTitle, 60, def.author.goalTitle),
      goalText: pickStr(author.goalText, 350, def.author.goalText),
      messageTitle: pickStr(author.messageTitle, 60, def.author.messageTitle),
      messageText: pickStr(author.messageText, 350, def.author.messageText),
      detailsTitle: pickStr(author.detailsTitle, 60, def.author.detailsTitle),
      detailEdition: pickStr(author.detailEdition, 80, def.author.detailEdition),
      detailCoverage: pickStr(author.detailCoverage, 80, def.author.detailCoverage),
      detailLanguage: pickStr(author.detailLanguage, 80, def.author.detailLanguage),
      supportTitle: pickStr(author.supportTitle, 60, def.author.supportTitle),
      supportLead: pickStr(author.supportLead, 160, def.author.supportLead),
      quoteText: pickStr(author.quoteText, 240, def.author.quoteText),
    },
    pricing: {
      visible: pickBool(pricing.visible, def.pricing.visible),
      title: pickStr(pricing.title, 140, def.pricing.title),
      editionLabel: pickStr(pricing.editionLabel, 80, def.pricing.editionLabel),
      cardTitle: pickStr(pricing.cardTitle, 120, def.pricing.cardTitle),
      cardMeta: pickStr(pricing.cardMeta, 140, def.pricing.cardMeta),
      termLabel: pickStr(pricing.termLabel, 60, def.pricing.termLabel),
      ctaLabel: pickStr(pricing.ctaLabel, 60, def.pricing.ctaLabel),
      trustText: pickAllowEmptyStr(pricing.trustText, 160, def.pricing.trustText),
      features: mergeFixedArray(pricing.features, def.pricing.features, (rec, item) => ({
        text: pickStr(rec.text, 140, item.text),
        visible: pickBool(rec.visible, item.visible),
      })),
    },
    faq: {
      visible: pickBool(faq.visible, def.faq.visible),
      title: pickStr(faq.title, 140, def.faq.title),
      items: faqItems,
    },
    finalCta: {
      visible: pickBool(finalCta.visible, def.finalCta.visible),
      heading: pickStr(finalCta.heading, 180, def.finalCta.heading),
      primaryBtnLabel: pickStr(finalCta.primaryBtnLabel, 50, def.finalCta.primaryBtnLabel),
      secondaryBtnLabel: pickStr(finalCta.secondaryBtnLabel, 50, def.finalCta.secondaryBtnLabel),
    },
    footer: {
      visible: pickBool(footer.visible, def.footer.visible),
      sectionsTitle: pickStr(footer.sectionsTitle, 60, def.footer.sectionsTitle),
      supportTitle: pickStr(footer.supportTitle, 60, def.footer.supportTitle),
      showWhatsappLink: pickBool(footer.showWhatsappLink, def.footer.showWhatsappLink),
      whatsappLinkLabel: pickStr(footer.whatsappLinkLabel, 50, def.footer.whatsappLinkLabel),
      copyrightText: pickStr(footer.copyrightText, 140, def.footer.copyrightText),
      paymentNote: pickAllowEmptyStr(footer.paymentNote, 140, def.footer.paymentNote),
    },
    updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : def.updatedAt,
  };
}

export function validateSiteContentPayload(
  body: unknown
): { ok: true; content: SiteContentConfig } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Invalid site content payload.' };
  }

  const raw = asRecord(body);
  const rawTheme = asRecord(raw.theme);
  const themeColorKeys: (keyof SiteThemeConfig)[] = [
    'accentColor',
    'accentDarkColor',
    'headingColor',
    'bodyTextColor',
    'pageBgColor',
    'surfaceBgColor',
    'heroBgColor',
    'footerBgColor',
  ];
  for (const key of themeColorKeys) {
    const val = rawTheme[key];
    if (val !== undefined && val !== '' && !isValidHexColor(val)) {
      return {
        ok: false,
        error: 'Theme colors must be valid 6-digit hex codes (for example #d84b7e).',
      };
    }
  }

  const rawHeader = asRecord(raw.header);
  if (Array.isArray(rawHeader.navLinks)) {
    for (const link of rawHeader.navLinks) {
      const rec = asRecord(link);
      if (rec.href !== undefined && !isSafeNavHref(rec.href)) {
        return {
          ok: false,
          error: 'Navigation link URLs must start with #, /, https://, http://, or mailto:.',
        };
      }
    }
  }

  const resolved = resolveEffectiveSiteContent(body as Partial<SiteContentConfig>);
  resolved.updatedAt = new Date().toISOString();
  return { ok: true, content: resolved };
}
