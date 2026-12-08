import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronRight,
  Eye,
  Italic,
  Maximize2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { describeColorName } from '../../services/contrast';
import { t } from '../../services/i18n';
import {
  PRESET_COLORS,
  STYLE_PRESETS,
  type AspectRatioKey,
  type ContrastReport,
  type UiLang,
  type VerseCardAccent,
  type VerseFontFamily,
  type VerseTextAlign,
  type VerseTextBackdrop,
  type VerseTextShadow,
  type VerseTextStyleOptions,
} from '../../types/verse';

interface StyleTabProps {
  uiLang: UiLang;
  aspectRatio: AspectRatioKey;
  onChangeAspectRatio: (ratio: AspectRatioKey) => void;
  style: VerseTextStyleOptions;
  onChangeStyle: (next: VerseTextStyleOptions) => void;
  fontSize: number;
  onChangeFontSize: (next: number) => void;
  fontColor: string;
  onChangeFontColor: (hex: string) => void;
  yOffset: number;
  onChangeYOffset: (next: number) => void;
  contrastReport: ContrastReport;
  onSuggestSafeColor: () => void;
  onSmartPosition: () => void;
  onResetStyle: () => void;
}

const FONT_OPTIONS: Array<{ value: VerseFontFamily; labelKey: string }> = [
  { value: 'playfairDisplay', labelKey: 'font_type_playfair' },
  { value: 'lora', labelKey: 'font_type_lora' },
  { value: 'montserrat', labelKey: 'font_type_montserrat' },
  { value: 'atkinsonHyperlegible', labelKey: 'font_type_atkinson' },
  { value: 'lexend', labelKey: 'font_type_lexend' },
  { value: 'sans', labelKey: 'font_type_sans' },
  { value: 'serif', labelKey: 'font_type_serif' },
  { value: 'condensed', labelKey: 'font_type_condensed' },
  { value: 'cursive', labelKey: 'font_type_cursive' },
  { value: 'monospace', labelKey: 'font_type_mono' },
];

type StyleSubMenu = 'aspect' | 'presets' | 'readability' | null;

const RATIO_OPTIONS: Array<[AspectRatioKey, string]> = [
  ['1:1', 'ratio_square'],
  ['3:4', 'ratio_portrait'],
  ['9:16', 'ratio_story'],
  ['4:3', 'ratio_landscape'],
];

const BACKDROP_KEY: Record<VerseTextBackdrop, string> = {
  none: 'backdrop_none',
  scrim: 'backdrop_scrim',
  frosted: 'backdrop_frosted',
  solid: 'backdrop_solid',
};

