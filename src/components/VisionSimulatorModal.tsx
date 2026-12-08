import { Eye, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { renderVerseCardToCanvas } from '../services/cardRenderer';
import { VISION_COLOR_MATRICES } from '../services/contrast';
import { t } from '../services/i18n';
import {
  ASPECT_RATIOS,
  type UiLang,
  type VerseCardRenderConfig,
  type VisionSimMode,
} from '../types/verse';

interface VisionSimulatorModalProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  config: VerseCardRenderConfig;
}

const MODES: Array<{ mode: VisionSimMode; localeKey: string }> = [
  { mode: 'normal', localeKey: 'vision_sim_normal' },
  { mode: 'protanopia', localeKey: 'vision_sim_protanopia' },
  { mode: 'deuteranopia', localeKey: 'vision_sim_deuteranopia' },
  { mode: 'tritanopia', localeKey: 'vision_sim_tritanopia' },
  { mode: 'grayscale', localeKey: 'vision_sim_grayscale' },
  { mode: 'lowVisionBlur', localeKey: 'vision_sim_low_vision' },
];

export function VisionSimulatorModal({
  open,
  onClose,
  uiLang,
  config,
}: VisionSimulatorModalProps) {
  const [selectedMode, setSelectedMode] = useState<VisionSimMode>('normal');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      if (canvasRef.current) {
        void renderVerseCardToCanvas(canvasRef.current, config, 720);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [open, config]);

  if (!open) return null;

  const matrix = VISION_COLOR_MATRICES[selectedMode];
  const filterId = `cvd-filter-${selectedMode}`;
  const canvasFilter =
    selectedMode === 'lowVisionBlur'
      ? 'blur(2.2px)'
      : matrix
        ? `url(#${filterId})`
        : 'none';
  const spec = ASPECT_RATIOS[config.aspectRatio];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(uiLang, 'vision_sim_dialog_title')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
    >
      {/* Inline SVG color-matrix filter matching Protanopia/Deuteranopia/Tritanopia/Grayscale specs */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          {matrix && (
            <filter id={filterId}>
              <feColorMatrix
                type="matrix"
                values={matrix.join(' ')}
              />
            </filter>
          )}
        </defs>
      </svg>

      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)]">
              <Eye className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {t(uiLang, 'vision_sim_dialog_title')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {t(uiLang, 'vision_sim_dialog_subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(uiLang, 'close_btn')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {MODES.map(({ mode, localeKey }) => {
            const active = mode === selectedMode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setSelectedMode(mode)}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                }`}
              >
                {t(uiLang, localeKey)}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex justify-center rounded-2xl bg-black/5 p-3 dark:bg-white/5">
          <div
            style={{
              aspectRatio: `${spec.exportWidth} / ${spec.exportHeight}`,
            }}
            className="max-h-[420px] w-auto max-w-full overflow-hidden rounded-2xl shadow-lg"
          >
            <canvas
              ref={canvasRef}
              style={{ filter: canvasFilter }}
              className="block h-full w-full object-contain transition-[filter] duration-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
