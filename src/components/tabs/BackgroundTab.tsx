import { ImagePlus, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { useRef } from 'react';
import {
  BUILTIN_BACKGROUNDS,
  formatBackgroundLabel,
  getBackgroundUrl,
} from '../../data/backgroundDescriptions';
import { t } from '../../services/i18n';
import type { BackgroundLuminanceProfile, UiLang } from '../../types/verse';

interface BackgroundTabProps {
  uiLang: UiLang;
  selectedBgFile: string;
  customBgUrl: string | null;
  onSelectBuiltInBg: (fileName: string) => void;
  onSelectCustomBg: (file: File) => void;
  onClearCustomBg: () => void;
  dimOpacity: number;
  onChangeDimOpacity: (next: number) => void;
  onAutoDim: () => void;
  bgProfile: BackgroundLuminanceProfile | null;
}

export function BackgroundTab({
  uiLang,
  selectedBgFile,
  customBgUrl,
  onSelectBuiltInBg,
  onSelectCustomBg,
  onClearCustomBg,
  dimOpacity,
  onChangeDimOpacity,
  onAutoDim,
  bgProfile,
}: BackgroundTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toneKey =
    bgProfile?.overallTone === 'light'
      ? 'bg_tone_light'
      : bgProfile?.overallTone === 'dark'
        ? 'bg_tone_dark'
        : 'bg_tone_balanced';

  return (
    <div className="space-y-4">
      {/* Custom upload & current indicator */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onSelectCustomBg(f);
                e.currentTarget.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-text)] transition hover:opacity-90"
            >
              <ImagePlus className="h-4 w-4" />
              <span>{t(uiLang, 'custom_image_btn')}</span>
            </button>
            {customBgUrl && (
              <button
                type="button"
                onClick={onClearCustomBg}
                aria-label={t(uiLang, 'clear_custom_image_tooltip')}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t(uiLang, 'clear_bg_tooltip')}</span>
              </button>
            )}
          </div>
          {bgProfile && (
            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
              {t(uiLang, toneKey)}
            </span>
          )}
        </div>

        {/* Dim slider + steppers + Auto-Dim */}
        <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {t(uiLang, 'background_dim_label')}: {Math.round(dimOpacity * 100)}%
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChangeDimOpacity(Math.max(0, Number((dimOpacity - 0.05).toFixed(2))))
                }
                aria-label={t(uiLang, 'decrease_dim_tooltip')}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeDimOpacity(Math.min(0.85, Number((dimOpacity + 0.05).toFixed(2))))
                }
                aria-label={t(uiLang, 'increase_dim_tooltip')}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onAutoDim}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 text-xs font-bold text-[var(--accent-text)]"
              >
                <Sparkles className="h-3 w-3" />
                <span>{t(uiLang, 'contrast_fix_btn')}</span>
              </button>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={85}
            step={5}
            value={Math.round(dimOpacity * 100)}
            onChange={(e) => onChangeDimOpacity(Number(e.target.value) / 100)}
            aria-label={t(uiLang, 'background_dim_label')}
            className="mt-2.5 w-full"
          />
        </div>
      </div>

      {/* Built-in 34 Visual Background Grid */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {t(uiLang, 'background_label')} ({BUILTIN_BACKGROUNDS.length})
        </h3>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {BUILTIN_BACKGROUNDS.map((fileName) => {
            const active = !customBgUrl && selectedBgFile === fileName;
            const label = formatBackgroundLabel(fileName);
            return (
              <button
                key={fileName}
                type="button"
                onClick={() => onSelectBuiltInBg(fileName)}
                aria-pressed={active}
                aria-label={label}
                className={`group relative overflow-hidden rounded-2xl border text-left transition ${
                  active
                    ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/60'
                }`}
              >
                <div className="aspect-square w-full overflow-hidden bg-[var(--bg-subtle)]">
                  <img
                    src={getBackgroundUrl(fileName)}
                    alt={label}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="block truncate bg-[var(--bg-surface)] px-1.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
