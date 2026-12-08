import {
  BookOpen,
  Grid2x2,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  getBookNameByNumber,
  getCanonicalBooks,
  getChapterCountForBook,
  getVerseCountForChapter,
  stripDiacritics,
} from '../../data/books';
import {
  BUILTIN_VERSIONS,
  MAX_PASSAGE_CHARS,
  searchVerses,
} from '../../services/bibleApi';
import { t } from '../../services/i18n';
import type {
  BibleLang,
  BibleSearchResult,
  UiLang,
} from '../../types/verse';

interface VerseTabProps {
  uiLang: UiLang;
  bibleLang: BibleLang;
  onChangeBibleLang: (lang: BibleLang) => void;
  versionId: string;
  onChangeVersion: (id: string) => void;
  bookNr: number;
  chapter: number;
  startVerse: number;
  endVerse: number | null;
  onSelectPicker: (params: {
    bookNr: number;
    chapter: number;
    startVerse: number;
    endVerse: number | null;
    autoFetch?: boolean;
  }) => void;
  verseText: string;
  onChangeVerseText: (val: string) => void;
  reference: string;
  onChangeReference: (val: string) => void;
  isFetching: boolean;
  onFetchVerse: () => void;
  onFetchVotd: () => void;
  onOpenReader: () => void;
  onSelectSearchResult: (res: BibleSearchResult) => void;
}

