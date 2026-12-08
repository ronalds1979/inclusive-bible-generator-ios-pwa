import type { BibleLang } from '../types/verse';

const ROBOTIC_VOICE_BLOCKLIST = [
  'eddy',
  'flo',
  'grandma',
  'grandpa',
  'reed',
  'rocko',
  'sandy',
  'shelley',
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'fred',
  'good news',
  'hysterical',
  'jester',
  'junior',
  'kathy',
  'organ',
  'pipe organ',
  'princess',
  'ralph',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
];

const FEMALE_TOKENS = new Set([
  'female',
  'woman',
  'mulher',
  'feminina',
  'femenina',
  'luciana',
  'fernanda',
  'joana',
  'catarina',
  'vitoria',
  'vitória',
  'maria',
  'zoe',
  'ava',
  'allison',
  'stephanie',
  'serena',
  'kate',
  'samantha',
  'susan',
  'nicky',
  'karen',
  'moira',
  'tessa',
  'monica',
  'mónica',
  'marisol',
  'paulina',
  'jimena',
  'soledad',
  'isabela',
  'francisca',
  'angelica',
  'angélica',
  'jenny',
  'aria',
  'libby',
  'sonia',
  'natasha',
  'clara',
  'elsie',
  'emma',
  'helena',
  'laura',
  'sofia',
]);

const MALE_TOKENS = new Set([
  'male',
  'man',
  'homem',
  'masculino',
  'masculina',
  'felipe',
  'joaquim',
  'cristiano',
  'henrique',
  'thiago',
  'tiago',
  'lucas',
  'evan',
  'nathan',
  'tom',
  'jamie',
  'oliver',
  'daniel',
  'arthur',
  'aaron',
  'lee',
  'gordon',
  'rishi',
  'alex',
  'guy',
  'christopher',
  'eric',
  'ryan',
  'steffan',
  'davis',
  'tony',
  'jorge',
  'juan',
  'carlos',
  'diego',
  'pablo',
  'antonio',
  'enrique',
  'ricardo',
  'mateo',
  'martin',
  'alvaro',
  'álvaro',
  'gonzalo',
  'rafael',
  'gabriel',
  'bruno',
  'rodrigo',
  'paulo',
  'pedro',
  'marcos',
  'davi',
  'david',
  'miguel',
  'andres',
  'andrés',
  'sergio',
  'fernando',
  'raul',
  'raúl',
  'brian',
  'matthew',
  'andrew',
  'mark',
  'james',
  'william',
  'george',
  'paul',
  'peter',
  'stephen',
  'thomas',
  'michael',
  'richard',
  'robert',
  'john',
  'sean',
  'malcolm',
]);

export type VoiceGenderPref = 'female' | 'male';

