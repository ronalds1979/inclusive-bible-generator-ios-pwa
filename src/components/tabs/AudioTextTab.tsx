import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Share,
  Square,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '../../services/i18n';
import {
  isSpeechSupported,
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
  isExporting: boolean;
  onCopyField: (field: 'altText' | 'caption', value: string) => void;
  copiedField: 'altText' | 'caption' | null;
  onShareCard: () => void;
  onDownloadPng: () => void;
}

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
  isExporting,
  onCopyField,
  copiedField,
  onShareCard,
  onDownloadPng,
}: AudioTextTabProps) {
  const [voiceGender, setVoiceGender] = useState<VoiceGenderPref>('female');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenRange, setSpokenRange] = useState<[number, number] | null>(null);

  const hasVerse = Boolean(verseText.trim() && reference.trim());
  const transcriptText = hasVerse
    ? `${reference.trim()}. ${verseText.trim()}`
    : '';
  const speechSupported = isSpeechSupported();

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      setSpokenRange(null);
      return;
    }
    if (!transcriptText) return;
    setIsSpeaking(true);
    const ok = speakNarration({
      text: transcriptText,
      lang: bibleLang,
      rate: speechRate,
      gender: voiceGender,
      onWordRange: setSpokenRange,
      onEnd: () => {
        setIsSpeaking(false);
        setSpokenRange(null);
      },
    });
    if (!ok) {
      setIsSpeaking(false);
    }
  };

  // Inclusivity Readiness Scorecard (4 checks)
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
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              score === 4
                ? 'bg-[var(--status-pass-bg)] text-[var(--status-pass-text)]'
                : 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
            }`}
          >
            {score}/4
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {checks.map((c) => (
            <div
              key={c.key}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold ${
                c.passed
                  ? 'bg-[var(--status-pass-bg)] text-[var(--status-pass-text)]'
                  : 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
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

      {/* Share & Export Callout */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={!hasVerse || isExporting}
            onClick={onShareCard}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-text)] shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Share className="h-4 w-4" />
            )}
            <span>{t(uiLang, 'generate_btn')}</span>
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
                onClick={() => setVoiceGender(g)}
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
                onClick={() => setSpeechRate(r)}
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

        <button
          type="button"
          disabled={!speechSupported || !hasVerse}
          onClick={handleToggleSpeech}
          className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--text-primary)] disabled:opacity-50"
        >
          {isSpeaking ? (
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

        {!speechSupported && (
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
