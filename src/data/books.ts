import type { BibleLang } from '../types/verse';

export const CANONICAL_BOOKS: Record<BibleLang, readonly string[]> = {
  pt: [
    'Gênesis', 'Êxodo', 'Levítico', 'Números', 'Deuteronômio', 'Josué',
    'Juízes', 'Rute', '1 Samuel', '2 Samuel', '1 Reis', '2 Reis',
    '1 Crônicas', '2 Crônicas', 'Esdras', 'Neemias', 'Ester', 'Jó',
    'Salmos', 'Provérbios', 'Eclesiastes', 'Cânticos', 'Isaías', 'Jeremias',
    'Lamentações', 'Ezequiel', 'Daniel', 'Oséias', 'Joel', 'Amós',
    'Obadias', 'Jonas', 'Miquéias', 'Naum', 'Habacuque', 'Sofonias',
    'Ageu', 'Zacarias', 'Malaquias', 'Mateus', 'Marcos', 'Lucas',
    'João', 'Atos', 'Romanos', '1 Coríntios', '2 Coríntios', 'Gálatas',
    'Efésios', 'Filipenses', 'Colossenses', '1 Tessalonicenses',
    '2 Tessalonicenses', '1 Timóteo', '2 Timóteo', 'Tito', 'Filemom',
    'Hebreus', 'Tiago', '1 Pedro', '2 Pedro', '1 João', '2 João',
    '3 João', 'Judas', 'Apocalipse',
  ],
  en: [
    'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua',
    'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings',
    '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 'Job',
    'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah',
    'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel',
    'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah',
    'Haggai', 'Zechariah', 'Malachi', 'Matthew', 'Mark', 'Luke', 'John',
    'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians',
    'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians',
    '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon',
    'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John',
    'Jude', 'Revelation',
  ],
  es: [
    'Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio', 'Josué',
    'Jueces', 'Rut', '1 Samuel', '2 Samuel', '1 Reyes', '2 Reyes',
    '1 Crónicas', '2 Crónicas', 'Esdras', 'Nehemías', 'Ester', 'Job',
    'Salmos', 'Proverbios', 'Eclesiastés', 'Cantares', 'Isaías', 'Jeremías',
    'Lamentaciones', 'Ezequiel', 'Daniel', 'Oseas', 'Joel', 'Amós',
    'Abdías', 'Jonás', 'Miqueas', 'Nahúm', 'Habacuc', 'Sofonías',
    'Hageo', 'Zacarías', 'Malaquías', 'Mateo', 'Marcos', 'Lucas', 'Juan',
    'Hechos', 'Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios',
    'Filipenses', 'Colosenses', '1 Tesalonicenses', '2 Tesalonicenses',
    '1 Timoteo', '2 Timoteo', 'Tito', 'Filemón', 'Hebreos', 'Santiago',
    '1 Pedro', '2 Pedro', '1 Juan', '2 Juan', '3 Juan', 'Judas',
    'Apocalipsis',
  ],
};

const EXTRA_ALIASES: Record<BibleLang, Record<string, number>> = {
  pt: {
    salmo: 19,
    'cântico dos cânticos': 22,
    cantares: 22,
    'atos dos apóstolos': 44,
    timoteo: 54,
  },
  en: {
    psalm: 19,
    'song of songs': 22,
  },
  es: {
    salmo: 19,
    proverbio: 20,
    'cantar de los cantares': 22,
    'cantares de salomón': 22,
    cantar: 22,
    'san mateo': 40,
    'san marcos': 41,
    'san lucas': 42,
    'san juan': 43,
    'hechos de los apóstoles': 44,
    revelación: 66,
    ruth: 8,
    esther: 17,
  },
};

export function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const BOOK_LOOKUP: Record<BibleLang, Map<string, number>> = {
  pt: new Map(),
  en: new Map(),
  es: new Map(),
};

for (const lang of ['pt', 'en', 'es'] as const) {
  CANONICAL_BOOKS[lang].forEach((name, idx) => {
    const num = idx + 1;
    BOOK_LOOKUP[lang].set(name.toLowerCase(), num);
    BOOK_LOOKUP[lang].set(stripDiacritics(name), num);
  });
  for (const [alias, num] of Object.entries(EXTRA_ALIASES[lang])) {
    BOOK_LOOKUP[lang].set(alias.toLowerCase(), num);
    BOOK_LOOKUP[lang].set(stripDiacritics(alias), num);
  }
}

