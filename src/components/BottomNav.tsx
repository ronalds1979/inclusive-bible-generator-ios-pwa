import { BookOpen, Image, Palette, Volume2 } from 'lucide-react';
import { t } from '../services/i18n';
import type { UiLang } from '../types/verse';

interface BottomNavProps {
  uiLang: UiLang;
  activeTab: number;
  onSelectTab: (idx: number) => void;
}

const TABS = [
  { key: 'tab_verse', Icon: BookOpen },
  { key: 'tab_background', Icon: Image },
  { key: 'tab_style', Icon: Palette },
  { key: 'tab_audio', Icon: Volume2 },
] as const;

export function BottomNav({ uiLang, activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Steps"
      className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4 px-2 py-1.5">
        {TABS.map(({ key, Icon }, idx) => {
          const active = idx === activeTab;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(idx)}
              aria-current={active ? 'step' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 transition ${
                active
                  ? 'bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate text-[11px] font-bold">
                {idx + 1}. {t(uiLang, key)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
