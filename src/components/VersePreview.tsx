import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { renderVerseCardToCanvas } from '../services/cardRenderer';
import { t } from '../services/i18n';
import {
  ASPECT_RATIOS,
  type ContrastReport,
  type UiLang,
  type VerseCardRenderConfig,
} from '../types/verse';

interface VersePreviewProps {
  uiLang: UiLang;
  config: VerseCardRenderConfig;
  contrastReport: ContrastReport;
  yOffset: number;
  onChangeYOffset: (next: number) => void;
  onOpenVisionSimulator: () => void;
}

export function VersePreview({
  uiLang,
  config,
  contrastReport,
  yOffset,
  onChangeYOffset,
  onOpenVisionSimulator,
}: VersePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ pointerY: number; startOffset: number } | null>(
    null,
  );
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (collapsed) return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      void renderVerseCardToCanvas(canvas, config, 720);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [config, collapsed]);

  const ratioSpec = ASPECT_RATIOS[config.aspectRatio];
  const canReset = yOffset !== 0;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { pointerY: e.clientY, startOffset: yOffset };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dy = e.clientY - dragStartRef.current.pointerY;
    const raw = Math.max(
      -400,
      Math.min(400, dragStartRef.current.startOffset + dy * 1.4),
    );
    const snapped = Math.abs(raw) < 6 ? 0 : Math.round(raw);
    onChangeYOffset(snapped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onChangeYOffset(Math.max(-400, yOffset - 20));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onChangeYOffset(Math.min(400, yOffset + 20));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChangeYOffset(0);
    }
  };

  const statusToneClass = contrastReport.passesAAA || contrastReport.passesAA
    ? 'border border-[var(--status-pass-border)] bg-[var(--status-pass-bg)] text-[var(--status-pass-text)]'
    : 'border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]';

  const statusLabel = contrastReport.passesAAA
    ? t(uiLang, 'contrast_aaa_pass')
    : contrastReport.passesAA
      ? t(uiLang, 'contrast_aa_pass')
      : t(uiLang, 'contrast_aa_fail');

  return (
    <section
      aria-label={t(uiLang, 'preview_card_title')}
      className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-sm sm:p-4"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {t(uiLang, 'preview_card_title')} ({config.aspectRatio})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenVisionSimulator}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] transition hover:opacity-90"
          >
            <Eye className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>{t(uiLang, 'vision_sim_button')}</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            aria-label={
              collapsed
                ? t(uiLang, 'expand_preview_tooltip')
                : t(uiLang, 'collapse_preview_tooltip')
            }
            className="flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] lg:hidden"
          >
            {collapsed ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          <div className="flex justify-center">
            <div
              role="slider"
              tabIndex={0}
              aria-label={t(uiLang, 'text_position_label')}
              aria-valuemin={-400}
              aria-valuemax={400}
              aria-valuenow={yOffset}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onDoubleClick={() => onChangeYOffset(0)}
              onKeyDown={handleKeyDown}
              style={{
                aspectRatio: `${ratioSpec.exportWidth} / ${ratioSpec.exportHeight}`,
              }}
              className="relative max-h-[360px] w-auto max-w-full cursor-grab touch-none select-none overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-md active:cursor-grabbing lg:max-h-[440px]"
            >
              <canvas
                ref={canvasRef}
                aria-label={`${config.verseText || config.versePlaceholder} — ${
                  config.reference || config.refPlaceholder
                }`}
                className="block h-full w-full object-contain"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusToneClass}`}
            >
              {contrastReport.passesAA ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              <span>
                {contrastReport.effectiveRatio.toFixed(1)}:1 · {statusLabel}
              </span>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeYOffset(Math.max(-400, yOffset - 25))}
                aria-label={t(uiLang, 'move_text_up_tooltip')}
                title={t(uiLang, 'move_text_up_tooltip')}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeYOffset(Math.min(400, yOffset + 25))}
                aria-label={t(uiLang, 'move_text_down_tooltip')}
                title={t(uiLang, 'move_text_down_tooltip')}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              {canReset && (
                <button
                  type="button"
                  onClick={() => onChangeYOffset(0)}
                  aria-label={t(uiLang, 'reset_position_btn')}
                  title={t(uiLang, 'reset_position_btn')}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-medium text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t(uiLang, 'center_btn')}</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
