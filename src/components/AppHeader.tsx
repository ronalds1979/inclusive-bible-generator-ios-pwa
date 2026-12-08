import {
  Accessibility,
  Contrast,
  Eye,
  Languages,
  Moon,
  Sun,
  Type,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { shortUiLangCode, t } from '../services/i18n';
import type { UiLang } from '../types/verse';

interface AppHeaderProps {
  uiLang: UiLang;
  onChangeUiLang: (lang: UiLang) => void;
  isDark: boolean;
  onToggleDark: () => void;
  isHighContrast: boolean;
  onToggleHighContrast: () => void;
  isColorBlindUi: boolean;
  onToggleColorBlindUi: () => void;
  isDyslexiaFriendly: boolean;
  onToggleDyslexiaFriendly: () => void;
  isOnline: boolean;
  cachedChapterCount: number;
}

const UI_LANGUAGES: readonly UiLang[] = [
  'Português (Brasil)',
  'English (US/UK)',
  'Español (España)',
];

export function AppHeader({
  uiLang,
  onChangeUiLang,
  isDark,
  onToggleDark,
  isHighContrast,
  onToggleHighContrast,
  isColorBlindUi,
  onToggleColorBlindUi,
  isDyslexiaFriendly,
  onToggleDyslexiaFriendly,
  isOnline,
  cachedChapterCount,
}: AppHeaderProps) {
  const [a11yMenuOpen, setA11yMenuOpen] = useState(false);

  const cycleLanguage = () => {
    const idx = UI_LANGUAGES.indexOf(uiLang);
    const next = UI_LANGUAGES[(idx + 1) % UI_LANGUAGES.length];
    onChangeUiLang(next);
  };

  return (
    <header className="header-safe-top sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL || './'}icons/icon-192.png`}
            alt=""
            className="h-9 w-9 shrink-0 rounded-xl border border-[var(--border-subtle)] object-cover shadow-xs"
          />
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-lg">
              {t(uiLang, 'app_title')}
            </h1>
            <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--text-secondary)]">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 ${
                  isOnline
                    ? 'border-[var(--status-pass-border)] bg-[var(--status-pass-bg)] text-[var(--status-pass-text)]'
                    : 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
                }`}
              >
                {isOnline ? (
                  <Wifi className="h-3 w-3" />
                ) : (
                  <WifiOff className="h-3 w-3" />
                )}
                {t(uiLang, isOnline ? 'online_badge' : 'offline_badge')}
              </span>
              {cachedChapterCount > 0 && (
                <span className="hidden truncate sm:inline">
                  {t(uiLang, 'offline_ready_chapters', {
                    count: cachedChapterCount,
                  })}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleLanguage}
            title={t(uiLang, 'language_label')}
            aria-label={`${t(uiLang, 'language_label')}: ${uiLang}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-bold text-[var(--text-primary)] transition hover:opacity-90"
          >
            <Languages className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>{shortUiLangCode(uiLang)}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={t(uiLang, 'theme_tooltip')}
            title={t(uiLang, 'theme_tooltip')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition hover:opacity-90"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setA11yMenuOpen((prev) => !prev)}
            aria-expanded={a11yMenuOpen}
            aria-label={t(uiLang, 'accessibility_settings_tooltip')}
            title={t(uiLang, 'accessibility_settings_tooltip')}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
              isHighContrast || isColorBlindUi || isDyslexiaFriendly
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
            }`}
          >
            <Accessibility className="h-4 w-4" />
          </button>

          {a11yMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setA11yMenuOpen(false)}
              />
              <div
                role="dialog"
                aria-label={t(uiLang, 'accessibility_settings_title')}
                className="fixed left-3 right-3 top-16 z-50 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-80"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {t(uiLang, 'accessibility_settings_title')}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isHighContrast}
                    onClick={onToggleHighContrast}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-left transition hover:opacity-95"
                  >
                    <div className="flex items-start gap-2.5">
                      <Contrast className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {t(uiLang, 'high_contrast_ui_title')}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                          {t(uiLang, 'high_contrast_ui_subtitle')}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          isHighContrast
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                            : 'bg-slate-400/25 text-[var(--text-secondary)]'
                        }`}
                      >
                        {isHighContrast ? t(uiLang, 'toggle_on_label') : t(uiLang, 'toggle_off_label')}
                      </span>
                      <span
                        className={`h-5 w-9 rounded-full p-0.5 transition ${
                          isHighContrast
                            ? 'bg-[var(--accent-primary)]'
                            : 'bg-slate-400/50'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                            isHighContrast ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isColorBlindUi}
                    onClick={onToggleColorBlindUi}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-left transition hover:opacity-95"
                  >
                    <div className="flex items-start gap-2.5">
                      <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {t(uiLang, 'color_blind_ui_title')}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                          {t(uiLang, 'color_blind_ui_subtitle')}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          isColorBlindUi
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                            : 'bg-slate-400/25 text-[var(--text-secondary)]'
                        }`}
                      >
                        {isColorBlindUi ? t(uiLang, 'toggle_on_label') : t(uiLang, 'toggle_off_label')}
                      </span>
                      <span
                        className={`h-5 w-9 rounded-full p-0.5 transition ${
                          isColorBlindUi
                            ? 'bg-[var(--accent-primary)]'
                            : 'bg-slate-400/50'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                            isColorBlindUi ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isDyslexiaFriendly}
                    onClick={onToggleDyslexiaFriendly}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-left transition hover:opacity-95"
                  >
                    <div className="flex items-start gap-2.5">
                      <Type className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {t(uiLang, 'dyslexia_ui_title')}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                          {t(uiLang, 'dyslexia_ui_subtitle')}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          isDyslexiaFriendly
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                            : 'bg-slate-400/25 text-[var(--text-secondary)]'
                        }`}
                      >
                        {isDyslexiaFriendly ? t(uiLang, 'toggle_on_label') : t(uiLang, 'toggle_off_label')}
                      </span>
                      <span
                        className={`h-5 w-9 rounded-full p-0.5 transition ${
                          isDyslexiaFriendly
                            ? 'bg-[var(--accent-primary)]'
                            : 'bg-slate-400/50'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                            isDyslexiaFriendly ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </div>
                  </button>

                  {/* Live status color preview bar */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      {t(uiLang, 'status_palette_preview_label')}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold">
                      <span className="rounded-lg border border-[var(--status-pass-border)] bg-[var(--status-pass-bg)] px-1.5 py-1 text-[var(--status-pass-text)]">
                        {t(uiLang, 'status_pass_sample')}
                      </span>
                      <span className="rounded-lg border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-1.5 py-1 text-[var(--status-warn-text)]">
                        {t(uiLang, 'status_warn_sample')}
                      </span>
                      <span className="rounded-lg border border-[var(--status-fail-border)] bg-[var(--status-fail-bg)] px-1.5 py-1 text-[var(--status-fail-text)]">
                        {t(uiLang, 'status_fail_sample')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
