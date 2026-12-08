import {
  ArrowRight,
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
  getCanonicalBooks,
  getChapterCountForBook,
} from '../data/books';
import {
  BUILTIN_VERSIONS,
  downloadBookOffline,
  fetchChapter,
} from '../services/bibleApi';
import { t } from '../services/i18n';
import type { BibleLang, UiLang } from '../types/verse';

interface BibleViewProps {
  uiLang: UiLang;
  bibleLang: BibleLang;
  onChangeBibleLang: (lang: BibleLang) => void;
  versionId: string;
  onChangeVersion: (id: string) => void;
  bookNr: number;
  chapter: number;
  onChangeBookChapter: (bookNr: number, chapter: number) => void;
  onShareSelection: (params: {
    bookNr: number;
    chapter: number;
    startVerse: number;
    endVerse: number;
    text: string;
    reference: string;
  }) => void;
  onCacheUpdated: () => void;
}

export function BibleView({
  uiLang,
  bibleLang,
  onChangeBibleLang,
  versionId,
  onChangeVersion,
  bookNr,
  chapter,
  onChangeBookChapter,
  onShareSelection,
  onCacheUpdated,
}: BibleViewProps) {
  const [verses, setVerses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [fontSizePx, setFontSizePx] = useState(19);
  const [rangeStart, setRangeStart] = useState<number | null>(null);
  const [rangeEnd, setRangeEnd] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [bookSaved, setBookSaved] = useState(false);

  const books = getCanonicalBooks(bibleLang);
  const versions = BUILTIN_VERSIONS[bibleLang] ?? BUILTIN_VERSIONS.en;
  const bookName = getBookNameByNumber(bookNr, bibleLang) ?? books[0];
  const totalChapters = getChapterCountForBook(bookName, bibleLang);

  useEffect(() => {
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
  }, [versionId, bookNr, chapter, bibleLang, onCacheUpdated]);

  useEffect(() => {
    setBookSaved(false);
  }, [bookNr, versionId]);

  const verseNums = Object.keys(verses)
    .map(Number)
    .filter((n) => Number.isInteger(n))
    .sort((a, b) => a - b);

  const handleTapVerse = (vNum: number) => {
    if (
      rangeStart === null ||
      (rangeStart !== null && rangeEnd !== null && rangeEnd !== rangeStart)
    ) {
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

  const handleShareSelected = () => {
    if (rangeStart === null) return;
    const end = rangeEnd ?? rangeStart;
    const parts: string[] = [];
    for (let v = rangeStart; v <= end; v++) {
      if (verses[v]) parts.push(verses[v]);
    }
    const text = parts.join(' ').trim();
    if (!text) return;
    onShareSelection({
      bookNr,
      chapter,
      startVerse: rangeStart,
      endVerse: end,
      text,
      reference: selectedRef,
    });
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
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Reader Controls Card */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        {/* Language & Version Row */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
            {(['pt', 'en', 'es'] as const).map((code) => {
              const active = bibleLang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeBibleLang(code)}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {code === 'pt' ? 'PT-BR' : code === 'es' ? 'ES-ES' : 'EN-US'}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.max(14, s - 2))}
              aria-label={t(uiLang, 'decrease_font_size_tooltip')}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-bold"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.min(30, s + 2))}
              aria-label={t(uiLang, 'increase_font_size_tooltip')}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm font-bold"
            >
              A+
            </button>
          </div>
        </div>

        {/* Version + Book + Chapter Selectors */}
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-12 sm:col-span-5">
            <select
              value={versionId}
              onChange={(e) => onChangeVersion(e.target.value)}
              aria-label={t(uiLang, 'bible_version_label')}
              className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-8 sm:col-span-4">
            <select
              value={bookNr}
              onChange={(e) => onChangeBookChapter(Number(e.target.value), 1)}
              aria-label={t(uiLang, 'book_label')}
              className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-sm font-bold text-[var(--text-primary)]"
            >
              {books.map((b, idx) => (
                <option key={b} value={idx + 1}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-4 sm:col-span-3">
            <select
              value={chapter}
              onChange={(e) =>
                onChangeBookChapter(bookNr, Number(e.target.value))
              }
              aria-label={t(uiLang, 'chapter_label')}
              className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-sm font-bold text-[var(--text-primary)]"
            >
              {Array.from({ length: totalChapters }, (_, i) => i + 1).map((c) => (
                <option key={c} value={c}>
                  {t(uiLang, 'chapter_label')} {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chapter Nav + Offline Book Save */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={chapter <= 1}
              onClick={() =>
                onChangeBookChapter(bookNr, Math.max(1, chapter - 1))
              }
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t(uiLang, 'prev_chapter')}</span>
            </button>
            <button
              type="button"
              disabled={chapter >= totalChapters}
              onClick={() =>
                onChangeBookChapter(
                  bookNr,
                  Math.min(totalChapters, chapter + 1),
                )
              }
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold disabled:opacity-40"
            >
              <span>{t(uiLang, 'next_chapter')}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadBook}
            disabled={Boolean(downloadProgress)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold text-[var(--accent-primary)]"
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

      {/* Chapter Verses Surface */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {bookName} {chapter}
            </h2>
          </div>
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            {t(uiLang, 'tap_verse_to_use')}
          </span>
        </div>

        <div
          className="space-y-2"
          style={{
            fontFamily: "'Lora', Georgia, serif",
            fontSize: `${fontSizePx}px`,
            lineHeight: 1.68,
          }}
        >
          {loading ? (
            <div className="flex items-center justify-center py-14 text-sm text-[var(--text-secondary)]">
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
                  className={`block w-full rounded-2xl px-3.5 py-2 text-left transition ${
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

      {/* Bottom Floating Selection Bar */}
      {rangeStart !== null && (
        <div className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-xl">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRangeStart(null);
                  setRangeEnd(null);
                }}
                aria-label={t(uiLang, 'clear_btn')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
              <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                {selectedRef}
              </span>
            </div>
            <button
              type="button"
              onClick={handleShareSelected}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-text)]"
            >
              <span>{t(uiLang, 'share_selected_in_card')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
