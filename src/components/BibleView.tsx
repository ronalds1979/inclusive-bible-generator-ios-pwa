import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  Languages,
  Loader2,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getBookNameByNumber,
  getCanonicalBooks,
  getChapterCountForBook,
} from '../data/books';
import {
  BUILTIN_VERSIONS,
  downloadBookOffline,
  fetchChapter,
  searchVerses,
} from '../services/bibleApi';
import {
  HIGHLIGHT_COLORS,
  highlightKey,
  loadHighlights,
  saveHighlights,
  setRangeHighlight,
  type HighlightColor,
} from '../services/highlightStore';
import { t } from '../services/i18n';
import { copyTextToClipboard } from '../services/shareService';
import type { BibleLang, BibleSearchResult, UiLang } from '../types/verse';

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
  onNotify?: (msg: string) => void;
}

const SWATCH_META: Record<
  HighlightColor,
  { bgHex: string; borderHex: string; labelKey: string; cls: string }
> = {
  yellow: {
    bgHex: '#FACC15',
    borderHex: '#A16207',
    labelKey: 'highlight_yellow',
    cls: 'verse-hl-yellow',
  },
  green: {
    bgHex: '#4ADE80',
    borderHex: '#15803D',
    labelKey: 'highlight_green',
    cls: 'verse-hl-green',
  },
  pink: {
    bgHex: '#F472B6',
    borderHex: '#BE185D',
    labelKey: 'highlight_pink',
    cls: 'verse-hl-pink',
  },
  blue: {
    bgHex: '#60A5FA',
    borderHex: '#1D4ED8',
    labelKey: 'highlight_blue',
    cls: 'verse-hl-blue',
  },
};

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
  onNotify,
}: BibleViewProps) {
  const [verses, setVerses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [fontSizePx, setFontSizePx] = useState(19);
  const [rangeStart, setRangeStart] = useState<number | null>(null);
  const [rangeEnd, setRangeEnd] = useState<number | null>(null);
  const [highlights, setHighlights] = useState<Record<string, HighlightColor>>(
    () => loadHighlights(),
  );
  const [copiedSelection, setCopiedSelection] = useState(false);

  const [downloadProgress, setDownloadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [bookSaved, setBookSaved] = useState(false);

  // Topic search state
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [topicQuery, setTopicQuery] = useState('');
  const [topicResults, setTopicResults] = useState<BibleSearchResult[]>([]);
  const [topicSearching, setTopicSearching] = useState(false);
  const [topicOffline, setTopicOffline] = useState(false);

  const pendingJumpVerseRef = useRef<number | null>(null);

  const books = getCanonicalBooks(bibleLang);
  const versions = BUILTIN_VERSIONS[bibleLang] ?? BUILTIN_VERSIONS.en;
  const bookName = getBookNameByNumber(bookNr, bibleLang) ?? books[0];
  const totalChapters = getChapterCountForBook(bookName, bibleLang);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const jumpVerse = pendingJumpVerseRef.current;
    pendingJumpVerseRef.current = null;
    if (jumpVerse === null) {
      setRangeStart(null);
      setRangeEnd(null);
    }

    void fetchChapter(versionId, bookNr, chapter, bibleLang).then((res) => {
      if (!active) return;
      setVerses(res?.verses ?? {});
      setLoading(false);
      onCacheUpdated();
      if (jumpVerse !== null) {
        setRangeStart(jumpVerse);
        setRangeEnd(jumpVerse);
        requestAnimationFrame(() => {
          const el = document.querySelector(`[data-verse="${jumpVerse}"]`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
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

  const getSelectedText = (): string => {
    if (rangeStart === null) return '';
    const end = rangeEnd ?? rangeStart;
    const parts: string[] = [];
    for (let v = rangeStart; v <= end; v++) {
      if (verses[v]) parts.push(verses[v]);
    }
    return parts.join(' ').trim();
  };

  const handleShareCard = () => {
    if (rangeStart === null) return;
    const text = getSelectedText();
    if (!text) return;
    onShareSelection({
      bookNr,
      chapter,
      startVerse: rangeStart,
      endVerse: rangeEnd ?? rangeStart,
      text,
      reference: selectedRef,
    });
  };

  const handleCopyVerses = async () => {
    const text = getSelectedText();
    if (!text) return;
    const formatted = `"${text}" — ${selectedRef}`;
    const ok = await copyTextToClipboard(formatted);
    if (ok) {
      setCopiedSelection(true);
      onNotify?.(t(uiLang, 'verses_copied_toast'));
      window.setTimeout(() => setCopiedSelection(false), 2000);
    }
  };

  const handleShareVersesText = async () => {
    const text = getSelectedText();
    if (!text) return;
    const formatted = `"${text}" — ${selectedRef}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: selectedRef,
          text: formatted,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    const ok = await copyTextToClipboard(formatted);
    if (ok) {
      onNotify?.(t(uiLang, 'verses_copied_toast'));
    }
  };

  // Determine whether every verse in the active selection shares the same highlight color
  const activeSelectionHighlight: HighlightColor | null = (() => {
    if (rangeStart === null) return null;
    const end = rangeEnd ?? rangeStart;
    const first = highlights[highlightKey(bookNr, chapter, rangeStart)] ?? null;
    if (!first) return null;
    for (let v = rangeStart + 1; v <= end; v++) {
      if (highlights[highlightKey(bookNr, chapter, v)] !== first) return null;
    }
    return first;
  })();

  const hasAnyHighlightInSelection: boolean = (() => {
    if (rangeStart === null) return false;
    const end = rangeEnd ?? rangeStart;
    for (let v = rangeStart; v <= end; v++) {
      if (highlights[highlightKey(bookNr, chapter, v)]) return true;
    }
    return false;
  })();

  const handleApplyHighlight = (color: HighlightColor | null) => {
    if (rangeStart === null) return;
    const nextColor =
      color !== null && activeSelectionHighlight === color ? null : color;
    const updated = setRangeHighlight(
      highlights,
      bookNr,
      chapter,
      rangeStart,
      rangeEnd ?? rangeStart,
      nextColor,
    );
    setHighlights(updated);
    saveHighlights(updated);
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

  const handleTopicSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? topicQuery).trim();
    if (q.length < 2) return;
    setTopicQuery(q);
    setTopicSearching(true);
    const res = await searchVerses({ query: q, versionId, lang: bibleLang });
    setTopicResults(res.results);
    setTopicOffline(res.fromOfflineCache);
    setTopicSearching(false);
  };

  const quickThemes = [
    t(uiLang, 'verse_search_theme_peace'),
    t(uiLang, 'verse_search_theme_hope'),
    t(uiLang, 'verse_search_theme_love'),
    t(uiLang, 'verse_search_theme_strength'),
    t(uiLang, 'verse_search_theme_faith'),
  ];

  const BIBLE_LANG_ORDER: readonly BibleLang[] = ['pt', 'en', 'es'];
  const cycleBibleLang = () => {
    const idx = BIBLE_LANG_ORDER.indexOf(bibleLang);
    onChangeBibleLang(BIBLE_LANG_ORDER[(idx + 1) % BIBLE_LANG_ORDER.length]);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-3 pb-28">
      {/* Reader Controls Card — Strictly 2 Rows */}
      <div className="space-y-2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-sm">
        {/* Row 1: Language Icon + Search Topic + Offline Save + Font Size (A- / A+) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleBibleLang}
            title={`${t(uiLang, 'bible_lang_label')} ${bibleLang.toUpperCase()}`}
            aria-label={`${t(uiLang, 'bible_lang_label')} ${bibleLang.toUpperCase()}`}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-bold text-[var(--text-primary)]"
          >
            <Languages className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>{bibleLang.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={() => setTopicModalOpen(true)}
            className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-bold text-[var(--text-primary)]"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
            <span className="truncate">{t(uiLang, 'verse_search_btn')}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBook}
            disabled={Boolean(downloadProgress)}
            title={
              downloadProgress
                ? t(uiLang, 'downloading_book', {
                    done: downloadProgress.done,
                    total: downloadProgress.total,
                  })
                : bookSaved
                  ? t(uiLang, 'book_saved_offline')
                  : t(uiLang, 'download_book_offline')
            }
            aria-label={
              bookSaved
                ? t(uiLang, 'book_saved_offline')
                : t(uiLang, 'download_book_offline')
            }
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-bold text-[var(--accent-primary)]"
          >
            {downloadProgress ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>
                  {downloadProgress.done}/{downloadProgress.total}
                </span>
              </>
            ) : bookSaved ? (
              <Check className="h-4 w-4 text-[var(--status-pass-text)]" />
            ) : (
              <Download className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setFontSizePx((s) => Math.max(14, s - 2))}
            aria-label={t(uiLang, 'decrease_font_size_tooltip')}
            className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-bold sm:w-9"
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => setFontSizePx((s) => Math.min(30, s + 2))}
            aria-label={t(uiLang, 'increase_font_size_tooltip')}
            className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm font-bold sm:w-9"
          >
            A+
          </button>
        </div>

        {/* Row 2: Prev + Version + Book + Chapter + Next */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={chapter <= 1}
            onClick={() => onChangeBookChapter(bookNr, Math.max(1, chapter - 1))}
            aria-label={t(uiLang, 'prev_chapter')}
            title={t(uiLang, 'prev_chapter')}
            className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <select
            value={versionId}
            onChange={(e) => onChangeVersion(e.target.value)}
            aria-label={t(uiLang, 'bible_version_label')}
            className="h-9 w-[26%] min-w-0 truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <select
            value={bookNr}
            onChange={(e) => onChangeBookChapter(Number(e.target.value), 1)}
            aria-label={t(uiLang, 'book_label')}
            className="h-9 min-w-0 flex-1 truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-bold text-[var(--text-primary)] sm:text-sm"
          >
            {books.map((b, idx) => (
              <option key={b} value={idx + 1}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={chapter}
            onChange={(e) =>
              onChangeBookChapter(bookNr, Number(e.target.value))
            }
            aria-label={t(uiLang, 'chapter_label')}
            className="h-9 w-14 shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1 text-center text-xs font-bold text-[var(--text-primary)] sm:text-sm"
          >
            {Array.from({ length: totalChapters }, (_, i) => i + 1).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={chapter >= totalChapters}
            onClick={() =>
              onChangeBookChapter(bookNr, Math.min(totalChapters, chapter + 1))
            }
            aria-label={t(uiLang, 'next_chapter')}
            title={t(uiLang, 'next_chapter')}
            className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Chapter Verses Surface */}
      <div
        aria-description={t(uiLang, 'tap_verse_to_use')}
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm sm:p-6"
      >
        <h2 className="mb-3 border-b border-[var(--border-subtle)] pb-2.5 text-lg font-bold text-[var(--text-primary)]">
          {bookName} {chapter}
        </h2>

        <div
          className="bible-reader-text space-y-2"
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
              const hlColor = highlights[highlightKey(bookNr, chapter, vNum)];
              const hlClass = hlColor ? SWATCH_META[hlColor].cls : '';
              return (
                <button
                  key={vNum}
                  type="button"
                  data-verse={vNum}
                  onClick={() => handleTapVerse(vNum)}
                  className={`block w-full rounded-2xl px-3.5 py-2 text-left transition ${hlClass} ${
                    selected
                      ? 'bg-[var(--accent-primary)]/14 ring-2 ring-[var(--accent-primary)]'
                      : hlClass
                        ? 'hover:brightness-95'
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

        {/* Quiet bottom chapter navigation */}
        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
          <button
            type="button"
            disabled={chapter <= 1}
            onClick={() => onChangeBookChapter(bookNr, Math.max(1, chapter - 1))}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>{t(uiLang, 'prev_chapter')}</span>
          </button>
          <button
            type="button"
            disabled={chapter >= totalChapters}
            onClick={() =>
              onChangeBookChapter(bookNr, Math.min(totalChapters, chapter + 1))
            }
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold disabled:opacity-40"
          >
            <span>{t(uiLang, 'next_chapter')}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Topic / Keyword Search Modal */}
      {topicModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(uiLang, 'verse_search_title')}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 sm:items-center"
          onClick={() => setTopicModalOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {t(uiLang, 'verse_search_title')}
              </h3>
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                aria-label={t(uiLang, 'close_btn')}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleTopicSearch();
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="search"
                autoFocus
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder={t(uiLang, 'verse_search_hint')}
                className="min-h-[42px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              />
              <button
                type="submit"
                disabled={topicSearching || topicQuery.trim().length < 2}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-text)] disabled:opacity-50"
              >
                {topicSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span>{t(uiLang, 'verse_search_submit')}</span>
              </button>
            </form>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {quickThemes.map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => void handleTopicSearch(theme)}
                  className="min-h-[32px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold text-[var(--text-primary)]"
                >
                  {theme}
                </button>
              ))}
            </div>

            {topicOffline && (
              <p className="mt-2 rounded-xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-warn-text)]">
                {t(uiLang, 'offline_search_hint')}
              </p>
            )}

            <div className="mt-3 flex-1 space-y-2 overflow-y-auto">
              {topicSearching ? (
                <div className="flex items-center justify-center py-10 text-xs text-[var(--text-secondary)]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span>{t(uiLang, 'searching_verses_semantics')}</span>
                </div>
              ) : topicResults.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  {topicQuery.trim().length >= 2
                    ? t(uiLang, 'verse_search_empty')
                    : t(uiLang, 'verse_search_prompt')}
                </p>
              ) : (
                topicResults.map((res) => (
                  <button
                    key={`${res.bookNumber}-${res.chapter}-${res.verse}`}
                    type="button"
                    onClick={() => {
                      if (
                        res.bookNumber === bookNr &&
                        res.chapter === chapter
                      ) {
                        setRangeStart(res.verse);
                        setRangeEnd(res.verse);
                        requestAnimationFrame(() => {
                          const el = document.querySelector(
                            `[data-verse="${res.verse}"]`,
                          );
                          el?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'center',
                          });
                        });
                      } else {
                        pendingJumpVerseRef.current = res.verse;
                        onChangeBookChapter(res.bookNumber, res.chapter);
                      }
                      setTopicModalOpen(false);
                    }}
                    className="block w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left transition hover:border-[var(--accent-primary)]"
                  >
                    <p className="text-xs font-bold text-[var(--accent-primary)]">
                      {res.reference}
                    </p>
                    <p className="mt-1 text-sm leading-snug text-[var(--text-primary)]">
                      {res.text}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Selection Action Bar: Highlight Colors + Copy / Share / Card */}
      {rangeStart !== null && (
        <div className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 shadow-xl sm:px-4">
          <div className="mx-auto max-w-3xl space-y-2">
            {/* Row 1: Reference + 4 Highlight Color Swatches + Clear */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRangeStart(null);
                    setRangeEnd(null);
                  }}
                  aria-label={t(uiLang, 'clear_btn')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                >
                  <X className="h-4 w-4" />
                </button>
                <span className="truncate text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  {selectedRef}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {HIGHLIGHT_COLORS.map((color) => {
                  const meta = SWATCH_META[color];
                  const active = activeSelectionHighlight === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleApplyHighlight(color)}
                      aria-label={t(uiLang, meta.labelKey)}
                      aria-pressed={active}
                      title={t(uiLang, meta.labelKey)}
                      style={{
                        backgroundColor: meta.bgHex,
                        borderColor: meta.borderHex,
                      }}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        active
                          ? 'scale-110 ring-2 ring-[var(--accent-primary)] ring-offset-1'
                          : 'hover:scale-105'
                      }`}
                    />
                  );
                })}
                {hasAnyHighlightInSelection && (
                  <button
                    type="button"
                    onClick={() => handleApplyHighlight(null)}
                    aria-label={t(uiLang, 'remove_highlight_btn')}
                    title={t(uiLang, 'remove_highlight_btn')}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  >
                    <Eraser className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Copy / Share Text / Share in Card */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => void handleCopyVerses()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-bold text-[var(--text-primary)]"
              >
                {copiedSelection ? (
                  <Check className="h-3.5 w-3.5 text-[var(--status-pass-text)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                )}
                <span>
                  {copiedSelection
                    ? t(uiLang, 'copied_btn')
                    : t(uiLang, 'copy_verses_btn')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleShareVersesText()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs font-bold text-[var(--text-primary)]"
              >
                <Share2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>{t(uiLang, 'share_verses_text_btn')}</span>
              </button>

              <button
                type="button"
                onClick={handleShareCard}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-2 text-xs font-bold text-[var(--accent-text)]"
              >
                <span>{t(uiLang, 'share_card_short_btn')}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
