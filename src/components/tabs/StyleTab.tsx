import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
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
  const patchStyle = (partial: Partial<VerseTextStyleOptions>) =>
    onChangeStyle({ ...style, ...partial });

  const colorLabel = describeColorName(fontColor, uiLang);

  return (
    <div className="space-y-4">
      {/* Aspect Ratio + Quick Style Presets */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {t(uiLang, 'aspect_ratio_label')}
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

        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ['1:1', 'ratio_square'],
              ['3:4', 'ratio_portrait'],
              ['9:16', 'ratio_story'],
              ['4:3', 'ratio_landscape'],
            ] as Array<[AspectRatioKey, string]>
          ).map(([key, labelKey]) => {
            const active = aspectRatio === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeAspectRatio(key)}
                className={`min-h-[42px] rounded-xl border px-2 py-1.5 text-center text-xs font-bold transition ${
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

        <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {t(uiLang, 'style_presets_label')}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {STYLE_PRESETS.map((preset) => {
            const active =
              preset.options.fontFamily === style.fontFamily &&
              preset.options.backdrop === style.backdrop &&
              preset.options.textAlign === style.textAlign;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => onChangeStyle({ ...preset.options })}
                className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                }`}
              >
                {t(uiLang, preset.key)}
              </button>
            );
          })}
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
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--status-warn-bg)] px-3 py-2 text-xs text-[var(--status-warn-text)]">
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
              min={22}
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

      {/* Readability, Backdrops, Shadows, Accents, Color & Placement */}
      <div className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {t(uiLang, 'readability_section_title')}
        </h3>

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
        <div className="pt-1">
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
            <p className="mt-2 rounded-xl bg-[var(--status-warn-bg)] px-3 py-2 text-xs font-medium text-[var(--status-warn-text)]">
              {t(uiLang, 'wcag_contrast_low', {
                ratio: contrastReport.effectiveRatio.toFixed(1),
              })}
            </p>
          )}
        </div>

        {/* Vertical Position + Smart Placement */}
        <div className="pt-1">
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
      </div>
    </div>
  );
}
