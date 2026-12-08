import {
  BOOK_CHAPTER_VERSE_COUNTS,
  USFM_TO_BOOK_NR,
  getBookNameByNumber,
  getBookNumberByName,
  getCanonicalBooks,
} from '../data/books';
import { RVR1960_PSALM_SUPERSCRIPTIONS } from '../data/rvr1960Superscriptions';
import type { BibleLang, BibleSearchResult, BibleVersion } from '../types/verse';
import {
  getAllCachedChapters,
  getAnyBundledChapterForLanguage,
  getBundledChapter,
  getCachedChapter,
  putCachedChapter,
} from './offlineCache';

export const MAX_PASSAGE_CHARS = 5000;

const BOLLS_VERSION_MAP: Record<string, string> = {
  // Portuguese
  naa: 'NAA',
  ara: 'ARA',
  nvt: 'NVT',
  ntlh: 'NTLH',
  acf: 'ACF11',
  arc: 'ARC09',
  kja: 'KJA',
  vfl: 'VFL',
  cnbb: 'CNBB',
  alm21: 'ALM21',
  // English
  web: 'WEB',
  bsb: 'BSB',
  esv: 'ESV',
  nlt: 'NLT',
  nkjv: 'NKJV',
  csb: 'CSB17',
  nasb: 'NASB',
  // Spanish
  rv1960: 'RV1960',
  ntv: 'NTV',
  lbla: 'LBLA',
  pdt: 'PDT',
  btx3: 'BTX3',
  rv2004: 'RV2004',
};

export const BUILTIN_VERSIONS: Record<BibleLang, readonly BibleVersion[]> = {
  pt: [
    { id: 'naa', name: 'Nova Almeida Atualizada (NAA)', bollsCode: 'NAA' },
    { id: 'ara', name: 'Almeida Revista e Atualizada (ARA)', bollsCode: 'ARA' },
    { id: 'nvt', name: 'Nova Versão Transformadora (NVT)', bollsCode: 'NVT' },
    { id: 'ntlh', name: 'Nova Tradução na Linguagem de Hoje (NTLH)', bollsCode: 'NTLH' },
    { id: 'acf', name: 'Almeida Corrigida Fiel (ACF)', bollsCode: 'ACF11' },
    { id: 'arc', name: 'Almeida Revista e Corrigida (ARC)', bollsCode: 'ARC09' },
    { id: 'kja', name: 'Bíblia King James Atualizada (KJA)', bollsCode: 'KJA' },
    { id: 'vfl', name: 'Versão Fácil de Ler (VFL)', bollsCode: 'VFL' },
    { id: 'cnbb', name: 'Bíblia CNBB', bollsCode: 'CNBB' },
    { id: 'alm21', name: 'Almeida Século 21 (A21)', bollsCode: 'ALM21' },
    { id: 'almeida', name: 'Almeida Atualizada (Clássica)' },
    { id: 'livre', name: 'Bíblia Livre' },
  ],
  en: [
    { id: 'web', name: 'World English Bible (WEB)', bollsCode: 'WEB' },
    { id: 'bsb', name: 'Berean Standard Bible (BSB)', bollsCode: 'BSB' },
    { id: 'esv', name: 'English Standard Version (ESV)', bollsCode: 'ESV' },
    { id: 'nlt', name: 'New Living Translation (NLT)', bollsCode: 'NLT' },
    { id: 'nkjv', name: 'New King James Version (NKJV)', bollsCode: 'NKJV' },
    { id: 'csb', name: 'Christian Standard Bible (CSB)', bollsCode: 'CSB17' },
    { id: 'nasb', name: 'New American Standard Bible (NASB)', bollsCode: 'NASB' },
    { id: 'kjv', name: 'King James Version (KJV)' },
    { id: 'asv', name: 'American Standard Version (ASV)' },
    { id: 'bbe', name: 'Bible in Basic English (BBE)' },
  ],
  es: [
    { id: 'rv1960', name: 'Reina-Valera 1960 (RVR1960)', bollsCode: 'RV1960' },
    { id: 'ntv', name: 'Nueva Traducción Viviente (NTV)', bollsCode: 'NTV' },
    { id: 'lbla', name: 'La Biblia de las Américas (LBLA)', bollsCode: 'LBLA' },
    { id: 'pdt', name: 'Palabra de Dios para Todos (PDT)', bollsCode: 'PDT' },
    { id: 'btx3', name: 'La Biblia Textual (BTX3)', bollsCode: 'BTX3' },
    { id: 'rv2004', name: 'Reina Valera Gómez (RV2004)', bollsCode: 'RV2004' },
    { id: 'valera', name: 'Reina Valera (1909)' },
    { id: 'sse', name: 'Sagradas Escrituras (1569)' },
  ],
};