export const BOOK_NR_TO_USFM: Readonly<Record<number, string>> = {
  1: 'GEN', 2: 'EXO', 3: 'LEV', 4: 'NUM', 5: 'DEU', 6: 'JOS', 7: 'JDG',
  8: 'RUT', 9: '1SA', 10: '2SA', 11: '1KI', 12: '2KI', 13: '1CH', 14: '2CH',
  15: 'EZR', 16: 'NEH', 17: 'EST', 18: 'JOB', 19: 'PSA', 20: 'PRO', 21: 'ECC',
  22: 'SNG', 23: 'ISA', 24: 'JER', 25: 'LAM', 26: 'EZK', 27: 'DAN', 28: 'HOS',
  29: 'JOL', 30: 'AMO', 31: 'OBA', 32: 'JON', 33: 'MIC', 34: 'NAM', 35: 'HAB',
  36: 'ZEP', 37: 'HAG', 38: 'ZEC', 39: 'MAL', 40: 'MAT', 41: 'MRK', 42: 'LUK',
  43: 'JHN', 44: 'ACT', 45: 'ROM', 46: '1CO', 47: '2CO', 48: 'GAL', 49: 'EPH',
  50: 'PHP', 51: 'COL', 52: '1TH', 53: '2TH', 54: '1TI', 55: '2TI', 56: 'TIT',
  57: 'PHM', 58: 'HEB', 59: 'JAS', 60: '1PE', 61: '2PE', 62: '1JN', 63: '2JN',
  64: '3JN', 65: 'JUD', 66: 'REV',
};

export const USFM_TO_BOOK_NR: Readonly<Record<string, number>> = Object.fromEntries(
  Object.entries(BOOK_NR_TO_USFM).map(([k, v]) => [v, Number(k)]),
);

