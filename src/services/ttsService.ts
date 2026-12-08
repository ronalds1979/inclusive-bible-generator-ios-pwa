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
  'good news',
  'jester',
  'organ',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
];

const FEMALE_NAME_HINTS = [
  'luciana',
  'fernanda',
  'vitoria',
  'vitória',
  'maria',
  'samantha',
  'ava',
  'allison',
  'zoe',
  'victoria',
  'karen',
  'kate',
  'serena',
  'monica',
  'mónica',
  'paulina',
  'marisol',
  'jimena',
  'soledad',
  'female',
  'woman',
  'mulher',
  'feminina',
];

const MALE_NAME_HINTS = [
  'felipe',
  'daniel',
  'alex',
  'aaron',
  'arthur',
  'oliver',
  'jorge',
  'diego',
  'juan',
  'carlos',
  'enrique',
  'male',
  'man',
  'homem',
  'masculina',
];

export type VoiceGenderPref = 'female' | 'male';

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function getLangBcp47(lang: BibleLang | string): string {
  const lower = lang.toLowerCase();
  if (lower.startsWith('pt')) return 'pt-BR';
  if (lower.startsWith('es')) return 'es-ES';
  return 'en-US';
}

export function pickBestNaturalVoice(
  voices: SpeechSynthesisVoice[],
  lang: BibleLang | string,
  gender: VoiceGenderPref,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const targetPrefix = lang.toLowerCase().startsWith('pt')
    ? 'pt'
    : lang.toLowerCase().startsWith('es')
      ? 'es'
      : 'en';

  const matchingLang = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(targetPrefix),
  );
  const pool = matchingLang.length > 0 ? matchingLang : voices;

  const nonRobotic = pool.filter((v) => {
    const n = v.name.toLowerCase();
    return !ROBOTIC_VOICE_BLOCKLIST.some((bad) => n.includes(bad));
  });
  const candidates = nonRobotic.length > 0 ? nonRobotic : pool;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const n = v.name.toLowerCase();
    let score = 0;
    if (n.includes('premium')) score += 60;
    if (n.includes('enhanced') || n.includes('natural')) score += 45;
    if (n.includes('neural') || n.includes('google') || n.includes('siri')) {
      score += 30;
    }
    if (v.localService) score += 10;
    if (lang.startsWith('pt') && v.lang.toLowerCase() === 'pt-br') score += 25;

    const hints = gender === 'female' ? FEMALE_NAME_HINTS : MALE_NAME_HINTS;
    const otherHints = gender === 'female' ? MALE_NAME_HINTS : FEMALE_NAME_HINTS;
    if (hints.some((h) => n.includes(h))) score += 40;
    if (otherHints.some((h) => n.includes(h))) score -= 25;
    return score;
  };

  return [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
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
  onWordRange?: (range: [number, number] | null) => void;
  onEnd?: () => void;
}): boolean {
  if (!isSpeechSupported() || !params.text.trim()) return false;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(params.text);
  utterance.lang = getLangBcp47(params.lang);
  utterance.rate = Math.max(0.6, Math.min(1.6, params.rate));
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  const chosen = pickBestNaturalVoice(voices, params.lang, params.gender);
  if (chosen) utterance.voice = chosen;

  utterance.onboundary = (event) => {
    if (event.name === 'word' && typeof event.charIndex === 'number') {
      const start = event.charIndex;
      const tail = params.text.slice(start);
      const lenMatch = /^[^\s]+/.exec(tail);
      const len = event.charLength && event.charLength > 0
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
  return true;
}