export const CURATED_VOTD_USFMS: readonly string[] = [
  'JHN.3.16',
  'PSA.23.1-4',
  'PHP.4.13',
  'JER.29.11',
  'ROM.8.28',
  'ISA.41.10',
  'MAT.11.28-30',
  'PRO.3.5-6',
  'JOS.1.9',
  'PSA.119.105',
  '1CO.13.4-7',
  'GAL.5.22-23',
  'PSA.46.1',
  'ISA.40.31',
  'ROM.12.2',
  'PSA.27.1',
  'JHN.14.27',
  'HEB.11.1',
  'MAT.5.14-16',
  'PSA.91.1-2',
  '2TI.1.7',
  '1PE.5.7',
  'PSA.34.8',
  'LAM.3.22-23',
  'EPH.2.8-9',
  'PSA.121.1-2',
  'ROM.15.13',
  'MIC.6.8',
  'JHN.8.12',
  'PSA.37.4-5',
  'COL.3.14',
];

const FOOTNOTE_TAG_RE = /<(sup|S)\b[^<>]*>[^<]*<\/\1>/gi;
const HTML_TAG_RE = /<[^<>]+>/g;
const CIRCLED_MARKER_RE = /[\u24B6-\u24E9\u2460-\u2473]/g;
const BRACKET_NUM_RE = /\[\d+\]/g;
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
const WS_RE = /\s+/g;

export function cleanVerseText(raw: string): string {
  if (!raw) return raw;
  let text = raw;
  if (text.includes('<')) {
    text = text.replace(FOOTNOTE_TAG_RE, '').replace(HTML_TAG_RE, ' ');
  }
  text = text.replace(CIRCLED_MARKER_RE, '');
  if (text.includes('[')) {
    text = text.replace(BRACKET_NUM_RE, '');
  }
  text = text.replace(UNSAFE_CHARS_RE, '');
  return text.replace(WS_RE, ' ').trim();
}

export interface ParsedReference {
  bookName: string;
  bookNr: number;
  chapter: number;
  startVerse?: number;
  endVerse?: number;
}

const REFERENCE_RE =
  /^((?:\d\s+)?[A-Za-zÀ-ÖØ-öø-ÿ]+(?:\s+[A-Za-zÀ-ÖØ-öø-ÿ]+)*)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/;

export function parseReference(
  reference: string,
  lang: BibleLang = 'pt',
): ParsedReference | null {
  const trimmed = reference.trim();
  const match = REFERENCE_RE.exec(trimmed);
  if (!match) return null;
  const bookName = match[1].trim();
  const bookNr = getBookNumberByName(bookName, lang);
  if (!bookNr) return null;
  const chapter = Number(match[2]);
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  const startVerse = match[3] ? Number(match[3]) : undefined;
  const endVerse = match[4] ? Number(match[4]) : startVerse;
  if (startVerse !== undefined && endVerse !== undefined && endVerse < startVerse) {
    return null;
  }
  return { bookName, bookNr, chapter, startVerse, endVerse };
}

function applyRvr1960Superscription(
  translationCode: string,
  bookNr: number,
  chapter: number,
  verses: Record<number, string>,
): Record<number, string> {
  if (translationCode.toUpperCase() !== 'RV1960' || bookNr !== 19) {
    return verses;
  }
  const sup = RVR1960_PSALM_SUPERSCRIPTIONS[chapter];
  const v1 = verses[1];
  if (!sup || !v1) return verses;
  if (v1.toLowerCase().includes(sup.toLowerCase().slice(0, 14))) {
    return verses;
  }
  return {
    ...verses,
    1: `${sup} ${v1}`,
  };
}

