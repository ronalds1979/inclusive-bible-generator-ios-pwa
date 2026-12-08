import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Music,
  Share,
  Square,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getNeuralVoiceDisplayName,
  synthesizeShareableAudio,
} from '../../services/audioExportService';
import { t } from '../../services/i18n';
import {
  buildSpokenNarrationText,
  getAvailableVoicesForLang,
  inferVoiceGender,
  isSpeechSupported,
  selectBestVoice,
  speakNarration,
  stopSpeech,
  type VoiceGenderPref,
} from '../../services/ttsService';
import type {
  BibleLang,
  ContrastReport,
  UiLang,
  VerseTextStyleOptions,
} from '../../types/verse';

export interface GeneratedMediaBundle {
  pngBlob: Blob;
  pngFilename: string;
  audioBlob?: Blob;
  audioFilename?: string;
  audioUrl?: string;
  videoBlob?: Blob;
  videoFilename?: string;
  videoUrl?: string;
}

interface AudioTextTabProps {
  uiLang: UiLang;
  bibleLang: BibleLang;
  verseText: string;
  reference: string;
  customImageDesc: string;
  onChangeCustomImageDesc: (val: string) => void;
  onResetImageDesc: () => void;
  altText: string;
  caption: string;
  contrastReport: ContrastReport;
  style: VerseTextStyleOptions;
  includeAudio: boolean;
  onToggleIncludeAudio: () => void;
  voiceGender: VoiceGenderPref;
  onChangeVoiceGender: (gender: VoiceGenderPref) => void;
  isExporting: boolean;
  isMuxingVideo: boolean;
  audioDownloadPct: number | null;
  generatedMedia: GeneratedMediaBundle | null;
  onGenerateAndShare: () => void;
  onShareReadyBundle: () => void;
  onShareImageOnly: () => void;
  onShareAudioOnly: () => void;
  onDownloadPng: () => void;
  onDownloadAudio: () => void;
  onDownloadVideo: () => void;
  onCopyField: (field: 'altText' | 'caption', value: string) => void;
  copiedField: 'altText' | 'caption' | null;
}

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function AudioTextTab({
  uiLang,
  bibleLang,
  verseText,
  reference,
  customImageDesc,
  onChangeCustomImageDesc,
  onResetImageDesc,
  altText,
  caption,
  contrastReport,
  style,
  includeAudio,
  onToggleIncludeAudio,
  voiceGender,
  onChangeVoiceGender,
  isExporting,
  isMuxingVideo,
  audioDownloadPct,
  generatedMedia,
  onGenerateAndShare,
  onShareReadyBundle,
  onShareImageOnly,
  onShareAudioOnly,
  onDownloadPng,
  onDownloadAudio,
  onDownloadVideo,
  onCopyField,
  copiedField,
}: AudioTextTabProps) {
  const [preferredVoiceURI, setPreferredVoiceURI] = useState<string>('');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>(
    () => getAvailableVoicesForLang(bibleLang),
  );
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenRange, setSpokenRange] = useState<[number, number] | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [isSynthesizingPreview, setIsSynthesizingPreview] = useState(false);
  const [previewDownloadPct, setPreviewDownloadPct] = useState<number | null>(
    null,
  );
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioUrlRef = useRef<string | null>(null);
  const previewCacheKeyRef = useRef<string | null>(null);
  const activeSynthKeyRef = useRef<string | null>(null);
  const previewRequestIdRef = useRef(0);
  const isUnlockingAudioRef = useRef(false);

  const hasVerse = Boolean(verseText.trim() && reference.trim());
  const transcriptText = hasVerse
    ? buildSpokenNarrationText(reference, verseText, bibleLang)
    : '';
  const speechSupported = isSpeechSupported();

  const clearCachedPreviewAudio = () => {
    const audio = previewAudioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (previewAudioUrlRef.current) {
      URL.revokeObjectURL(previewAudioUrlRef.current);
      previewAudioUrlRef.current = null;
    }
    previewCacheKeyRef.current = null;
    setPreviewAudioUrl(null);
  };

  useEffect(() => {
    const syncVoices = () => {
      setAvailableVoices(getAvailableVoicesForLang(bibleLang));
    };
    syncVoices();
    const retryShort = window.setTimeout(syncVoices, 250);
    const retryLong = window.setTimeout(syncVoices, 1000);
    if (speechSupported && 'addEventListener' in window.speechSynthesis) {
      window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
      return () => {
        window.clearTimeout(retryShort);
        window.clearTimeout(retryLong);
        window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
      };
    }
    return () => {
      window.clearTimeout(retryShort);
      window.clearTimeout(retryLong);
    };
  }, [bibleLang, speechSupported]);

  useEffect(() => {
    setPreferredVoiceURI('');
  }, [bibleLang, voiceGender]);

  useEffect(() => {
    const expectedKey =
      voiceGender === 'male' && transcriptText
        ? `${bibleLang}|male|${transcriptText}`
        : null;
    if (
      activeSynthKeyRef.current &&
      activeSynthKeyRef.current !== expectedKey
    ) {
      previewRequestIdRef.current += 1;
      activeSynthKeyRef.current = null;
      setIsSynthesizingPreview(false);
      setPreviewDownloadPct(null);
    }
    if (previewCacheKeyRef.current && previewCacheKeyRef.current !== expectedKey) {
      clearCachedPreviewAudio();
      setIsSpeaking(false);
    }
    setPreviewNotice(null);
  }, [bibleLang, voiceGender, transcriptText]);

  useEffect(() => {
    return () => {
      previewRequestIdRef.current += 1;
      stopSpeech();
      clearCachedPreviewAudio();
    };
  }, []);

  const currentSelection = selectBestVoice(
    availableVoices,
    bibleLang,
    voiceGender,
    preferredVoiceURI || undefined,
  );

  const usesNeuralMaleAuto = voiceGender === 'male' && !preferredVoiceURI;
  const canPreview =
    hasVerse && (usesNeuralMaleAuto || speechSupported);

  const stopAllPreview = () => {
    previewRequestIdRef.current += 1;
    activeSynthKeyRef.current = null;
    stopSpeech();
    const audio = previewAudioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsSpeaking(false);
    setIsSynthesizingPreview(false);
    setPreviewDownloadPct(null);
    setSpokenRange(null);
  };

  const unlockPreviewAudioSync = () => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    isUnlockingAudioRef.current = true;
    try {
      audio.src = SILENT_WAV_DATA_URI;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            audio.pause();
            isUnlockingAudioRef.current = false;
          })
          .catch(() => {
            isUnlockingAudioRef.current = false;
          });
      } else {
        isUnlockingAudioRef.current = false;
      }
    } catch {
      isUnlockingAudioRef.current = false;
    }
  };

  const playNeuralMalePreview = async (rate: number) => {
    if (!transcriptText) return;
    const reqId = ++previewRequestIdRef.current;
    const cacheKey = `${bibleLang}|male|${transcriptText}`;
    activeSynthKeyRef.current = cacheKey;
    setPreviewNotice(null);
    setSpokenRange(null);

    const audio = previewAudioRef.current;

    if (
      previewAudioUrlRef.current &&
      previewCacheKeyRef.current === cacheKey &&
      audio
    ) {
      audio.src = previewAudioUrlRef.current;
      audio.currentTime = 0;
      audio.playbackRate = rate;
      setIsSpeaking(true);
      try {
        await audio.play();
      } catch {
        if (previewRequestIdRef.current === reqId) {
          setIsSpeaking(false);
          setPreviewNotice(t(uiLang, 'preview_tap_to_play_hint'));
        }
      }
      return;
    }

    // Unlock HTML5 audio synchronously inside user gesture for iOS Safari
    unlockPreviewAudioSync();
    setIsSynthesizingPreview(true);
    setPreviewDownloadPct(null);

    try {
      const result = await synthesizeShareableAudio({
        text: transcriptText,
        lang: bibleLang,
        gender: 'male',
        filenameBase: reference || 'preview',
        onDownloadProgress: (pct) => {
          if (previewRequestIdRef.current === reqId) {
            setPreviewDownloadPct(pct);
          }
        },
      });

      if (previewRequestIdRef.current !== reqId) return;

      clearCachedPreviewAudio();
      const url = URL.createObjectURL(result.blob);
      previewAudioUrlRef.current = url;
      previewCacheKeyRef.current = cacheKey;
      setPreviewAudioUrl(url);
      setIsSynthesizingPreview(false);
      setPreviewDownloadPct(null);

      const targetAudio = previewAudioRef.current;
      if (!targetAudio) return;
      targetAudio.src = url;
      targetAudio.currentTime = 0;
      targetAudio.playbackRate = rate;
      setIsSpeaking(true);
      try {
        await targetAudio.play();
      } catch {
        if (previewRequestIdRef.current === reqId) {
          setIsSpeaking(false);
          setPreviewNotice(t(uiLang, 'preview_tap_to_play_hint'));
        }
      }
    } catch {
      if (previewRequestIdRef.current !== reqId) return;
      setIsSynthesizingPreview(false);
      setPreviewDownloadPct(null);
      setPreviewNotice(t(uiLang, 'preview_neural_offline_fallback'));

      if (speechSupported) {
        setIsSpeaking(true);
        const fallbackRes = speakNarration({
          text: transcriptText,
          lang: bibleLang,
          rate,
          gender: 'male',
          onWordRange: setSpokenRange,
          onEnd: () => {
            if (previewRequestIdRef.current === reqId) {
              setIsSpeaking(false);
              setSpokenRange(null);
            }
          },
        });
        if (!fallbackRes) {
          setIsSpeaking(false);
        }
      }
    }
  };

  const startNarration = (
    gender: VoiceGenderPref,
    rate: number,
    voiceURI: string,
  ) => {
    if (!transcriptText) return;
    if (gender === 'male' && !voiceURI) {
      stopSpeech();
      void playNeuralMalePreview(rate);
      return;
    }

    previewRequestIdRef.current += 1;
    activeSynthKeyRef.current = null;
    setIsSynthesizingPreview(false);
    setPreviewDownloadPct(null);
    const audio = previewAudioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
      audio.currentTime = 0;
    }

    setPreviewNotice(null);
    setIsSpeaking(true);
    const result = speakNarration({
      text: transcriptText,
      lang: bibleLang,
      rate,
      gender,
      preferredVoiceURI: voiceURI || undefined,
      onWordRange: setSpokenRange,
      onEnd: () => {
        setIsSpeaking(false);
        setSpokenRange(null);
      },
    });
    if (!result) {
      setIsSpeaking(false);
    }
  };

  const handleToggleSpeech = () => {
    if (isSpeaking || isSynthesizingPreview) {
      stopAllPreview();
      return;
    }
    startNarration(voiceGender, speechRate, preferredVoiceURI);
  };

  const handleSelectGender = (nextGender: VoiceGenderPref) => {
    const wasActive = isSpeaking || isSynthesizingPreview;
    stopAllPreview();
    onChangeVoiceGender(nextGender);
    setPreferredVoiceURI('');
    setPreviewNotice(null);
    if (wasActive) {
      startNarration(nextGender, speechRate, '');
    }
  };

  const handleSelectRate = (nextRate: number) => {
    setSpeechRate(nextRate);
    const audio = previewAudioRef.current;
    if (usesNeuralMaleAuto && audio && !audio.paused) {
      audio.playbackRate = nextRate;
      return;
    }
    if (isSpeaking) {
      startNarration(voiceGender, nextRate, preferredVoiceURI);
    }
  };

  const handleSelectManualVoice = (uri: string) => {
    const wasActive = isSpeaking || isSynthesizingPreview;
    stopAllPreview();
    setPreferredVoiceURI(uri);
    setPreviewNotice(null);
    if (wasActive) {
      startNarration(voiceGender, speechRate, uri);
    }
  };

  const checks = [
    {
      key: 'contrast',
      label: t(uiLang, 'inclusivity_check_contrast'),
      passed: contrastReport.passesAA,
    },
    {
      key: 'altText',
      label: t(uiLang, 'inclusivity_check_alt_text'),
      passed: Boolean(altText.trim() && customImageDesc.trim()),
    },
    {
      key: 'typography',
      label: t(uiLang, 'inclusivity_check_typography'),
      passed: style.fontFamily !== 'cursive',
    },
    {
      key: 'transcript',
      label: t(uiLang, 'inclusivity_check_captions'),
      passed: hasVerse,
    },
  ];
  const score = checks.filter((c) => c.passed).length;

  const renderHighlightedTranscript = () => {
    if (!transcriptText) {
      return (
        <span className="text-[var(--text-secondary)]">
          {t(uiLang, 'text_empty_state')}
        </span>
      );
    }
    if (!spokenRange) return transcriptText;
    const [start, end] = spokenRange;
    const safeStart = Math.max(0, Math.min(start, transcriptText.length));
    const safeEnd = Math.max(safeStart, Math.min(end, transcriptText.length));
    return (
      <>
        {transcriptText.slice(0, safeStart)}
        <mark className="rounded bg-[var(--accent-primary)]/25 px-0.5 text-[var(--text-primary)]">
          {transcriptText.slice(safeStart, safeEnd)}
        </mark>
        {transcriptText.slice(safeEnd)}
      </>
    );
  };

  return (
    <div className="space-y-4">
      {/* Inclusivity Readiness Scorecard */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {t(uiLang, 'inclusivity_score_title', { score, total: 4 })}
          </h3>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
              score === 4
                ? 'border-[var(--status-pass-border)] bg-[var(--status-pass-bg)] text-[var(--status-pass-text)]'
                : 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
            }`}
          >
            {score}/4
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {checks.map((c) => (
            <div
              key={c.key}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                c.passed
                  ? 'border-[var(--status-pass-border)] bg-[var(--status-pass-bg)] text-[var(--status-pass-text)]'
                  : 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
              }`}
            >
              {c.passed ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="truncate">{c.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Include Audio Toggle + Generate & Share Controls */}
      <div className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <button
          type="button"
          role="switch"
          aria-checked={includeAudio}
          onClick={onToggleIncludeAudio}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left transition hover:opacity-95"
        >
          <div className="flex items-start gap-2.5">
            <Music className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {t(uiLang, 'audio_label')}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                {t(uiLang, 'include_audio_hint')}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                includeAudio
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                  : 'bg-slate-400/25 text-[var(--text-secondary)]'
              }`}
            >
              {includeAudio
                ? t(uiLang, 'toggle_on_label')
                : t(uiLang, 'toggle_off_label')}
            </span>
            <span
              className={`h-5 w-9 rounded-full p-0.5 transition ${
                includeAudio
                  ? 'bg-[var(--accent-primary)]'
                  : 'bg-slate-400/50'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  includeAudio ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </div>
        </button>

        {/* Generate Action Buttons */}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={!hasVerse || isExporting}
            onClick={onGenerateAndShare}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-text)] shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : includeAudio ? (
              <Music className="h-4 w-4" />
            ) : (
              <Share className="h-4 w-4" />
            )}
            <span>
              {isExporting && isMuxingVideo
                ? t(uiLang, 'creating_video_msg')
                : isExporting && audioDownloadPct !== null
                  ? t(uiLang, 'downloading_voice_model', {
                      pct: audioDownloadPct,
                    })
                  : isExporting && includeAudio
                    ? t(uiLang, 'synthesizing_audio_msg')
                    : includeAudio
                      ? t(uiLang, 'generate_with_audio_btn')
                      : t(uiLang, 'generate_btn')}
            </span>
          </button>

          <button
            type="button"
            disabled={!hasVerse || isExporting}
            onClick={onDownloadPng}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-sm font-bold text-[var(--text-primary)] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>{t(uiLang, 'download_png_btn')}</span>
          </button>
        </div>

        {/* Ready-to-share panel when Video or Audio + Image bundle is synthesized */}
        {(generatedMedia?.videoUrl ||
          (generatedMedia?.audioBlob && generatedMedia.audioUrl)) && (
          <div className="space-y-3 rounded-2xl border border-[var(--status-pass-border)] bg-[var(--status-pass-bg)] p-3.5 text-[var(--status-pass-text)]">
            <div className="flex items-center gap-2 text-xs font-bold">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{t(uiLang, 'ready_to_share_title')}</span>
            </div>

            {generatedMedia.videoUrl ? (
              <video
                controls
                playsInline
                src={generatedMedia.videoUrl}
                className="max-h-56 w-full rounded-xl bg-black"
              />
            ) : (
              generatedMedia.audioUrl && (
                <audio
                  controls
                  src={generatedMedia.audioUrl}
                  className="h-10 w-full"
                />
              )
            )}

            <button
              type="button"
              onClick={onShareReadyBundle}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-text)]"
            >
              <Share className="h-3.5 w-3.5" />
              <span>
                {generatedMedia.videoBlob
                  ? t(uiLang, 'share_video_btn')
                  : t(uiLang, 'share_image_and_audio_btn')}
              </span>
            </button>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={onShareImageOnly}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)]"
              >
                <Share className="h-3.5 w-3.5" />
                <span>{t(uiLang, 'share_image_only_btn')}</span>
              </button>
              {generatedMedia.videoBlob ? (
                <button
                  type="button"
                  onClick={onDownloadVideo}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t(uiLang, 'download_video_btn')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onShareAudioOnly}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)]"
                >
                  <Share className="h-3.5 w-3.5" />
                  <span>{t(uiLang, 'share_audio_only_btn')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onDownloadAudio}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t(uiLang, 'download_audio_btn')}</span>
              </button>
            </div>

            <p className="text-[11px] leading-snug opacity-90">
              {t(uiLang, 'ready_to_share_tip')}
            </p>
          </div>
        )}
      </div>

      {/* Image Description + Live Alt-Text + Caption */}
      <div className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor="image-desc-input"
              className="text-xs font-semibold text-[var(--text-secondary)]"
            >
              {t(uiLang, 'custom_image_desc_label')}
            </label>
            <button
              type="button"
              onClick={onResetImageDesc}
              className="text-xs font-semibold text-[var(--accent-primary)]"
            >
              {t(uiLang, 'gemini_nano_clear_btn')}
            </button>
          </div>
          <textarea
            id="image-desc-input"
            rows={2}
            value={customImageDesc}
            onChange={(e) => onChangeCustomImageDesc(e.target.value)}
            placeholder={t(uiLang, 'custom_image_desc_hint')}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-sm text-[var(--text-primary)]"
          />
        </div>

        {/* Alt-Text output */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {t(uiLang, 'alt_text_label')}
            </span>
            <button
              type="button"
              disabled={!hasVerse}
              onClick={() => onCopyField('altText', altText)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 text-xs font-bold text-[var(--accent-text)] disabled:opacity-40"
            >
              {copiedField === 'altText' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>
                {copiedField === 'altText'
                  ? t(uiLang, 'copied_btn')
                  : t(uiLang, 'copy_alt_text_btn')}
              </span>
            </button>
          </div>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-primary)]">
            {hasVerse ? altText : t(uiLang, 'text_empty_state')}
          </p>
        </div>

        {/* Caption output */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {t(uiLang, 'caption_label')}
            </span>
            <button
              type="button"
              disabled={!hasVerse}
              onClick={() => onCopyField('caption', caption)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 text-xs font-bold text-[var(--accent-text)] disabled:opacity-40"
            >
              {copiedField === 'caption' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>
                {copiedField === 'caption'
                  ? t(uiLang, 'copied_btn')
                  : t(uiLang, 'copy_caption_btn')}
              </span>
            </button>
          </div>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-primary)]">
            {hasVerse ? caption : t(uiLang, 'text_empty_state')}
          </p>
        </div>
      </div>

      {/* Audio Narration Preview */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              {t(uiLang, 'gender_label')}
            </span>
            {(
              [
                ['female', 'gender_female'],
                ['male', 'gender_male'],
              ] as const
            ).map(([g, key]) => (
              <button
                key={g}
                type="button"
                aria-pressed={voiceGender === g}
                onClick={() => handleSelectGender(g)}
                className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-bold ${
                  voiceGender === g
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                }`}
              >
                {t(uiLang, key)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {[0.8, 1.0, 1.25].map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={speechRate === r}
                onClick={() => handleSelectRate(r)}
                className={`min-h-[32px] rounded-lg border px-2 text-xs font-bold ${
                  speechRate === r
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                }`}
              >
                {r}x
              </button>
            ))}
          </div>
        </div>

        {/* Specific voice picker when voices are exposed by browser or Neural Male is active */}
        {((speechSupported && availableVoices.length > 0) ||
          voiceGender === 'male') && (
          <label className="mt-2.5 block">
            <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
              {t(uiLang, 'voice_select_label')}
            </span>
            <select
              value={preferredVoiceURI}
              onChange={(e) => handleSelectManualVoice(e.target.value)}
              className="min-h-[38px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value="">
                {voiceGender === 'male'
                  ? `${t(uiLang, 'voice_auto_option')} — ${t(uiLang, 'voice_neural_male_auto', { model: getNeuralVoiceDisplayName(bibleLang, 'male') })}`
                  : `${t(uiLang, 'voice_auto_option')}${currentSelection.voice ? ` — ${currentSelection.voice.name}` : ''}`}
              </option>
              {availableVoices.map((v) => {
                const tag = inferVoiceGender(v.name, v.voiceURI);
                const genderBadge =
                  tag === 'male'
                    ? ` (${t(uiLang, 'gender_male')})`
                    : tag === 'female'
                      ? ` (${t(uiLang, 'gender_female')})`
                      : '';
                return (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang}){genderBadge}
                  </option>
                );
              })}
            </select>
          </label>
        )}

        {usesNeuralMaleAuto ? (
          <p className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[11px] leading-snug text-[var(--text-secondary)]">
            {t(uiLang, 'voice_neural_male_badge')}
          </p>
        ) : (
          speechSupported &&
          availableVoices.length > 0 &&
          voiceGender === 'male' &&
          !currentSelection.genderMatched && (
            <p className="mt-2 rounded-xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-3 py-2 text-[11px] leading-snug text-[var(--status-warn-text)]">
              {t(uiLang, 'voice_fallback_male_hint')}
            </p>
          )
        )}

        <button
          type="button"
          disabled={!canPreview}
          onClick={handleToggleSpeech}
          className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--text-primary)] disabled:opacity-50"
        >
          {isSynthesizingPreview ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
              <span>
                {previewDownloadPct !== null
                  ? t(uiLang, 'downloading_voice_model', {
                      pct: previewDownloadPct,
                    })
                  : t(uiLang, 'synthesizing_audio_msg')}
              </span>
            </>
          ) : isSpeaking ? (
            <>
              <Square className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>{t(uiLang, 'stop_audio_btn')}</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>{t(uiLang, 'preview_audio_btn')}</span>
            </>
          )}
        </button>

        <audio
          ref={previewAudioRef}
          playsInline
          controls={Boolean(previewAudioUrl)}
          className={previewAudioUrl ? 'mt-2.5 h-10 w-full' : 'hidden'}
          onPlay={() => {
            if (isUnlockingAudioRef.current) return;
            setIsSpeaking(true);
            setPreviewNotice(null);
          }}
          onPause={() => {
            if (isUnlockingAudioRef.current) return;
            setIsSpeaking(false);
          }}
          onEnded={() => {
            if (isUnlockingAudioRef.current) return;
            setIsSpeaking(false);
          }}
        />

        {previewNotice && (
          <p className="mt-2 rounded-xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-3 py-2 text-[11px] leading-snug text-[var(--status-warn-text)]">
            {previewNotice}
          </p>
        )}

        {!canPreview && !speechSupported && voiceGender !== 'male' && (
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            {t(uiLang, 'speech_unavailable_msg')}
          </p>
        )}

        <div className="mt-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {t(uiLang, 'audio_transcript_label')}
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-primary)]">
            {renderHighlightedTranscript()}
          </p>
        </div>

        <p className="mt-2 text-[11px] leading-snug text-[var(--text-secondary)]">
          {t(uiLang, 'ios_voice_quality_tip')}
        </p>
      </div>
    </div>
  );
}
