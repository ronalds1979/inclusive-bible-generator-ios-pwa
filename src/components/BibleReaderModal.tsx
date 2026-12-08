import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getBookNameByNumber,
  getChapterCountForBook,
} from '../data/books';
import {
  downloadBookOffline,
  fetchChapter,
} from '../services/bibleApi';
import { t } from '../services/i18n';
import type { BibleLang, UiLang } from '../types/verse';

interface BibleReaderModalProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  bibleLang: BibleLang;
  versionId: string;
  bookNr: number;
  initialChapter: number;
  onSelectPassage: (params: {
    bookNr: number;
    chapter: number;
    startVerse: number;
    endVerse: number;
    text: string;
    reference: string;
  }) => void;
  onCacheUpdated: () => void;
}

export function BibleReaderModal({
  open,
  onClose,
  uiLang,
  bibleLang,
  versionId,
  bookNr,
  initialChapter,
  onSelectPassage,
  onCacheUpdated,
}: BibleReaderModalProps) {
  const [chapter, setChapter] = useState(initialChapter);
  const [verses, setVerses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [fontSizePx, setFontSizePx] = useState(18);
  const [rangeStart, setRangeStart] = useState<number | null>(null);
  const [rangeEnd, setRangeEnd] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [bookSaved, setBookSaved] = useState(false);

  const bookName = getBookNameByNumber(bookNr, bibleLang) ?? 'Bible';
  const totalChapters = getChapterCountForBook(bookName, bibleLang);

  useEffect(() => {
    if (open) {
      setChapter(initialChapter);
      setRangeStart(null);
      setRangeEnd(null);
      setBookSaved(false);
    }
  }, [open, initialChapter, bookNr]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setRangeStart(null);
    setRangeEnd(null);
    void fetchChapter(versionId, bookNr, chapter, bibleLang).then((res) => {
      if (!active) return;
      setVerses(res?.verses ?? {});
      setLoading(false);
      onCacheUpdated();
    });
    return () => {
      active = false;
    };
  }, [open, versionId, bookNr, chapter, bibleLang, onCacheUpdated]);

  if (!open) return null;

  const verseNums = Object.keys(verses)
    .map(Number)
    .filter((n) => Number.isInteger(n))
    .sort((a, b) => a - b);

  const handleTapVerse = (vNum: number) => {
    if (rangeStart === null || (rangeStart !== null && rangeEnd !== null && rangeEnd !== rangeStart)) {
      setRangeStart(vNum);
      setRangeEnd(vNum);
      return;
    }
    if (vNum < rangeStart) {
      setRangeEnd(rangeStart);
      setRangeStart(vNum);
    } else {
      setRangeEnd(vNum);
    }
  };

  const selectedRef =
    rangeStart !== null
      ? rangeEnd && rangeEnd !== rangeStart
        ? `${bookName} ${chapter}:${rangeStart}-${rangeEnd}`
        : `${bookName} ${chapter}:${rangeStart}`
      : '';

  const handleApplySelection = () => {
    if (rangeStart === null) return;
    const end = rangeEnd ?? rangeStart;
    const parts: string[] = [];
    for (let v = rangeStart; v <= end; v++) {
      if (verses[v]) parts.push(verses[v]);
    }
    const text = parts.join(' ').trim();
    if (!text) return;
    onSelectPassage({
      bookNr,
      chapter,
      startVerse: rangeStart,
      endVerse: end,
      text,
      reference: selectedRef,
    });
    onClose();
  };

  const handleDownloadBook = async () => {
    if (downloadProgress) return;
    setBookSaved(false);
    setDownloadProgress({ done: 0, total: totalChapters });
    await downloadBookOffline(versionId, bookNr, bibleLang, (done, total) => {
      setDownloadProgress({ done, total });
    });
    setDownloadProgress(null);
    setBookSaved(true);
    onCacheUpdated();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${t(uiLang, 'read_bible_title')} — ${bookName} ${chapter}`}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-page)]"
    >
      {/* Top Bar */}
      <div className="header-safe-top border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pb-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 pt-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <BookOpen className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[var(--text-primary)]">
                {bookName} {chapter}
              </h2>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {t(uiLang, 'tap_verse_to_use')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.max(14, s - 2))}
              aria-label="Decrease reading font size"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-bold"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.min(28, s + 2))}
              aria-label="Increase reading font size"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm font-bold"
            >
              A+
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(uiLang, 'close_btn')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Chapter controls + Offline book download */}
        <div className="mx-auto mt-2.5 flex max-w-3xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={chapter <= 1}
              onClick={() => setChapter((c) => Math.max(1, c - 1))}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t(uiLang, 'prev_chapter')}</span>
            </button>
            <button
              type="button"
              disabled={chapter >= totalChapters}
              onClick={() =>
                setChapter((c) => Math.min(totalChapters, c + 1))
              }
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold disabled:opacity-40"
            >
              <span>{t(uiLang, 'next_chapter')}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadBook}
            disabled={Boolean(downloadProgress)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold text-[var(--accent-primary)]"
          >
            {downloadProgress ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>
                  {t(uiLang, 'downloading_book', {
                    done: downloadProgress.done,
                    total: downloadProgress.total,
                  })}
                </span>
              </>
            ) : bookSaved ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{t(uiLang, 'book_saved_offline')}</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>{t(uiLang, 'download_book_offline')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Chapter Verses Body */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div
          className="mx-auto max-w-3xl space-y-2.5"
          style={{
            fontFamily: "'Lora', Georgia, serif",
            fontSize: `${fontSizePx}px`,
            lineHeight: 1.65,
          }}
        >
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-[var(--text-secondary)]">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              <span>{t(uiLang, 'fetching_verse_text')}</span>
            </div>
          ) : verseNums.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--text-secondary)]">
              {t(uiLang, 'verse_not_found_error')}
            </p>
          ) : (
            verseNums.map((vNum) => {
              const selected =
                rangeStart !== null &&
                vNum >= rangeStart &&
                vNum <= (rangeEnd ?? rangeStart);
              return (
                <button
                  key={vNum}
                  type="button"
                  onClick={() => handleTapVerse(vNum)}
                  className={`block w-full rounded-2xl px-3.5 py-2.5 text-left transition ${
                    selected
                      ? 'bg-[var(--accent-primary)]/15 ring-2 ring-[var(--accent-primary)]'
                      : 'hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span className="mr-2 inline-block align-baseline text-xs font-bold text-[var(--accent-primary)]">
                    {vNum}
                  </span>
                  <span className="text-[var(--text-primary)]">
                    {verses[vNum]}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom selection bar */}
      {rangeStart !== null && (
        <div className="pb-safe border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-lg">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <span className="truncate text-sm font-bold text-[var(--text-primary)]">
              {t(uiLang, 'selected_range_label', { ref: selectedRef })}
            </span>
            <button
              type="button"
              onClick={handleApplySelection}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-text)]"
            >
              <Check className="h-4 w-4" />
              <span>{t(uiLang, 'use_selected_verses')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