export async function fetchChapter(
  versionId: string,
  bookNr: number,
  chapter: number,
  langHint: BibleLang = 'pt',
): Promise<{ verses: Record<number, string>; source: 'cache' | 'bundled' | 'network' } | null> {
  const normVersion = versionId.trim().toLowerCase();

  // 1. Persistent IndexedDB cache
  const cached = await getCachedChapter(normVersion, bookNr, chapter);
  if (cached && Object.keys(cached).length > 0) {
    return { verses: cached, source: 'cache' };
  }

  // 2. Bundled offline starter dataset (matching exact version first)
  const bundled = await getBundledChapter(normVersion, bookNr, chapter);
  if (bundled) {
    const bollsCode = BOLLS_VERSION_MAP[normVersion] ?? '';
    const enriched = applyRvr1960Superscription(bollsCode, bookNr, chapter, bundled);
    await putCachedChapter(normVersion, bookNr, chapter, enriched);
    return { verses: enriched, source: 'bundled' };
  }

  // 3. Try Bolls.life over HTTPS when online
  const bollsCode = BOLLS_VERSION_MAP[normVersion];
  if (bollsCode) {
    try {
      const url = `https://bolls.life/get-text/${encodeURIComponent(bollsCode)}/${bookNr}/${chapter}/`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const items = (await res.json()) as Array<{ verse?: number | string; text?: string }>;
        if (Array.isArray(items) && items.length > 0) {
          let verses: Record<number, string> = {};
          for (const item of items) {
            const vNum = Number(item.verse);
            const txt = cleanVerseText(String(item.text ?? ''));
            if (Number.isInteger(vNum) && vNum > 0 && txt) {
              verses[vNum] = txt;
            }
          }
          verses = applyRvr1960Superscription(bollsCode, bookNr, chapter, verses);
          if (Object.keys(verses).length > 0) {
            await putCachedChapter(normVersion, bookNr, chapter, verses);
            return { verses, source: 'network' };
          }
        }
      }
    } catch {
      // fall through to GetBible fallback or offline bundled fallback
    }
  }

  // 4. Fallback to GetBible v2
  try {
    const url = `https://api.getbible.net/v2/${encodeURIComponent(normVersion)}/${bookNr}/${chapter}.json`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const payload = (await res.json()) as {
        verses?: Array<{ verse?: number | string; text?: string }>;
      };
      if (Array.isArray(payload?.verses) && payload.verses.length > 0) {
        const verses: Record<number, string> = {};
        for (const item of payload.verses) {
          const vNum = Number(item.verse);
          const txt = cleanVerseText(String(item.text ?? ''));
          if (Number.isInteger(vNum) && vNum > 0 && txt) {
            verses[vNum] = txt;
          }
        }
        if (Object.keys(verses).length > 0) {
          await putCachedChapter(normVersion, bookNr, chapter, verses);
          return { verses, source: 'network' };
        }
      }
    }
  } catch {
    // ignore network errors when offline
  }

  // 5. Last resort offline fallback: default bundled translation for the selected language
  const langBundled = await getAnyBundledChapterForLanguage(
    langHint,
    bookNr,
    chapter,
  );
  if (langBundled) {
    return { verses: langBundled, source: 'bundled' };
  }

  return null;
}

export function extractVerseRangeText(
  verses: Record<number, string>,
  startVerse?: number,
  endVerse?: number,
): string | null {
  const keys = Object.keys(verses)
    .map(Number)
    .filter((n) => Number.isInteger(n))
    .sort((a, b) => a - b);
  if (keys.length === 0) return null;

  if (startVerse === undefined) {
    const joined = keys.map((k) => `${k}. ${verses[k]}`).join(' ');
    return joined.slice(0, MAX_PASSAGE_CHARS);
  }

  const end = endVerse ?? startVerse;
  if (end < startVerse) return null;

  if (startVerse === end) {
    const single = verses[startVerse];
    return single ? single.slice(0, MAX_PASSAGE_CHARS) : null;
  }

  const parts: string[] = [];
  for (let v = startVerse; v <= end; v++) {
    if (verses[v]) parts.push(verses[v]);
  }
  const combined = parts.join(' ').trim();
  return combined ? combined.slice(0, MAX_PASSAGE_CHARS) : null;
}

export async function getPassage(
  versionId: string,
  reference: string,
  lang: BibleLang = 'pt',
): Promise<string | null> {
  const parsed = parseReference(reference, lang);
  if (!parsed) return null;
  const chapterData = await fetchChapter(
    versionId,
    parsed.bookNr,
    parsed.chapter,
    lang,
  );
  if (!chapterData) return null;
  return extractVerseRangeText(
    chapterData.verses,
    parsed.startVerse,
    parsed.endVerse,
  );
}

export function resolveUsfmToLocalizedReference(
  usfmPassage: string,
  lang: BibleLang = 'pt',
): { book: string; bookNr: number; chapter: number; verse: string; reference: string } | null {
  const cleaned = usfmPassage.trim().toUpperCase();
  const rangeParts = cleaned.split('-');
  const startTokens = rangeParts[0].split('.');
  if (startTokens.length < 2) return null;

  const bookNr = USFM_TO_BOOK_NR[startTokens[0]];
  if (!bookNr) return null;
  const bookName = getBookNameByNumber(bookNr, lang);
  if (!bookName) return null;

  const chapter = Number(startTokens[1]);
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  const startVerse = startTokens[2] ?? '1';
  let versePart = startVerse;

  if (rangeParts.length > 1) {
    const endTokens = rangeParts[rangeParts.length - 1].split('.');
    const endVerse = endTokens[endTokens.length - 1];
    if (endVerse && endVerse !== startVerse) {
      versePart = `${startVerse}-${endVerse}`;
    }
  }

  return {
    book: bookName,
    bookNr,
    chapter,
    verse: versePart,
    reference: `${bookName} ${chapter}:${versePart}`,
  };
}

