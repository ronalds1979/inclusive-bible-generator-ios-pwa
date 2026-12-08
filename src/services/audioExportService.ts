import type { VoiceId } from '@diffusionstudio/vits-web';
import type { BibleLang } from '../types/verse';
import {
  formatBibleReferencesForSpeech,
  normalizeTextForSpeech,
  type VoiceGenderPref,
} from './ttsService';

export function getNeuralVoiceId(
  lang: BibleLang,
  gender: VoiceGenderPref,
): VoiceId {
  if (lang === 'en') {
    return gender === 'male' ? 'en_US-hfc_male-medium' : 'en_US-hfc_female-medium';
  }
  if (lang === 'es') {
    return gender === 'male' ? 'es_ES-davefx-medium' : 'es_ES-mls_9972-low';
  }
  // Portuguese (pt-BR)
  return gender === 'male' ? 'pt_BR-faber-medium' : 'pt_BR-edresson-low';
}

export function getNeuralVoiceDisplayName(
  lang: BibleLang,
  gender: VoiceGenderPref,
): string {
  if (lang === 'en') {
    return gender === 'male' ? 'Neural Male (HFC)' : 'Neural Female (HFC)';
  }
  if (lang === 'es') {
    return gender === 'male' ? 'Neural Male (DaveFX)' : 'Neural Female (MLS)';
  }
  return gender === 'male' ? 'Neural Male (Faber)' : 'Neural (Edresson)';
}

export interface SynthesizedAudioResult {
  blob: Blob;
  voiceId: VoiceId;
  filename: string;
}

export async function synthesizeShareableAudio(params: {
  text: string;
  lang: BibleLang;
  gender: VoiceGenderPref;
  filenameBase: string;
  onDownloadProgress?: (pct: number) => void;
}): Promise<SynthesizedAudioResult> {
  const tts = await import('@diffusionstudio/vits-web');
  const voiceId = getNeuralVoiceId(params.lang, params.gender);
  const spokenText = normalizeTextForSpeech(
    formatBibleReferencesForSpeech(params.text, params.lang),
  ).trim();

  const stored = await tts.stored();
  if (!stored.includes(voiceId)) {
    await tts.download(voiceId, (progress) => {
      if (progress.total > 0) {
        const pct = Math.max(
          0,
          Math.min(100, Math.round((progress.loaded * 100) / progress.total)),
        );
        params.onDownloadProgress?.(pct);
      }
    });
  }

  const blob = await tts.predict({
    text: spokenText,
    voiceId,
  });

  const safeBase = params.filenameBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/(^-|-$)/g, '');

  return {
    blob,
    voiceId,
    filename: `inclusive-bible-${safeBase || 'verse'}.wav`,
  };
}