export const BOOK_CHAPTER_VERSE_COUNTS: Readonly<Record<number, readonly number[]>> = {
  1: [31, 25, 24, 26, 32, 22, 24, 22, 29, 32, 32, 20, 18, 24, 21, 16, 27, 33, 38, 18, 34, 24, 20, 67, 34, 35, 46, 22, 35, 43, 55, 32, 20, 31, 29, 43, 36, 30, 23, 23, 57, 38, 34, 34, 28, 34, 31, 22, 33, 26],
  2: [22, 25, 22, 31, 23, 30, 25, 32, 35, 29, 10, 51, 22, 31, 27, 36, 16, 27, 25, 26, 36, 31, 33, 18, 40, 37, 21, 43, 46, 38, 18, 35, 23, 35, 35, 38, 29, 31, 43, 38],
  3: [17, 16, 17, 35, 19, 30, 38, 36, 24, 20, 47, 8, 59, 57, 33, 34, 16, 30, 37, 27, 24, 33, 44, 23, 55, 46, 34],
  4: [54, 34, 51, 49, 31, 27, 89, 26, 23, 36, 35, 16, 33, 45, 41, 50, 13, 32, 22, 29, 35, 41, 30, 25, 18, 65, 23, 31, 40, 16, 54, 42, 56, 29, 34, 13],
  5: [46, 37, 29, 49, 33, 25, 26, 20, 29, 22, 32, 32, 18, 29, 23, 22, 20, 22, 21, 20, 23, 30, 25, 22, 19, 19, 26, 68, 29, 20, 30, 52, 29, 12],
  6: [18, 24, 17, 24, 15, 27, 26, 35, 27, 43, 23, 24, 33, 15, 63, 10, 18, 28, 51, 9, 45, 34, 16, 33],
  7: [36, 23, 31, 24, 31, 40, 25, 35, 57, 18, 40, 15, 25, 20, 20, 31, 13, 31, 30, 48, 25],
  8: [22, 23, 18, 22],
  9: [28, 36, 21, 22, 12, 21, 17, 22, 27, 27, 15, 25, 23, 52, 35, 23, 58, 30, 24, 42, 15, 23, 29, 22, 44, 25, 12, 25, 11, 31, 13],
  10: [27, 32, 39, 12, 25, 23, 29, 18, 13, 19, 27, 31, 39, 33, 37, 23, 29, 33, 43, 26, 22, 51, 39, 25],
  11: [53, 46, 28, 34, 18, 38, 51, 66, 28, 29, 43, 33, 34, 31, 34, 34, 24, 46, 21, 43, 29, 53],
  12: [18, 25, 27, 44, 27, 33, 20, 29, 37, 36, 21, 21, 25, 29, 38, 20, 41, 37, 37, 21, 26, 20, 37, 20, 30],
  13: [54, 55, 24, 43, 26, 81, 40, 40, 44, 14, 47, 40, 14, 17, 29, 43, 27, 17, 19, 8, 30, 19, 32, 31, 31, 32, 34, 21, 30],
  14: [17, 18, 17, 22, 14, 42, 22, 18, 31, 19, 23, 16, 22, 15, 19, 14, 19, 34, 11, 37, 20, 12, 21, 27, 28, 23, 9, 27, 36, 27, 21, 33, 25, 33, 27, 23],
  15: [11, 70, 13, 24, 17, 22, 28, 36, 15, 44],
  16: [11, 20, 32, 23, 19, 19, 73, 18, 38, 39, 36, 47, 31],
  17: [22, 23, 15, 17, 14, 14, 10, 17, 32, 3],
  18: [22, 13, 26, 21, 27, 30, 21, 22, 35, 22, 20, 25, 28, 22, 35, 22, 16, 21, 29, 29, 34, 30, 17, 25, 6, 14, 23, 28, 25, 31, 40, 22, 33, 37, 16, 33, 24, 41, 30, 24, 34, 17],
  19: [6, 12, 8, 8, 12, 10, 17, 9, 20, 18, 7, 8, 6, 7, 5, 11, 15, 50, 14, 9, 13, 31, 6, 10, 22, 12, 14, 9, 11, 12, 24, 11, 22, 22, 28, 12, 40, 22, 13, 17, 13, 11, 5, 26, 17, 11, 9, 14, 20, 23, 19, 9, 6, 7, 23, 13, 11, 11, 17, 12, 8, 12, 11, 10, 13, 20, 7, 35, 36, 5, 24, 20, 28, 23, 10, 12, 20, 72, 13, 19, 16, 8, 18, 12, 13, 17, 7, 18, 52, 17, 16, 15, 5, 23, 11, 13, 12, 9, 9, 5, 8, 28, 22, 35, 45, 48, 43, 13, 31, 7, 10, 10, 9, 8, 18, 19, 2, 29, 176, 7, 8, 9, 4, 8, 5, 6, 5, 6, 8, 8, 3, 18, 3, 3, 21, 26, 9, 8, 24, 13, 10, 7, 12, 15, 21, 10, 20, 14, 9, 6],
  20: [33, 22, 35, 27, 23, 35, 27, 36, 18, 32, 31, 28, 25, 35, 33, 33, 28, 24, 29, 30, 31, 29, 35, 34, 28, 28, 27, 28, 27, 33, 31],
  21: [18, 26, 22, 16, 20, 12, 29, 17, 18, 20, 10, 14],
  22: [17, 17, 11, 16, 16, 13, 13, 14],
  23: [31, 22, 26, 6, 30, 13, 25, 22, 21, 34, 16, 6, 22, 32, 9, 14, 14, 7, 25, 6, 17, 25, 18, 23, 12, 21, 13, 29, 24, 33, 9, 20, 24, 17, 10, 22, 38, 22, 8, 31, 29, 25, 28, 28, 25, 13, 15, 22, 26, 11, 23, 15, 12, 17, 13, 12, 21, 14, 21, 22, 11, 12, 19, 12, 25, 24],
  24: [19, 37, 25, 31, 31, 30, 34, 22, 26, 25, 23, 17, 27, 22, 21, 21, 27, 23, 15, 18, 14, 30, 40, 10, 38, 24, 22, 17, 32, 24, 40, 44, 26, 22, 19, 32, 21, 28, 18, 16, 18, 22, 13, 30, 5, 28, 7, 47, 39, 46, 64, 34],
  25: [22, 22, 66, 22, 22],
  26: [28, 10, 27, 17, 17, 14, 27, 18, 11, 22, 25, 28, 23, 23, 8, 63, 24, 32, 14, 49, 32, 31, 49, 27, 17, 21, 36, 26, 21, 26, 18, 32, 33, 31, 15, 38, 28, 23, 29, 49, 26, 20, 27, 31, 25, 24, 23, 35],
  27: [21, 49, 30, 37, 31, 28, 28, 27, 27, 21, 45, 13],
  28: [11, 23, 5, 19, 15, 11, 16, 14, 17, 15, 12, 14, 16, 9],
  29: [20, 32, 21],
  30: [15, 16, 15, 13, 27, 14, 17, 14, 15],
  31: [21],
  32: [17, 10, 10, 11],
  33: [16, 13, 12, 13, 15, 16, 20],
  34: [15, 13, 19],
  35: [17, 20, 19],
  36: [18, 15, 20],
  37: [15, 23],
  38: [21, 13, 10, 14, 11, 15, 14, 23, 17, 12, 17, 14, 9, 21],
  39: [14, 17, 18, 6],
  40: [25, 23, 17, 25, 48, 34, 29, 34, 38, 42, 30, 50, 58, 36, 39, 28, 27, 35, 30, 34, 46, 46, 39, 51, 46, 75, 66, 20],
  41: [45, 28, 35, 41, 43, 56, 37, 38, 50, 52, 33, 44, 37, 72, 47, 20],
  42: [80, 52, 38, 44, 39, 49, 50, 56, 62, 42, 54, 59, 35, 35, 32, 31, 37, 43, 48, 47, 38, 71, 56, 53],
  43: [51, 25, 36, 54, 47, 71, 53, 59, 41, 42, 57, 50, 38, 31, 27, 33, 26, 40, 42, 31, 25],
  44: [26, 47, 26, 37, 42, 15, 60, 40, 43, 48, 30, 25, 52, 28, 41, 40, 34, 28, 41, 38, 40, 30, 35, 27, 27, 32, 44, 31],
  45: [32, 29, 31, 25, 21, 23, 25, 39, 33, 21, 36, 21, 14, 23, 33, 27],
  46: [31, 16, 23, 21, 13, 20, 40, 13, 27, 33, 34, 31, 13, 40, 58, 24],
  47: [24, 17, 18, 18, 21, 18, 16, 24, 15, 18, 33, 21, 14],
  48: [24, 21, 29, 31, 26, 18],
  49: [23, 22, 21, 32, 33, 24],
  50: [30, 30, 21, 23],
  51: [29, 23, 25, 18],
  52: [10, 20, 13, 18, 28],
  53: [12, 17, 18],
  54: [20, 15, 16, 16, 25, 21],
  55: [18, 26, 17, 22],
  56: [16, 15, 15],
  57: [25],
  58: [14, 18, 19, 16, 14, 20, 28, 13, 28, 39, 40, 29, 25],
  59: [27, 26, 18, 17, 20],
  60: [25, 25, 22, 19, 14],
  61: [21, 22, 18],
  62: [10, 29, 24, 21, 21],
  63: [13],
  64: [14],
  65: [25],
  66: [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21],
};