export interface VoiceSelectionResult<T extends { name: string; lang: string }> {
  voice: T | null;
  genderMatched: boolean;
  pitch: number;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getLangBcp47(lang: BibleLang | string): string {
  const lower = lang.toLowerCase();
  if (lower.startsWith('pt')) return 'pt-BR';
  if (lower.startsWith('es')) return 'es-ES';
  return 'en-US';
}

function getLangPrefix(lang: BibleLang | string): 'pt' | 'es' | 'en' {
  const lower = lang.toLowerCase();
  if (lower.startsWith('pt')) return 'pt';
  if (lower.startsWith('es')) return 'es';
  return 'en';
}

function tokenizeVoiceName(name: string): string[] {
  return name
    .toLowerCase()
    .split(/[\s\-_().#,:/]+/)
    .filter(Boolean);
}

export function inferVoiceGender(
  voiceName: string,
  voiceURI?: string,
): VoiceGenderPref | 'unknown' {
  const combined = voiceURI ? `${voiceName} ${voiceURI}` : voiceName;
  const tokens = tokenizeVoiceName(combined);
  // Match whole tokens only so "female" never matches "male"
  if (tokens.some((tok) => FEMALE_TOKENS.has(tok))) return 'female';
  if (tokens.some((tok) => MALE_TOKENS.has(tok))) return 'male';
  return 'unknown';
}

function isRoboticVoice(voiceName: string): boolean {
  const lower = voiceName.toLowerCase();
  return ROBOTIC_VOICE_BLOCKLIST.some((bad) => lower.includes(bad));
}

export function filterNaturalVoicesForLang<T extends { name: string; lang: string }>(
  voices: T[],
  lang: BibleLang | string,
): T[] {
  const targetPrefix = getLangPrefix(lang);
  const matchingLang = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(targetPrefix),
  );
  const pool = matchingLang.length > 0 ? matchingLang : voices;
  const nonRobotic = pool.filter((v) => !isRoboticVoice(v.name));
  return nonRobotic.length > 0 ? nonRobotic : pool;
}

export function selectBestVoice<
  T extends { name: string; lang: string; voiceURI?: string; localService?: boolean },
>(
  voices: T[],
  lang: BibleLang | string,
  gender: VoiceGenderPref,
  preferredVoiceURI?: string,
): VoiceSelectionResult<T> {
  if (!voices.length) {
    return {
      voice: null,
      genderMatched: false,
      pitch: 1.0,
    };
  }

  if (preferredVoiceURI) {
    const manual = voices.find(
      (v) =>
        ('voiceURI' in v ? v.voiceURI : v.name) === preferredVoiceURI ||
        v.name === preferredVoiceURI,
    );
    if (manual) {
      const detected = inferVoiceGender(manual.name, manual.voiceURI);
      const matched = detected === 'unknown' || detected === gender;
      return {
        voice: manual,
        genderMatched: matched,
        pitch: matched ? 1.0 : gender === 'male' ? 0.78 : 1.12,
      };
    }
  }

  const targetPrefix = getLangPrefix(lang);
  const candidates = filterNaturalVoicesForLang(voices, lang);

  const scoreVoice = (v: T): number => {
    const n = v.name.toLowerCase();
    const detected = inferVoiceGender(v.name, v.voiceURI);
    let score = 0;

    // 1. Gender match strictly dominates quality tiers so an Enhanced female voice
    //    never overrides an installed male voice when Male is chosen.
    if (detected === gender) score += 250;
    else if (detected !== 'unknown') score -= 250;

    // 2. Quality & locale alignment
    if (n.includes('premium')) score += 60;
    if (n.includes('enhanced') || n.includes('natural')) score += 45;
    if (n.includes('neural') || n.includes('google') || n.includes('siri')) {
      score += 30;
    }
    if (v.localService) score += 10;
    if (targetPrefix === 'pt' && v.lang.toLowerCase() === 'pt-br') score += 25;
    if (targetPrefix === 'en' && v.lang.toLowerCase() === 'en-us') score += 15;
    if (
      targetPrefix === 'es' &&
      (v.lang.toLowerCase() === 'es-es' || v.lang.toLowerCase() === 'es-mx')
    ) {
      score += 15;
    }

    return score;
  };

  const best =
    [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
  if (!best) {
    return { voice: null, genderMatched: false, pitch: 1.0 };
  }

  const bestDetected = inferVoiceGender(best.name, best.voiceURI);
  const genderMatched =
    gender === 'male'
      ? bestDetected === 'male'
      : bestDetected === 'female' || bestDetected === 'unknown';
  return {
    voice: best,
    genderMatched,
    pitch: genderMatched ? 1.0 : gender === 'male' ? 0.78 : 1.12,
  };
}

export function getAvailableVoicesForLang(
  lang: BibleLang | string,
): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  return filterNaturalVoicesForLang(window.speechSynthesis.getVoices(), lang);
}

const SPEECH_REF_WORDS: Record<
  'en' | 'pt' | 'es',
  { chapter: string; verse: string; verses: string; to: string }
> = {
  en: { chapter: 'chapter', verse: 'verse', verses: 'verses', to: 'to' },
  pt: {
    chapter: 'capítulo',
    verse: 'versículo',
    verses: 'versículos',
    to: 'a',
  },
  es: {
    chapter: 'capítulo',
    verse: 'versículo',
    verses: 'versículos',
    to: 'a',
  },
};

/**
 * Expands scripture references such as "Proverbs 3:5-6" or "John 3:16" into
 * natural spoken chapter/verse phrasing in English, Portuguese, and Spanish.
 */
export function formatBibleReferencesForSpeech(
  text: string,
  lang: BibleLang | string,
): string {
  if (!text) return text;
  const words = SPEECH_REF_WORDS[getLangPrefix(lang)];
  return text.replace(
    /([\p{L}]\.?)\s+(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?(?=$|[^\d:])/gu,
    (
      _match,
      prefix: string,
      chapter: string,
      startVerse: string,
      endVerse?: string,
    ) => {
      if (endVerse && endVerse !== startVerse) {
        return `${prefix} ${words.chapter} ${chapter} ${words.verses} ${startVerse} ${words.to} ${endVerse}`;
      }
      return `${prefix} ${words.chapter} ${chapter} ${words.verse} ${startVerse}`;
    },
  );
}

export function buildSpokenNarrationText(
  reference: string,
  verseText: string,
  lang: BibleLang | string,
): string {
  const ref = reference.trim();
  const verse = verseText.trim();
  const spokenRef = ref ? formatBibleReferencesForSpeech(ref, lang) : '';
  if (spokenRef && verse) return `${spokenRef}. ${verse}`;
  return spokenRef || verse;
}

const SACRED_PROPER_UPPER = new Set([
  'SENHOR',
  'DEUS',
  'LORD',
  'GOD',
  'SEÑOR',
  'DIOS',
  'JEHOVÁ',
  'JEHOVA',
  'JESUS',
  'JESÚS',
  'CRISTO',
  'CHRIST',
  'ESPÍRITO',
  'ESPIRITO',
  'ESPÍRITU',
  'SANTO',
  'YAHWEH',
  'ADONAI',
  'DAVI',
  'DAVID',
  'ISRAEL',
]);

/**
 * Normalizes ALL-CAPS words (2+ uppercase Unicode letters) to natural Title Case
 * or lowercase before passing to Web Speech API so synthesizers speak words instead
 * of spelling letters one by one, preserving exact 1:1 length for live highlights.
 */
export function normalizeTextForSpeech(text: string): string {
  if (!text) return text;
  const toTitle = (word: string) =>
    word.charAt(0) + word.slice(1).toLowerCase();

  const upperLetters = (text.match(/\p{Lu}/gu) ?? []).length;
  const lowerLetters = (text.match(/\p{Ll}/gu) ?? []).length;
  const isAllCapsPassage = upperLetters > 4 && upperLetters > lowerLetters * 2;

  return text.replace(/\p{Lu}+/gu, (word, offset: number) => {
    if (word.length === 1 && !isAllCapsPassage) {
      return word;
    }
    const upper = word.toUpperCase();
    const before = text.slice(0, offset);
    const isSentenceStart =
      offset === 0 || /(?:^|[.!?…]\s+|[\r\n]+\s*)$/.test(before);
    if (word.length === 1 && upper === 'I' && !isSentenceStart) {
      // Lowercase 'I' inside non-English passages if all-caps, or keep only if surrounded by spaces/English? Keeping lowercase won't hurt or keep Title for 2+
      return isAllCapsPassage ? word : word.toLowerCase();
    }
    if (isSentenceStart || SACRED_PROPER_UPPER.has(upper)) {
      return toTitle(word);
    }
    return word.toLowerCase();
  });
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakNarration(params: {
  text: string;
  lang: BibleLang | string;
  rate: number;
  gender: VoiceGenderPref;
  preferredVoiceURI?: string;
  onWordRange?: (range: [number, number] | null) => void;
  onEnd?: () => void;
}): VoiceSelectionResult<SpeechSynthesisVoice> | null {
  if (!isSpeechSupported() || !params.text.trim()) return null;
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
    window.speechSynthesis.cancel();
  }

  const spokenText = normalizeTextForSpeech(
    formatBibleReferencesForSpeech(params.text, params.lang),
  );
  const utterance = new SpeechSynthesisUtterance(spokenText);
  utterance.rate = Math.max(0.6, Math.min(1.6, params.rate));

  const voices = window.speechSynthesis.getVoices();
  const selection = selectBestVoice(
    voices,
    params.lang,
    params.gender,
    params.preferredVoiceURI,
  );
  const fallbackLang = getLangBcp47(params.lang);
  if (selection.voice) {
    // Assign lang BEFORE voice so iOS Safari does not reset voice back to default locale
    utterance.lang = selection.voice.lang || fallbackLang;
    utterance.voice = selection.voice;
  } else {
    utterance.lang = fallbackLang;
  }
  utterance.pitch = selection.pitch;

  utterance.onboundary = (event) => {
    if (event.name === 'word' && typeof event.charIndex === 'number') {
      const start = event.charIndex;
      const tail = spokenText.slice(start);
      const lenMatch = /^[^\s]+/.exec(tail);
      const len =
        event.charLength && event.charLength > 0
          ? event.charLength
          : (lenMatch?.[0].length ?? 1);
      params.onWordRange?.([start, start + len]);
    }
  };

  utterance.onend = () => {
    params.onWordRange?.(null);
    params.onEnd?.();
  };
  utterance.onerror = () => {
    params.onWordRange?.(null);
    params.onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
  return selection;
}