export function StyleTab({
  uiLang,
  aspectRatio,
  onChangeAspectRatio,
  style,
  onChangeStyle,
  fontSize,
  onChangeFontSize,
  fontColor,
  onChangeFontColor,
  yOffset,
  onChangeYOffset,
  contrastReport,
  onSuggestSafeColor,
  onSmartPosition,
  onResetStyle,
}: StyleTabProps) {
  const [openMenu, setOpenMenu] = useState<StyleSubMenu>(null);

  const patchStyle = (partial: Partial<VerseTextStyleOptions>) =>
    onChangeStyle({ ...style, ...partial });

  const colorLabel = describeColorName(fontColor, uiLang);
  const activeRatioKey =
    RATIO_OPTIONS.find(([k]) => k === aspectRatio)?.[1] ?? 'ratio_square';
  const matchedPreset = STYLE_PRESETS.find(
    (p) =>
      p.options.fontFamily === style.fontFamily &&
      p.options.backdrop === style.backdrop &&
      p.options.textAlign === style.textAlign,
  );
  const activePresetLabel = matchedPreset
    ? t(uiLang, matchedPreset.key)
    : t(uiLang, 'custom_preset_label');

  return (
    <div className="space-y-4">
      {/* Compact 3-Row Sub-Menu Navigation Card */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {t(uiLang, 'tab_style')}
          </span>
          <button
            type="button"
            onClick={onResetStyle}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t(uiLang, 'reset_style_btn')}</span>
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          {/* 1. Aspect Ratio Menu Row */}
          <button
            type="button"
            onClick={() => setOpenMenu('aspect')}
            className="flex min-h-[50px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-black/5 dark:hover:bg-white/5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Maximize2 className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {t(uiLang, 'aspect_ratio_label')}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-bold text-[var(--text-primary)]">
                {t(uiLang, activeRatioKey)}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" />
            </div>
          </button>

          {/* 2. Quick Style Presets Menu Row */}
          <button
            type="button"
            onClick={() => setOpenMenu('presets')}
            className="flex min-h-[50px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-black/5 dark:hover:bg-white/5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Wand2 className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {t(uiLang, 'style_presets_label')}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="max-w-[140px] truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-bold text-[var(--text-primary)]">
                {activePresetLabel}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" />
            </div>
          </button>

          {/* 3. Readability & Contrast Menu Row */}
          <button
            type="button"
            onClick={() => setOpenMenu('readability')}
            className="flex min-h-[50px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-black/5 dark:hover:bg-white/5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Eye className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {t(uiLang, 'readability_section_title')}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                style={{ backgroundColor: fontColor }}
                className="h-4 w-4 rounded-full border border-[var(--border-subtle)]"
              />
              <span
                className={`rounded-lg border px-2 py-0.5 text-xs font-bold ${
                  contrastReport.passesAA
                    ? 'border-[var(--status-pass-border)] bg-[var(--status-pass-bg)] text-[var(--status-pass-text)]'
                    : 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
                }`}
              >
                {contrastReport.effectiveRatio.toFixed(1)}:1 · {t(uiLang, BACKDROP_KEY[style.backdrop])}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" />
            </div>
          </button>
        </div>
      </div>

      {/* Typography Section */}
      <div className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {t(uiLang, 'typography_section_title')}
        </h3>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
            {t(uiLang, 'font_type_label')}
          </span>
          <select
            value={style.fontFamily}
            onChange={(e) =>
              patchStyle({ fontFamily: e.target.value as VerseFontFamily })
            }
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm font-semibold text-[var(--text-primary)]"
          >
            {FONT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(uiLang, opt.labelKey)}
              </option>
            ))}
          </select>
        </label>

        {style.fontFamily === 'cursive' && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-3 py-2 text-xs text-[var(--status-warn-text)]">
            <span>{t(uiLang, 'script_legibility_tip')}</span>
            <button
              type="button"
              onClick={() => patchStyle({ fontFamily: 'lora' })}
              className="shrink-0 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 font-bold text-[var(--accent-text)]"
            >
              {t(uiLang, 'script_legibility_fix_btn')}
            </button>
          </div>
        )}

        {/* Format + Alignment row */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              {t(uiLang, 'font_format_label')}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                aria-pressed={style.isBold}
                onClick={() => patchStyle({ isBold: !style.isBold })}
                className={`flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border text-xs font-bold ${
                  style.isBold
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                }`}
              >
                <Bold className="h-3.5 w-3.5" />
                <span>{t(uiLang, 'font_bold_label')}</span>
              </button>
              <button
                type="button"
                aria-pressed={style.isItalic}
                onClick={() => patchStyle({ isItalic: !style.isItalic })}
                className={`flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border text-xs font-bold ${
                  style.isItalic
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                }`}
              >
                <Italic className="h-3.5 w-3.5" />
                <span>{t(uiLang, 'font_italic_label')}</span>
              </button>
            </div>
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              {t(uiLang, 'text_align_label')}
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['left', AlignLeft, 'align_left'],
                  ['center', AlignCenter, 'align_center'],
                  ['right', AlignRight, 'align_right'],
                ] as Array<[VerseTextAlign, typeof AlignLeft, string]>
              ).map(([align, Icon, labelKey]) => (
                <button
                  key={align}
                  type="button"
                  aria-label={t(uiLang, labelKey)}
                  aria-pressed={style.textAlign === align}
                  onClick={() => patchStyle({ textAlign: align })}
                  className={`flex min-h-[40px] items-center justify-center rounded-xl border ${
                    style.textAlign === align
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Font size + Line height + Letter spacing */}
        <div className="space-y-3 pt-1">
          <div>
            <div className="flex justify-between text-xs font-semibold">
              <span>{t(uiLang, 'font_size_label')}</span>
              <span>{fontSize}px</span>
            </div>
            <input
              type="range"
              min={14}
              max={64}
              step={2}
              value={fontSize}
              onChange={(e) => onChangeFontSize(Number(e.target.value))}
              className="mt-1.5 w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold">
              <span>{t(uiLang, 'line_spacing_label')}</span>
              <span>{style.lineHeight.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={1.1}
              max={1.8}
              step={0.05}
              value={style.lineHeight}
              onChange={(e) => patchStyle({ lineHeight: Number(e.target.value) })}
              className="mt-1.5 w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold">
              <span>{t(uiLang, 'letter_spacing_label')}</span>
              <span>{style.letterSpacing.toFixed(1)}px</span>
            </div>
            <input
              type="range"
              min={-0.5}
              max={2.0}
              step={0.1}
              value={style.letterSpacing}
              onChange={(e) =>
                patchStyle({ letterSpacing: Number(e.target.value) })
              }
              className="mt-1.5 w-full"
            />
          </div>
        </div>
      </div>

      {/* Sub-Menu Pop-up Modals */}
      {openMenu !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            openMenu === 'aspect'
              ? t(uiLang, 'aspect_ratio_label')
              : openMenu === 'presets'
                ? t(uiLang, 'style_presets_label')
                : t(uiLang, 'readability_section_title')
          }
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 sm:items-center"
          onClick={() => setOpenMenu(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {openMenu === 'aspect'
                  ? t(uiLang, 'aspect_ratio_label')
                  : openMenu === 'presets'
                    ? t(uiLang, 'style_presets_label')
                    : t(uiLang, 'readability_section_title')}
              </h3>
              <button
                type="button"
                onClick={() => setOpenMenu(null)}
                aria-label={t(uiLang, 'close_btn')}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {openMenu === 'aspect' && (
              <div className="grid grid-cols-2 gap-2.5">
                {RATIO_OPTIONS.map(([key, labelKey]) => {
                  const active = aspectRatio === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        onChangeAspectRatio(key);
                        setOpenMenu(null);
                      }}
                      className={`flex min-h-[54px] items-center justify-center rounded-2xl border px-3 py-2 text-sm font-bold transition ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      {t(uiLang, labelKey)}
                    </button>
                  );
                })}
              </div>
            )}

            {openMenu === 'presets' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {STYLE_PRESETS.map((preset) => {
                  const active = matchedPreset?.key === preset.key;
                  const fontNameKey =
                    FONT_OPTIONS.find((f) => f.value === preset.options.fontFamily)
                      ?.labelKey ?? 'font_type_sans';
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => {
                        onChangeStyle({ ...preset.options });
                        setOpenMenu(null);
                      }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      <p className="text-sm font-bold">{t(uiLang, preset.key)}</p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          active ? 'opacity-90' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t(uiLang, fontNameKey)} · {t(uiLang, BACKDROP_KEY[preset.options.backdrop])}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {openMenu === 'readability' && (
              <div className="space-y-4">
                {/* Backdrop */}
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                    {t(uiLang, 'text_backdrop_label')}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {(
                      [
                        ['none', 'backdrop_none'],
                        ['scrim', 'backdrop_scrim'],
                        ['frosted', 'backdrop_frosted'],
                        ['solid', 'backdrop_solid'],
                      ] as Array<[VerseTextBackdrop, string]>
                    ).map(([val, key]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => patchStyle({ backdrop: val })}
                        className={`min-h-[38px] rounded-xl border px-2 text-xs font-bold ${
                          style.backdrop === val
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {t(uiLang, key)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Shadow + Accent */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                      {t(uiLang, 'text_shadow_label')}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['none', 'shadow_none'],
                          ['soft', 'shadow_soft'],
                          ['strong', 'shadow_strong'],
                        ] as Array<[VerseTextShadow, string]>
                      ).map(([val, key]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => patchStyle({ shadow: val })}
                          className={`min-h-[38px] rounded-xl border px-2 text-xs font-bold ${
                            style.shadow === val
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                          }`}
                        >
                          {t(uiLang, key)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                      {t(uiLang, 'card_accent_label')}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['none', 'accent_none'],
                          ['divider', 'accent_divider'],
                          ['frame', 'accent_frame'],
                        ] as Array<[VerseCardAccent, string]>
                      ).map(([val, key]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => patchStyle({ accent: val })}
                          className={`min-h-[38px] rounded-xl border px-2 text-xs font-bold ${
                            style.accent === val
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                          }`}
                        >
                          {t(uiLang, key)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Text Color Swatches + Suggest Safe Color */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        {t(uiLang, 'font_color_label')}
                      </span>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        {t(uiLang, 'selected_color_name_label', { color: colorLabel })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onSuggestSafeColor}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-text)]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{t(uiLang, 'suggest_safe_color_btn')}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {PRESET_COLORS.map((preset) => {
                      const active =
                        preset.hex.toUpperCase() === fontColor.toUpperCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => onChangeFontColor(preset.hex)}
                          aria-label={t(uiLang, preset.localeKey)}
                          title={t(uiLang, preset.localeKey)}
                          style={{ backgroundColor: preset.hex }}
                          className={`h-9 w-9 rounded-full border-2 transition ${
                            active
                              ? 'scale-110 border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40'
                              : 'border-slate-400/60'
                          }`}
                        />
                      );
                    })}

                    <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold">
                      <input
                        type="color"
                        value={fontColor}
                        onChange={(e) => onChangeFontColor(e.target.value.toUpperCase())}
                        aria-label={t(uiLang, 'select_color_btn')}
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span>{t(uiLang, 'select_color_btn')}</span>
                    </label>
                  </div>

                  {!contrastReport.passesAA && (
                    <p className="mt-2 rounded-xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-3 py-2 text-xs font-medium text-[var(--status-warn-text)]">
                      {t(uiLang, 'wcag_contrast_low', {
                        ratio: contrastReport.effectiveRatio.toFixed(1),
                      })}
                    </p>
                  )}
                </div>

                {/* Vertical Position + Smart Placement */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {t(uiLang, 'y_offset_label')}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={onSmartPosition}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-bold text-[var(--accent-primary)]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{t(uiLang, 'smart_placement_btn')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeYOffset(0)}
                        className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold"
                      >
                        {t(uiLang, 'reset_position_btn')}
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={-400}
                    max={400}
                    step={10}
                    value={yOffset}
                    onChange={(e) => onChangeYOffset(Number(e.target.value))}
                    className="mt-2 w-full"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setOpenMenu(null)}
                  className="mt-1 flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-sm font-bold text-[var(--accent-text)]"
                >
                  {t(uiLang, 'done_btn')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