export function VerseTab({
  uiLang,
  bibleLang,
  onChangeBibleLang,
  versionId,
  onChangeVersion,
  bookNr,
  chapter,
  startVerse,
  endVerse,
  onSelectPicker,
  verseText,
  onChangeVerseText,
  reference,
  onChangeReference,
  isFetching,
  onFetchVerse,
  onFetchVotd,
  onOpenReader,
  onSelectSearchResult,
}: VerseTabProps) {
  const [bookSearchOpen, setBookSearchOpen] = useState(false);
  const [bookQuery, setBookQuery] = useState('');
  const [bookTestament, setBookTestament] = useState<'all' | 'ot' | 'nt'>('all');

  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpMode, setQuickJumpMode] = useState<'chapter' | 'verse'>('chapter');

  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [topicQuery, setTopicQuery] = useState('');
  const [topicResults, setTopicResults] = useState<BibleSearchResult[]>([]);
  const [topicSearching, setTopicSearching] = useState(false);
  const [topicOffline, setTopicOffline] = useState(false);

  const books = getCanonicalBooks(bibleLang);
  const currentBookName = getBookNameByNumber(bookNr, bibleLang) ?? books[0];
  const chapterCount = getChapterCountForBook(currentBookName, bibleLang);
  const verseCount = getVerseCountForChapter(
    currentBookName,
    chapter,
    bibleLang,
  );
  const versions = BUILTIN_VERSIONS[bibleLang] ?? BUILTIN_VERSIONS.en;

  const filteredBooks = books
    .map((name, idx) => ({ name, num: idx + 1 }))
    .filter(({ num, name }) => {
      if (bookTestament === 'ot' && num > 39) return false;
      if (bookTestament === 'nt' && num < 40) return false;
      if (!bookQuery.trim()) return true;
      return stripDiacritics(name).includes(stripDiacritics(bookQuery));
    });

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

  return (
    <div className="space-y-4">
      {/* Language & Bible Version */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {t(uiLang, 'bible_lang_label')}
          </span>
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
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
            {t(uiLang, 'bible_version_label')}
          </span>
          <select
            value={versionId}
            onChange={(e) => onChangeVersion(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm font-medium text-[var(--text-primary)]"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Book / Chapter / Verse Pickers + Reader + Topic Search */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="grid grid-cols-12 gap-2.5">
          {/* Book selector */}
          <div className="col-span-12 sm:col-span-6">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              {t(uiLang, 'book_label')}
            </span>
            <div className="flex gap-1.5">
              <select
                value={bookNr}
                onChange={(e) =>
                  onSelectPicker({
                    bookNr: Number(e.target.value),
                    chapter: 1,
                    startVerse: 1,
                    endVerse: null,
                    autoFetch: true,
                  })
                }
                aria-label={t(uiLang, 'book_label')}
                className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                {books.map((b, idx) => (
                  <option key={b} value={idx + 1}>
                    {b}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setBookSearchOpen(true)}
                aria-label={t(uiLang, 'search_book_tooltip')}
                title={t(uiLang, 'search_book_tooltip')}
                className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Chapter */}
          <div className="col-span-4 sm:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              {t(uiLang, 'chapter_label')}
            </span>
            <select
              value={chapter}
              onChange={(e) =>
                onSelectPicker({
                  bookNr,
                  chapter: Number(e.target.value),
                  startVerse: 1,
                  endVerse: null,
                  autoFetch: true,
                })
              }
              aria-label={t(uiLang, 'chapter_label')}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-sm font-semibold text-[var(--text-primary)]"
            >
              {Array.from({ length: chapterCount }, (_, i) => i + 1).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Start Verse */}
          <div className="col-span-4 sm:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              {t(uiLang, 'verse_num_label')}
            </span>
            <select
              value={startVerse}
              onChange={(e) => {
                const sv = Number(e.target.value);
                onSelectPicker({
                  bookNr,
                  chapter,
                  startVerse: sv,
                  endVerse: endVerse && endVerse >= sv ? endVerse : null,
                  autoFetch: true,
                });
              }}
              aria-label={t(uiLang, 'verse_num_label')}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-sm font-semibold text-[var(--text-primary)]"
            >
              {Array.from({ length: verseCount }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* End Verse */}
          <div className="col-span-4 sm:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              {t(uiLang, 'verse_end_label')}
            </span>
            <select
              value={endVerse ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                onSelectPicker({
                  bookNr,
                  chapter,
                  startVerse,
                  endVerse: raw ? Number(raw) : null,
                  autoFetch: true,
                });
              }}
              aria-label={t(uiLang, 'verse_end_label')}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="">{t(uiLang, 'verse_end_single')}</option>
              {Array.from(
                { length: Math.max(0, verseCount - startVerse) },
                (_, i) => startVerse + i + 1,
              ).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action row */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={onFetchVerse}
            disabled={isFetching}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-text)] transition hover:opacity-90 disabled:opacity-60"
          >
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span>{t(uiLang, 'fetch_verse_btn')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenReader}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)]"
          >
            <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>{t(uiLang, 'read_chapter_btn')}</span>
          </button>

          <button
            type="button"
            onClick={onFetchVotd}
            disabled={isFetching}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)]"
          >
            <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="truncate">{t(uiLang, 'votd_btn')}</span>
          </button>

          <button
            type="button"
            onClick={() => setTopicModalOpen(true)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-primary)]"
          >
            <Search className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="truncate">{t(uiLang, 'verse_search_btn')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setQuickJumpOpen(true)}
          className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <Grid2x2 className="h-3.5 w-3.5" />
          <span>{t(uiLang, 'quick_jump_title')}</span>
        </button>
      </div>

      {/* Reference & Editable Verse Text */}
      <div className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="reference-input"
              className="text-xs font-semibold text-[var(--text-secondary)]"
            >
              {t(uiLang, 'reference_label')}
            </label>
            {reference && (
              <button
                type="button"
                onClick={() => onChangeReference('')}
                className="text-xs font-semibold text-[var(--accent-primary)]"
              >
                {t(uiLang, 'clear_btn')}
              </button>
            )}
          </div>
          <input
            id="reference-input"
            type="text"
            maxLength={100}
            value={reference}
            onChange={(e) => onChangeReference(e.target.value)}
            placeholder={t(uiLang, 'reference_placeholder')}
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm font-medium text-[var(--text-primary)]"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="verse-textarea"
              className="text-xs font-semibold text-[var(--text-secondary)]"
            >
              {t(uiLang, 'verse_label')}
            </label>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-[var(--text-secondary)]">
                {verseText.length}/{MAX_PASSAGE_CHARS}
              </span>
              {verseText && (
                <button
                  type="button"
                  onClick={() => onChangeVerseText('')}
                  className="text-xs font-semibold text-[var(--accent-primary)]"
                >
                  {t(uiLang, 'clear_btn')}
                </button>
              )}
            </div>
          </div>
          <textarea
            id="verse-textarea"
            rows={4}
            maxLength={MAX_PASSAGE_CHARS}
            value={verseText}
            onChange={(e) => onChangeVerseText(e.target.value)}
            placeholder={t(uiLang, 'preview_verse_placeholder')}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm leading-relaxed text-[var(--text-primary)]"
          />
        </div>
      </div>

      {/* Book Search Modal */}
      {bookSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(uiLang, 'search_book_label')}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 sm:items-center"
        >
          <div className="flex max-h-[82vh] w-full max-w-lg flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {t(uiLang, 'search_book_label')}
              </h3>
              <button
                type="button"
                onClick={() => setBookSearchOpen(false)}
                aria-label={t(uiLang, 'close_btn')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="search"
              autoFocus
              value={bookQuery}
              onChange={(e) => setBookQuery(e.target.value)}
              placeholder={t(uiLang, 'search_book_hint')}
              className="mt-3 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
            />
            <div className="mt-2 flex gap-1.5">
              {(
                [
                  ['all', t(uiLang, 'all_books_filter')],
                  ['ot', t(uiLang, 'old_testament_filter')],
                  ['nt', t(uiLang, 'new_testament_filter')],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBookTestament(val)}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-bold ${
                    bookTestament === val
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="mt-3 flex-1 space-y-1 overflow-y-auto">
              {filteredBooks.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  {t(uiLang, 'book_search_empty')}
                </p>
              ) : (
                filteredBooks.map((item) => (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => {
                      onSelectPicker({
                        bookNr: item.num,
                        chapter: 1,
                        startVerse: 1,
                        endVerse: null,
                        autoFetch: true,
                      });
                      setBookSearchOpen(false);
                    }}
                    className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 text-left text-sm font-semibold ${
                      item.num === bookNr
                        ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                        : 'hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <span>{item.name}</span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      #{item.num}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Jump Chapter / Verse Grid Modal */}
      {quickJumpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(uiLang, 'quick_jump_title')}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 sm:items-center"
        >
          <div className="flex max-h-[82vh] w-full max-w-lg flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {currentBookName} — {t(uiLang, 'quick_jump_title')}
              </h3>
              <button
                type="button"
                onClick={() => setQuickJumpOpen(false)}
                aria-label={t(uiLang, 'close_btn')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setQuickJumpMode('chapter')}
                className={`min-h-[36px] rounded-lg text-xs font-bold ${
                  quickJumpMode === 'chapter'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t(uiLang, 'quick_jump_chapter_tab')}
              </button>
              <button
                type="button"
                onClick={() => setQuickJumpMode('verse')}
                className={`min-h-[36px] rounded-lg text-xs font-bold ${
                  quickJumpMode === 'verse'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t(uiLang, 'quick_jump_verse_tab')}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2 overflow-y-auto py-1 sm:grid-cols-6">
              {quickJumpMode === 'chapter'
                ? Array.from({ length: chapterCount }, (_, i) => i + 1).map(
                    (c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          onSelectPicker({
                            bookNr,
                            chapter: c,
                            startVerse: 1,
                            endVerse: null,
                            autoFetch: false,
                          });
                          setQuickJumpMode('verse');
                        }}
                        className={`min-h-[42px] rounded-xl border text-sm font-bold ${
                          c === chapter
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        }`}
                      >
                        {c}
                      </button>
                    ),
                  )
                : Array.from({ length: verseCount }, (_, i) => i + 1).map(
                    (v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          onSelectPicker({
                            bookNr,
                            chapter,
                            startVerse: v,
                            endVerse: null,
                            autoFetch: true,
                          });
                          setQuickJumpOpen(false);
                        }}
                        className={`min-h-[42px] rounded-xl border text-sm font-bold ${
                          v === startVerse
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        }`}
                      >
                        {v}
                      </button>
                    ),
                  )}
            </div>
          </div>
        </div>
      )}

      {/* Topic / Keyword Search Modal */}
      {topicModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(uiLang, 'verse_search_title')}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 sm:items-center"
        >
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {t(uiLang, 'verse_search_title')}
              </h3>
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                aria-label={t(uiLang, 'close_btn')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-subtle)]"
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
              <p className="mt-2 rounded-xl bg-[var(--status-warn-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-warn-text)]">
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
                      onSelectSearchResult(res);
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
    </div>
  );
}