export async function getVerseOfTheDay(
  versionId: string,
  lang: BibleLang = 'pt',
  dayOverride?: number,
): Promise<{
  book: string;
  bookNr: number;
  chapter: number;
  verse: string;
  reference: string;
  text: string;
} | null> {
  const dayOfYear = dayOverride ?? new Date().getDate();
  const usfm =
    CURATED_VOTD_USFMS[(dayOfYear - 1 + CURATED_VOTD_USFMS.length) % CURATED_VOTD_USFMS.length];
  const resolved = resolveUsfmToLocalizedReference(usfm, lang);
  if (!resolved) return null;

  const text = await getPassage(versionId, resolved.reference, lang);
  if (!text) return null;
  return { ...resolved, text };
}

export async function downloadBookOffline(
  versionId: string,
  bookNr: number,
  langHint: BibleLang,
  onProgress?: (done: number, total: number) => void,
): Promise<{ saved: number; total: number }> {
  const total = BOOK_CHAPTER_VERSE_COUNTS[bookNr]?.length ?? 1;
  let saved = 0;
  for (let ch = 1; ch <= total; ch++) {
    const result = await fetchChapter(versionId, bookNr, ch, langHint);
    if (result) saved++;
    onProgress?.(ch, total);
    if (result?.source === 'network' && ch < total) {
      await new Promise((r) => setTimeout(r, 120));
    }
  }
  return { saved, total };
}

export async function searchVerses(params: {
  query: string;
  versionId: string;
  lang: BibleLang;
  limit?: number;
}): Promise<{ results: BibleSearchResult[]; fromOfflineCache: boolean }> {
  const trimmed = params.query.trim();
  if (trimmed.length < 2 || trimmed.length > 160) {
    return { results: [], fromOfflineCache: false };
  }

  const normVersion = params.versionId.trim().toLowerCase();
  const limit = Math.max(1, Math.min(25, params.limit ?? 12));
  const bollsCode =
    BOLLS_VERSION_MAP[normVersion] ??
    (params.lang === 'pt' ? 'NAA' : params.lang === 'es' ? 'RV1960' : 'WEB');
  const books = getCanonicalBooks(params.lang);

  // Try online Bolls.life search first
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    try {
      const url = `https://bolls.life/v2/find/${encodeURIComponent(
        bollsCode,
      )}?search=${encodeURIComponent(trimmed)}&limit=${limit}&page=1`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const decoded = (await res.json()) as
          | { results?: Array<Record<string, unknown>> }
          | Array<Record<string, unknown>>;
        const raw = Array.isArray(decoded) ? decoded : decoded.results ?? [];
        const matches: BibleSearchResult[] = [];
        for (const item of raw) {
          if (matches.length >= limit) break;
          const bookNr = Number(item.book);
          const chapter = Number(item.chapter);
          const verse = Number(item.verse);
          const text = cleanVerseText(String(item.text ?? ''));
          if (
            bookNr >= 1 &&
            bookNr <= books.length &&
            chapter >= 1 &&
            chapter <= 150 &&
            verse >= 1 &&
            verse <= 200 &&
            text
          ) {
            const bookName = books[bookNr - 1];
            matches.push({
              bookName,
              bookNumber: bookNr,
              chapter,
              verse,
              reference: `${bookName} ${chapter}:${verse}`,
              text,
            });
          }
        }
        return { results: matches, fromOfflineCache: false };
      }
    } catch {
      // fall back to local offline search below
    }
  }

  // Offline local search over IndexedDB cached chapters
  const qLower = trimmed.toLowerCase();
  const cachedChapters = await getAllCachedChapters();
  const offlineMatches: BibleSearchResult[] = [];
  for (const ch of cachedChapters) {
    if (ch.versionId !== normVersion) continue;
    const bookName = books[ch.bookNr - 1];
    if (!bookName) continue;
    for (const [vStr, txt] of Object.entries(ch.verses)) {
      if (txt.toLowerCase().includes(qLower)) {
        const vNum = Number(vStr);
        offlineMatches.push({
          bookName,
          bookNumber: ch.bookNr,
          chapter: ch.chapter,
          verse: vNum,
          reference: `${bookName} ${ch.chapter}:${vNum}`,
          text: txt,
        });
        if (offlineMatches.length >= limit) {
          return { results: offlineMatches, fromOfflineCache: true };
        }
      }
    }
  }
  return { results: offlineMatches, fromOfflineCache: true };
}