export function getCanonicalBooks(lang: BibleLang): readonly string[] {
  return CANONICAL_BOOKS[lang] ?? CANONICAL_BOOKS.pt;
}

export function getBookNumberByName(
  bookName: string | null | undefined,
  lang: BibleLang = 'pt',
): number | null {
  if (!bookName) return null;
  const trimmed = bookName.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const ascii = stripDiacritics(trimmed);
  const order: BibleLang[] = [lang, 'pt', 'en', 'es'];
  for (const l of order) {
    const map = BOOK_LOOKUP[l];
    const hit = map.get(lower) ?? map.get(ascii);
    if (hit !== undefined) return hit;
  }
  return null;
}

export function getBookNameByNumber(
  bookNr: number,
  lang: BibleLang = 'pt',
): string | null {
  const books = getCanonicalBooks(lang);
  if (bookNr >= 1 && bookNr <= books.length) {
    return books[bookNr - 1];
  }
  return null;
}

export function getChapterCountForBook(
  bookName: string,
  lang: BibleLang = 'pt',
): number {
  const bookNr = getBookNumberByName(bookName, lang);
  if (!bookNr) return 150;
  return BOOK_CHAPTER_VERSE_COUNTS[bookNr]?.length ?? 50;
}

export function getVerseCountForChapter(
  bookName: string,
  chapter: number,
  lang: BibleLang = 'pt',
): number {
  const bookNr = getBookNumberByName(bookName, lang);
  const chapters = bookNr ? BOOK_CHAPTER_VERSE_COUNTS[bookNr] : undefined;
  if (!chapters || chapters.length === 0) return 176;
  const idx = Math.max(0, Math.min(chapter - 1, chapters.length - 1));
  return chapters[idx];
}
