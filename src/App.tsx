import { ArrowLeft, ArrowRight, BookOpen, Share2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { BibleView } from './components/BibleView';
import { BottomNav } from './components/BottomNav';
import { InstallBanner } from './components/InstallBanner';
import { VersePreview } from './components/VersePreview';
import { VisionSimulatorModal } from './components/VisionSimulatorModal';
import {
  AudioTextTab,
  type GeneratedMediaBundle,
} from './components/tabs/AudioTextTab';
import { BackgroundTab } from './components/tabs/BackgroundTab';
import { StyleTab } from './components/tabs/StyleTab';
import { VerseTab } from './components/tabs/VerseTab';
import {
  getBackgroundUrl,
  lookupBackgroundDescription,
} from './data/backgroundDescriptions';
import { getBookNameByNumber } from './data/books';
import { synthesizeShareableAudio } from './services/audioExportService';
import {
  BUILTIN_VERSIONS,
  getPassage,
  getVerseOfTheDay,
} from './services/bibleApi';
import { exportVerseCardPngBlob, loadImageElement } from './services/cardRenderer';
import {
  computeAutoDim,
  describeColorName,
  evaluateContrast,
  findBestVerticalPosition,
  pickBandLuminance,
  sampleBackgroundProfile,
  suggestSafestTextColor,
} from './services/contrast';
import { generateTexts, t } from './services/i18n';
import { getCachedChapterCount } from './services/offlineCache';
import {
  composeShareText,
  copyTextToClipboard,
  shareAudioOnly,
  shareVerseCard,
  triggerBlobDownload,
  triggerPngDownload,
} from './services/shareService';
import {
  buildSpokenNarrationText,
  type VoiceGenderPref,
} from './services/ttsService';
import { muxImageAndAudioToVideo } from './services/videoMuxService';
import {
  DEFAULT_STYLE_OPTIONS,
  PRESET_COLORS,
  type AspectRatioKey,
  type BackgroundLuminanceProfile,
  type BibleLang,
  type BibleSearchResult,
  type UiLang,
  type VerseCardRenderConfig,
  type VerseTextStyleOptions,
} from './types/verse';

const PREFS_KEY = 'inclusive_bible_pwa_prefs_v1';

interface SavedPrefs {
  uiLang: UiLang;
  bibleLang: BibleLang;
  versionId: string;
  isDark: boolean;
  isHighContrast: boolean;
  isColorBlindUi: boolean;
  isDyslexiaFriendly: boolean;
  aspectRatio: AspectRatioKey;
  style: VerseTextStyleOptions;
  fontSize: number;
  fontColor: string;
  dimOpacity: number;
}

function detectInitialLangs(): { uiLang: UiLang; bibleLang: BibleLang } {
  const nav =
    typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'pt';
  if (nav.startsWith('es')) {
    return { uiLang: 'Español (España)', bibleLang: 'es' };
  }
  if (nav.startsWith('en')) {
    return { uiLang: 'English (US/UK)', bibleLang: 'en' };
  }
  return { uiLang: 'Português (Brasil)', bibleLang: 'pt' };
}

function loadSavedPrefs(): SavedPrefs {
  const detected = detectInitialLangs();
  const defaultVersion =
    detected.bibleLang === 'pt'
      ? 'naa'
      : detected.bibleLang === 'es'
        ? 'rv1960'
        : 'web';
  const fallback: SavedPrefs = {
    uiLang: detected.uiLang,
    bibleLang: detected.bibleLang,
    versionId: defaultVersion,
    isDark:
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches,
    isHighContrast: false,
    isColorBlindUi: false,
    isDyslexiaFriendly: false,
    aspectRatio: '1:1',
    style: DEFAULT_STYLE_OPTIONS,
    fontSize: 40,
    fontColor: '#FFFFFF',
    dimOpacity: 0.25,
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    return {
      ...fallback,
      ...parsed,
      style: { ...DEFAULT_STYLE_OPTIONS, ...(parsed.style ?? {}) },
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const initial = useMemo(() => loadSavedPrefs(), []);

  const [uiLang, setUiLang] = useState<UiLang>(initial.uiLang);
  const [bibleLang, setBibleLang] = useState<BibleLang>(initial.bibleLang);
  const [versionId, setVersionId] = useState<string>(initial.versionId);

  const [isDark, setIsDark] = useState<boolean>(initial.isDark);
  const [isHighContrast, setIsHighContrast] = useState<boolean>(
    initial.isHighContrast,
  );
  const [isColorBlindUi, setIsColorBlindUi] = useState<boolean>(
    initial.isColorBlindUi,
  );
  const [isDyslexiaFriendly, setIsDyslexiaFriendly] = useState<boolean>(
    initial.isDyslexiaFriendly,
  );

  const [mainTab, setMainTab] = useState<'bible' | 'share'>('bible');
  const [activeTab, setActiveTab] = useState(0);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [cachedChapterCount, setCachedChapterCount] = useState(0);

  // Verse state
  const [bookNr, setBookNr] = useState(43); // John
  const [chapter, setChapter] = useState(3);
  const [startVerse, setStartVerse] = useState(16);
  const [endVerse, setEndVerse] = useState<number | null>(null);
  const [verseText, setVerseText] = useState('');
  const [reference, setReference] = useState('');
  const [isFetchingVerse, setIsFetchingVerse] = useState(false);

  // Background state
  const [selectedBgFile, setSelectedBgFile] = useState('default.png');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const customBgUrlRef = useRef<string | null>(null);
  const [dimOpacity, setDimOpacity] = useState(initial.dimOpacity);
  const [bgProfile, setBgProfile] = useState<BackgroundLuminanceProfile | null>(
    null,
  );

  // Style state
  const [aspectRatio, setAspectRatio] = useState<AspectRatioKey>(
    initial.aspectRatio,
  );
  const [style, setStyle] = useState<VerseTextStyleOptions>(initial.style);
  const [fontSize, setFontSize] = useState<number>(initial.fontSize);
  const [fontColor, setFontColor] = useState<string>(initial.fontColor);
  const [yOffset, setYOffset] = useState<number>(0);

  // Audio & Alt-Text state
  const [customImageDesc, setCustomImageDesc] = useState<string>(
    () => lookupBackgroundDescription(initial.uiLang, 'default.png') ?? '',
  );
  const [descEditedManually, setDescEditedManually] = useState(false);
  const [copiedField, setCopiedField] = useState<'altText' | 'caption' | null>(
    null,
  );
  const [isExporting, setIsExporting] = useState(false);
  const [isMuxingVideo, setIsMuxingVideo] = useState(false);
  const [includeAudio, setIncludeAudio] = useState(false);
  const [voiceGender, setVoiceGender] = useState<VoiceGenderPref>('female');
  const [audioDownloadPct, setAudioDownloadPct] = useState<number | null>(null);
  const [generatedMedia, setGeneratedMedia] =
    useState<GeneratedMediaBundle | null>(null);
  const generatedAudioUrlRef = useRef<string | null>(null);
  const generatedVideoUrlRef = useRef<string | null>(null);

  // Modals & toast
  const [visionModalOpen, setVisionModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
  }, []);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  // Reflect accessibility & theme classes onto <html> and sync Safari theme-color
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('high-contrast', isHighContrast);
    root.classList.toggle('cvd-friendly', isColorBlindUi);
    root.classList.toggle('dyslexia-friendly', isDyslexiaFriendly);
    root.lang =
      uiLang.startsWith('English')
        ? 'en'
        : uiLang.startsWith('Español')
          ? 'es'
          : 'pt-BR';

    const surfaceHex = isDark
      ? isHighContrast
        ? '#0A0A0A'
        : '#131C31'
      : isDyslexiaFriendly && !isHighContrast
        ? '#FFFDF7'
        : '#FFFFFF';
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute('content', surfaceHex));
  }, [isDark, isHighContrast, isColorBlindUi, isDyslexiaFriendly, uiLang]);

  // Persist user preferences
  useEffect(() => {
    try {
      const payload: SavedPrefs = {
        uiLang,
        bibleLang,
        versionId,
        isDark,
        isHighContrast,
        isColorBlindUi,
        isDyslexiaFriendly,
        aspectRatio,
        style,
        fontSize,
        fontColor,
        dimOpacity,
      };
      localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    uiLang,
    bibleLang,
    versionId,
    isDark,
    isHighContrast,
    isColorBlindUi,
    isDyslexiaFriendly,
    aspectRatio,
    style,
    fontSize,
    fontColor,
    dimOpacity,
  ]);

  // Track online/offline transitions
  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  const refreshCachedCount = useCallback(() => {
    void getCachedChapterCount().then(setCachedChapterCount);
  }, []);

  // Load initial Verse of the Day on startup
  useEffect(() => {
    let active = true;
    void (async () => {
      const votd = await getVerseOfTheDay(initial.versionId, initial.bibleLang);
      if (!active) return;
      if (votd) {
        setBookNr(votd.bookNr);
        setChapter(votd.chapter);
        const parts = votd.verse.split('-').map(Number);
        setStartVerse(parts[0] || 1);
        setEndVerse(parts.length > 1 && parts[1] ? parts[1] : null);
        setVerseText(votd.text);
        setReference(votd.reference);
      }
      refreshCachedCount();
    })();
    return () => {
      active = false;
    };
  }, [initial.versionId, initial.bibleLang, refreshCachedCount]);

  // Sync built-in description on language change if user didn't customize manually
  useEffect(() => {
    if (!customBgUrl && !descEditedManually) {
      const autoDesc = lookupBackgroundDescription(uiLang, selectedBgFile);
      if (autoDesc) setCustomImageDesc(autoDesc);
    }
  }, [uiLang, selectedBgFile, customBgUrl, descEditedManually]);

  const activeBgSrc = customBgUrl || getBackgroundUrl(selectedBgFile);

  // Sample background luminance profile for WCAG + CVD contrast calculations
  useEffect(() => {
    let cancelled = false;
    void loadImageElement(activeBgSrc)
      .then((img) => {
        if (!cancelled) {
          setBgProfile(sampleBackgroundProfile(img, aspectRatio));
        }
      })
      .catch(() => {
        // ignore load failure
      });
    return () => {
      cancelled = true;
    };
  }, [activeBgSrc, aspectRatio]);

  // Cleanup any blob URL on unmount
  useEffect(() => {
    return () => {
      if (customBgUrlRef.current) {
        URL.revokeObjectURL(customBgUrlRef.current);
      }
    };
  }, []);

  const contrastReport = useMemo(
    () =>
      evaluateContrast({
        fontHex: fontColor,
        backdrop: style.backdrop,
        dimOpacity,
        yOffset,
        profile: bgProfile,
      }),
    [fontColor, style.backdrop, dimOpacity, yOffset, bgProfile],
  );

  const { altText, caption } = useMemo(
    () =>
      generateTexts(
        uiLang,
        verseText || t(uiLang, 'preview_verse_placeholder'),
        reference || t(uiLang, 'reference_placeholder'),
        customImageDesc,
      ),
    [uiLang, verseText, reference, customImageDesc],
  );

  const renderConfig: VerseCardRenderConfig = useMemo(
    () => ({
      verseText,
      reference,
      bgSrc: activeBgSrc,
      aspectRatio,
      dimOpacity,
      fontSize,
      fontColor,
      yOffset,
      style,
      versePlaceholder: t(uiLang, 'preview_verse_placeholder'),
      refPlaceholder: t(uiLang, 'reference_placeholder'),
    }),
    [
      verseText,
      reference,
      activeBgSrc,
      aspectRatio,
      dimOpacity,
      fontSize,
      fontColor,
      yOffset,
      style,
      uiLang,
    ],
  );

  const buildRefString = (
    bNr: number,
    ch: number,
    sv: number,
    ev: number | null,
    lang: BibleLang,
  ) => {
    const name = getBookNameByNumber(bNr, lang) ?? 'John';
    return ev && ev > sv ? `${name} ${ch}:${sv}-${ev}` : `${name} ${ch}:${sv}`;
  };

  const fetchSpecificPassage = useCallback(
    async (
      ver: string,
      refStr: string,
      lang: BibleLang,
    ) => {
      setIsFetchingVerse(true);
      const text = await getPassage(ver, refStr, lang);
      setIsFetchingVerse(false);
      refreshCachedCount();
      if (text) {
        setVerseText(text);
        setReference(refStr);
        showToast(t(uiLang, 'verse_fetched_success_msg'));
      } else {
        showToast(t(uiLang, 'error_fetching_verse_msg'));
      }
    },
    [uiLang, refreshCachedCount, showToast],
  );

  const handleSelectPicker = (params: {
    bookNr: number;
    chapter: number;
    startVerse: number;
    endVerse: number | null;
    autoFetch?: boolean;
  }) => {
    setBookNr(params.bookNr);
    setChapter(params.chapter);
    setStartVerse(params.startVerse);
    setEndVerse(params.endVerse);
    const nextRef = buildRefString(
      params.bookNr,
      params.chapter,
      params.startVerse,
      params.endVerse,
      bibleLang,
    );
    setReference(nextRef);
    if (params.autoFetch) {
      void fetchSpecificPassage(versionId, nextRef, bibleLang);
    }
  };

  const handleChangeBibleLang = (nextLang: BibleLang) => {
    setBibleLang(nextLang);
    const versions = BUILTIN_VERSIONS[nextLang];
    const nextVersion = versions[0]?.id ?? 'web';
    setVersionId(nextVersion);
    const nextRef = buildRefString(
      bookNr,
      chapter,
      startVerse,
      endVerse,
      nextLang,
    );
    setReference(nextRef);
    void fetchSpecificPassage(nextVersion, nextRef, nextLang);
  };

  const handleChangeVersion = (nextVersion: string) => {
    setVersionId(nextVersion);
    if (reference.trim()) {
      void fetchSpecificPassage(nextVersion, reference, bibleLang);
    }
  };

  const handleFetchVerse = () => {
    const targetRef =
      reference.trim() ||
      buildRefString(bookNr, chapter, startVerse, endVerse, bibleLang);
    void fetchSpecificPassage(versionId, targetRef, bibleLang);
  };

  const handleFetchVotd = async () => {
    setIsFetchingVerse(true);
    const randomOffset = Math.floor(Math.random() * 31) + 1;
    const votd = await getVerseOfTheDay(versionId, bibleLang, randomOffset);
    setIsFetchingVerse(false);
    refreshCachedCount();
    if (votd) {
      setBookNr(votd.bookNr);
      setChapter(votd.chapter);
      const parts = votd.verse.split('-').map(Number);
      setStartVerse(parts[0] || 1);
      setEndVerse(parts.length > 1 && parts[1] ? parts[1] : null);
      setVerseText(votd.text);
      setReference(votd.reference);
      showToast(t(uiLang, 'votd_loaded_msg'));
    } else {
      showToast(t(uiLang, 'error_loading_votd_msg'));
    }
  };

  const handleSelectSearchResult = (res: BibleSearchResult) => {
    setBookNr(res.bookNumber);
    setChapter(res.chapter);
    setStartVerse(res.verse);
    setEndVerse(null);
    setReference(res.reference);
    setVerseText(res.text);
  };

  const handleSelectBuiltInBg = (fileName: string) => {
    if (customBgUrlRef.current) {
      URL.revokeObjectURL(customBgUrlRef.current);
      customBgUrlRef.current = null;
    }
    setCustomBgUrl(null);
    setSelectedBgFile(fileName);
    setDescEditedManually(false);
    const desc = lookupBackgroundDescription(uiLang, fileName);
    if (desc) setCustomImageDesc(desc);
  };

  const handleSelectCustomBg = (file: File) => {
    if (file.size > 20 * 1024 * 1024) {
      showToast(t(uiLang, 'image_size_limit_error'));
      return;
    }
    if (customBgUrlRef.current) {
      URL.revokeObjectURL(customBgUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customBgUrlRef.current = url;
    setCustomBgUrl(url);
    setDescEditedManually(true);
    if (!customImageDesc.trim() || lookupBackgroundDescription(uiLang, selectedBgFile) === customImageDesc) {
      setCustomImageDesc('');
    }
  };

  const handleClearCustomBg = () => {
    handleSelectBuiltInBg(selectedBgFile || 'default.png');
  };

  const handleAutoDim = () => {
    const nextDim = computeAutoDim(bgProfile, yOffset, fontColor);
    setDimOpacity(nextDim);
  };

  const handleSuggestSafeColor = () => {
    const rawBgLum = pickBandLuminance(bgProfile, yOffset, fontColor);
    const effectiveBgLum = rawBgLum * (1 - dimOpacity) ** 2.2;
    const suggestion = suggestSafestTextColor(PRESET_COLORS, effectiveBgLum);
    setFontColor(suggestion.entry.hex);
    const colorName = describeColorName(suggestion.entry.hex, uiLang);
    showToast(t(uiLang, 'safe_color_applied_msg', { color: colorName }));
  };

  const handleSmartPosition = () => {
    setYOffset(findBestVerticalPosition(bgProfile, fontColor));
  };

  const handleResetStyle = () => {
    setAspectRatio('1:1');
    setStyle(DEFAULT_STYLE_OPTIONS);
    setFontSize(40);
    setFontColor('#FFFFFF');
    setYOffset(0);
  };

  const handleCopyField = async (
    field: 'altText' | 'caption',
    value: string,
  ) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedField(field);
      showToast(t(uiLang, 'copy_success_msg'));
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2200);
    }
  };

  const buildFilename = () => {
    const safeRef = (reference || 'verse')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/(^-|-$)/g, '');
    return `inclusive-bible-${safeRef || 'card'}.png`;
  };

  const handleGenerateAndShare = async () => {
    if (!verseText.trim() || !reference.trim()) return;
    setIsExporting(true);
    setIsMuxingVideo(false);
    setAudioDownloadPct(null);
    if (generatedAudioUrlRef.current) {
      URL.revokeObjectURL(generatedAudioUrlRef.current);
      generatedAudioUrlRef.current = null;
    }
    if (generatedVideoUrlRef.current) {
      URL.revokeObjectURL(generatedVideoUrlRef.current);
      generatedVideoUrlRef.current = null;
    }
    setGeneratedMedia(null);

    let gestureAudioCtx: AudioContext | null = null;
    if (includeAudio && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        try {
          gestureAudioCtx = new AudioCtx();
          if (gestureAudioCtx.state === 'suspended') {
            void gestureAudioCtx.resume().catch(() => {});
          }
        } catch {
          gestureAudioCtx = null;
        }
      }
    }

    try {
      const pngBlob = await exportVerseCardPngBlob(renderConfig, altText);
      const pngFilename = buildFilename();

      if (!includeAudio) {
        const res = await shareVerseCard({
          pngBlob,
          filename: pngFilename,
          altText,
          caption,
          reference,
        });
        if (res.outcome === 'shared') {
          showToast(t(uiLang, 'share_copied_notice'));
        } else if (res.outcome === 'downloaded') {
          showToast(t(uiLang, 'share_fallback_downloaded'));
        } else {
          showToast(t(uiLang, 'share_cancelled_notice'));
        }
        return;
      }

      // When audio is included, synthesize .wav and mux into a single WhatsApp-compatible .mp4 video
      // so the final navigator.share() runs directly on a fresh user tap without async expiry.
      try {
        const audioRes = await synthesizeShareableAudio({
          text: buildSpokenNarrationText(reference, verseText, bibleLang),
          lang: bibleLang,
          gender: voiceGender,
          filenameBase: reference || 'verse',
          onDownloadProgress: (pct) => setAudioDownloadPct(pct),
        });
        const audioUrl = URL.createObjectURL(audioRes.blob);
        generatedAudioUrlRef.current = audioUrl;

        setIsMuxingVideo(true);
        let muxedVideo: { blob: Blob; filename: string } | null = null;
        try {
          muxedVideo = await muxImageAndAudioToVideo({
            pngBlob,
            audioBlob: audioRes.blob,
            filenameBase: reference || 'verse',
            audioContext: gestureAudioCtx,
          });
        } catch {
          muxedVideo = null;
        } finally {
          setIsMuxingVideo(false);
        }

        let videoUrl: string | undefined;
        if (muxedVideo) {
          videoUrl = URL.createObjectURL(muxedVideo.blob);
          generatedVideoUrlRef.current = videoUrl;
        }

        setGeneratedMedia({
          pngBlob,
          pngFilename,
          audioBlob: audioRes.blob,
          audioFilename: audioRes.filename,
          audioUrl,
          videoBlob: muxedVideo?.blob,
          videoFilename: muxedVideo?.filename,
          videoUrl,
        });
        showToast(t(uiLang, 'ready_to_share_title'));
      } catch {
        setGeneratedMedia({ pngBlob, pngFilename });
        showToast(t(uiLang, 'audio_generation_error'));
      }
    } finally {
      if (gestureAudioCtx && gestureAudioCtx.state !== 'closed') {
        void gestureAudioCtx.close().catch(() => {});
      }
      setIsMuxingVideo(false);
      setAudioDownloadPct(null);
      setIsExporting(false);
    }
  };

  const handleShareReadyBundle = async () => {
    if (!generatedMedia) return;
    const res = await shareVerseCard({
      pngBlob: generatedMedia.pngBlob,
      filename: generatedMedia.pngFilename,
      videoBlob: generatedMedia.videoBlob,
      videoFilename: generatedMedia.videoFilename,
      audioBlob: generatedMedia.audioBlob,
      audioFilename: generatedMedia.audioFilename,
      altText,
      caption,
      reference,
    });
    if (res.outcome === 'shared') {
      showToast(
        generatedMedia.videoBlob
          ? t(uiLang, 'video_shared_notice')
          : generatedMedia.audioBlob && !res.audioSharedInline
            ? t(uiLang, 'audio_shared_fallback_msg')
            : t(uiLang, 'share_copied_notice'),
      );
    } else if (res.outcome === 'downloaded') {
      showToast(
        generatedMedia.videoBlob
          ? t(uiLang, 'video_shared_notice')
          : t(uiLang, 'share_fallback_downloaded'),
      );
    } else {
      showToast(t(uiLang, 'share_cancelled_notice'));
    }
  };

  const handleShareAudioOnly = async () => {
    if (!generatedMedia?.audioBlob || !generatedMedia.audioFilename) return;
    const shareText = composeShareText({ altText, caption });
    const outcome = await shareAudioOnly({
      audioBlob: generatedMedia.audioBlob,
      audioFilename: generatedMedia.audioFilename,
      reference,
      shareText,
    });
    if (outcome === 'shared') {
      showToast(t(uiLang, 'success_msg'));
    } else if (outcome === 'downloaded') {
      showToast(t(uiLang, 'download_audio_btn'));
    }
  };

  const handleShareImageOnly = async () => {
    if (!generatedMedia) return;
    const res = await shareVerseCard({
      pngBlob: generatedMedia.pngBlob,
      filename: generatedMedia.pngFilename,
      altText,
      caption,
      reference,
    });
    if (res.outcome === 'shared') {
      showToast(t(uiLang, 'share_copied_notice'));
    } else if (res.outcome === 'downloaded') {
      showToast(t(uiLang, 'share_fallback_downloaded'));
    } else {
      showToast(t(uiLang, 'share_cancelled_notice'));
    }
  };

  const handleDownloadAudio = () => {
    if (!generatedMedia?.audioBlob || !generatedMedia.audioFilename) return;
    triggerBlobDownload(generatedMedia.audioBlob, generatedMedia.audioFilename);
    showToast(t(uiLang, 'success_msg'));
  };

  const handleDownloadVideo = () => {
    if (!generatedMedia?.videoBlob || !generatedMedia.videoFilename) return;
    triggerBlobDownload(generatedMedia.videoBlob, generatedMedia.videoFilename);
    showToast(t(uiLang, 'success_msg'));
  };

  const handleDownloadPng = async () => {
    if (!verseText.trim() || !reference.trim()) return;
    setIsExporting(true);
    try {
      const pngBlob =
        generatedMedia?.pngBlob ??
        (await exportVerseCardPngBlob(renderConfig, altText));
      triggerPngDownload(pngBlob, buildFilename());
      showToast(t(uiLang, 'success_msg'));
    } finally {
      setIsExporting(false);
    }
  };

  // Clear previously generated media bundle whenever inputs/style change
  useEffect(() => {
    if (generatedAudioUrlRef.current) {
      URL.revokeObjectURL(generatedAudioUrlRef.current);
      generatedAudioUrlRef.current = null;
    }
    if (generatedVideoUrlRef.current) {
      URL.revokeObjectURL(generatedVideoUrlRef.current);
      generatedVideoUrlRef.current = null;
    }
    setGeneratedMedia(null);
  }, [
    verseText,
    reference,
    activeBgSrc,
    aspectRatio,
    dimOpacity,
    fontSize,
    fontColor,
    yOffset,
    style,
    includeAudio,
    voiceGender,
    bibleLang,
  ]);

  useEffect(() => {
    return () => {
      if (generatedAudioUrlRef.current) {
        URL.revokeObjectURL(generatedAudioUrlRef.current);
      }
      if (generatedVideoUrlRef.current) {
        URL.revokeObjectURL(generatedVideoUrlRef.current);
      }
    };
  }, []);

  const stepKeys = ['tab_verse', 'tab_background', 'tab_style', 'tab_audio'];
  const nextStepTitle =
    activeTab < stepKeys.length - 1 ? t(uiLang, stepKeys[activeTab + 1]) : null;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] pb-24 text-[var(--text-primary)]">
      <AppHeader
        uiLang={uiLang}
        onChangeUiLang={setUiLang}
        isDark={isDark}
        onToggleDark={() => setIsDark((d) => !d)}
        isHighContrast={isHighContrast}
        onToggleHighContrast={() => setIsHighContrast((h) => !h)}
        isColorBlindUi={isColorBlindUi}
        onToggleColorBlindUi={() => setIsColorBlindUi((c) => !c)}
        isDyslexiaFriendly={isDyslexiaFriendly}
        onToggleDyslexiaFriendly={() => setIsDyslexiaFriendly((d) => !d)}
        isOnline={isOnline}
        cachedChapterCount={cachedChapterCount}
      />

      <InstallBanner uiLang={uiLang} />

      {/* Top-level Main Navigation: Bible | Share */}
      <div className="mx-auto mt-3 max-w-6xl px-3 sm:px-5">
        <div
          role="tablist"
          aria-label={t(uiLang, 'app_title')}
          className="mx-auto grid max-w-md grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'bible'}
            onClick={() => setMainTab('bible')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              mainTab === 'bible'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>{t(uiLang, 'main_tab_bible')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'share'}
            onClick={() => setMainTab('share')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              mainTab === 'share'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Share2 className="h-4 w-4" />
            <span>{t(uiLang, 'main_tab_share')}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mx-3 mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-text)] shadow-md sm:mx-auto sm:max-w-6xl"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label={t(uiLang, 'dismiss_status_tooltip')}
            className="rounded-full p-1 hover:bg-white/15"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-3 pt-3 sm:px-5 sm:pt-4">
        {mainTab === 'bible' ? (
          <BibleView
            uiLang={uiLang}
            bibleLang={bibleLang}
            onChangeBibleLang={handleChangeBibleLang}
            versionId={versionId}
            onChangeVersion={handleChangeVersion}
            bookNr={bookNr}
            chapter={chapter}
            onChangeBookChapter={(nextBook, nextCh) => {
              setBookNr(nextBook);
              setChapter(nextCh);
            }}
            onShareSelection={(sel) => {
              setBookNr(sel.bookNr);
              setChapter(sel.chapter);
              setStartVerse(sel.startVerse);
              setEndVerse(sel.endVerse > sel.startVerse ? sel.endVerse : null);
              setVerseText(sel.text);
              setReference(sel.reference);
              setActiveTab(0);
              setMainTab('share');
            }}
            onCacheUpdated={refreshCachedCount}
            onNotify={showToast}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
            {/* Left column: Sticky Live Preview */}
            <div className="lg:sticky lg:top-20 lg:col-span-5">
              <VersePreview
                uiLang={uiLang}
                config={renderConfig}
                contrastReport={contrastReport}
                yOffset={yOffset}
                onChangeYOffset={setYOffset}
                onOpenVisionSimulator={() => setVisionModalOpen(true)}
              />
            </div>

            {/* Right column: 4-Step Guided Studio */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  {t(uiLang, 'step_progress_label', {
                    current: activeTab + 1,
                    total: 4,
                    step: t(uiLang, stepKeys[activeTab]),
                  })}
                </p>
              </div>

              {activeTab === 0 && (
                <VerseTab
                  uiLang={uiLang}
                  bibleLang={bibleLang}
                  onChangeBibleLang={handleChangeBibleLang}
                  versionId={versionId}
                  onChangeVersion={handleChangeVersion}
                  bookNr={bookNr}
                  chapter={chapter}
                  startVerse={startVerse}
                  endVerse={endVerse}
                  onSelectPicker={handleSelectPicker}
                  verseText={verseText}
                  onChangeVerseText={setVerseText}
                  reference={reference}
                  onChangeReference={setReference}
                  isFetching={isFetchingVerse}
                  onFetchVerse={handleFetchVerse}
                  onFetchVotd={() => void handleFetchVotd()}
                  onOpenReader={() => setMainTab('bible')}
                  onSelectSearchResult={handleSelectSearchResult}
                />
              )}

              {activeTab === 1 && (
                <BackgroundTab
                  uiLang={uiLang}
                  selectedBgFile={selectedBgFile}
                  customBgUrl={customBgUrl}
                  onSelectBuiltInBg={handleSelectBuiltInBg}
                  onSelectCustomBg={handleSelectCustomBg}
                  onClearCustomBg={handleClearCustomBg}
                  dimOpacity={dimOpacity}
                  onChangeDimOpacity={setDimOpacity}
                  onAutoDim={handleAutoDim}
                  bgProfile={bgProfile}
                />
              )}

              {activeTab === 2 && (
                <StyleTab
                  uiLang={uiLang}
                  aspectRatio={aspectRatio}
                  onChangeAspectRatio={setAspectRatio}
                  style={style}
                  onChangeStyle={setStyle}
                  fontSize={fontSize}
                  onChangeFontSize={setFontSize}
                  fontColor={fontColor}
                  onChangeFontColor={setFontColor}
                  yOffset={yOffset}
                  onChangeYOffset={setYOffset}
                  contrastReport={contrastReport}
                  onSuggestSafeColor={handleSuggestSafeColor}
                  onSmartPosition={handleSmartPosition}
                  onResetStyle={handleResetStyle}
                />
              )}

              {activeTab === 3 && (
                <AudioTextTab
                  uiLang={uiLang}
                  bibleLang={bibleLang}
                  verseText={verseText}
                  reference={reference}
                  customImageDesc={customImageDesc}
                  onChangeCustomImageDesc={(val) => {
                    setDescEditedManually(true);
                    setCustomImageDesc(val);
                  }}
                  onResetImageDesc={() => {
                    setDescEditedManually(false);
                    const fallbackDesc =
                      !customBgUrl
                        ? lookupBackgroundDescription(uiLang, selectedBgFile) ?? ''
                        : '';
                    setCustomImageDesc(fallbackDesc);
                  }}
                  altText={altText}
                  caption={caption}
                  contrastReport={contrastReport}
                  style={style}
                  includeAudio={includeAudio}
                  onToggleIncludeAudio={() => setIncludeAudio((a) => !a)}
                  voiceGender={voiceGender}
                  onChangeVoiceGender={setVoiceGender}
                  isExporting={isExporting}
                  isMuxingVideo={isMuxingVideo}
                  audioDownloadPct={audioDownloadPct}
                  generatedMedia={generatedMedia}
                  onGenerateAndShare={() => void handleGenerateAndShare()}
                  onShareReadyBundle={() => void handleShareReadyBundle()}
                  onShareImageOnly={() => void handleShareImageOnly()}
                  onShareAudioOnly={() => void handleShareAudioOnly()}
                  onDownloadPng={() => void handleDownloadPng()}
                  onDownloadAudio={handleDownloadAudio}
                  onDownloadVideo={handleDownloadVideo}
                  onCopyField={(f, v) => void handleCopyField(f, v)}
                  copiedField={copiedField}
                />
              )}

              {/* Step Back / Next Row */}
              <div className="flex items-center justify-between gap-3 pt-1">
                {activeTab > 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab((i) => Math.max(0, i - 1))}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-bold text-[var(--text-primary)]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>{t(uiLang, 'step_back_btn')}</span>
                  </button>
                ) : (
                  <span />
                )}

                {nextStepTitle && (
                  <button
                    type="button"
                    onClick={() => setActiveTab((i) => Math.min(3, i + 1))}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-text)]"
                  >
                    <span>
                      {t(uiLang, 'step_next_label', { step: nextStepTitle })}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {mainTab === 'share' && (
        <BottomNav
          uiLang={uiLang}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />
      )}

      <VisionSimulatorModal
        open={visionModalOpen}
        onClose={() => setVisionModalOpen(false)}
        uiLang={uiLang}
        config={renderConfig}
      />
    </div>
  );
}
