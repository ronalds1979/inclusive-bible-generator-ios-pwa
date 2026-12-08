import { describe, expect, it, vi } from 'vitest';
import {
  BUILTIN_BACKGROUNDS,
  formatBackgroundLabel,
  lookupBackgroundDescription,
} from '../../data/backgroundDescriptions';
import {
  getBookNameByNumber,
  getBookNumberByName,
  getCanonicalBooks,
  getChapterCountForBook,
  getVerseCountForChapter,
} from '../../data/books';
import { RVR1960_PSALM_SUPERSCRIPTIONS } from '../../data/rvr1960Superscriptions';
import { PRESET_COLORS } from '../../types/verse';
import { cleanVerseText, parseReference } from '../bibleApi';
import {
  computeWcagContrastRatio,
  describeColorName,
  luminanceForHex,
  suggestSafestTextColor,
  worstCaseCvdContrast,
} from '../contrast';
import {
  getNeuralVoiceDisplayName,
  getNeuralVoiceId,
} from '../audioExportService';
import { highlightKey, setRangeHighlight } from '../highlightStore';
import { injectPngDescription } from '../pngMetadata';
import {
  composeShareText,
  shareAudioOnly,
  shareVerseCard,
} from '../shareService';
import {
  buildSpokenNarrationText,
  formatBibleReferencesForSpeech,
  inferVoiceGender,
  normalizeTextForSpeech,
  selectBestVoice,
} from '../ttsService';
import { computeEvenVideoDimensions } from '../videoMuxService';

describe('Book mapping and reference parsing', () => {
  it('resolves all 66 canonical books in pt, en, and es', () => {
    expect(getCanonicalBooks('pt')).toHaveLength(66);
    expect(getCanonicalBooks('en')).toHaveLength(66);
    expect(getCanonicalBooks('es')).toHaveLength(66);
    expect(getBookNumberByName('João', 'pt')).toBe(43);
    expect(getBookNumberByName('Joao', 'pt')).toBe(43);
    expect(getBookNumberByName('Salmos', 'pt')).toBe(19);
    expect(getBookNumberByName('Apocalipsis', 'es')).toBe(66);
    expect(getBookNameByNumber(19, 'en')).toBe('Psalms');
    expect(getChapterCountForBook('Psalms', 'en')).toBe(150);
    expect(getVerseCountForChapter('Psalms', 119, 'en')).toBe(176);
  });

  it('parses single verses, ranges, and numbered books across languages', () => {
    expect(parseReference('1 Coríntios 13:4-7', 'pt')).toEqual({
      bookName: '1 Coríntios',
      bookNr: 46,
      chapter: 13,
      startVerse: 4,
      endVerse: 7,
    });
    expect(parseReference('John 3:16', 'en')).toEqual({
      bookName: 'John',
      bookNr: 43,
      chapter: 3,
      startVerse: 16,
      endVerse: 16,
    });
    expect(parseReference('1 Juan 4:8', 'es')).toEqual({
      bookName: '1 Juan',
      bookNr: 62,
      chapter: 4,
      startVerse: 8,
      endVerse: 8,
    });
  });

  it('cleans upstream HTML/Strong tags and preserves RVR1960 superscriptions', () => {
    const cleaned = cleanVerseText('El <sup>a</sup>Señor es mi <S>123</S>pastor [1].');
    expect(cleaned).toBe('El Señor es mi pastor .');
    expect(RVR1960_PSALM_SUPERSCRIPTIONS[23]).toContain('Salmo de David');
  });
});

describe('Background descriptions and labels', () => {
  it('pins default.png first and includes trilingual descriptions for all 34 backgrounds', () => {
    expect(BUILTIN_BACKGROUNDS).toHaveLength(34);
    expect(BUILTIN_BACKGROUNDS[0]).toBe('default.png');

    for (const file of BUILTIN_BACKGROUNDS) {
      expect(lookupBackgroundDescription('en', file)).toBeTruthy();
      expect(lookupBackgroundDescription('pt-BR', file)).toBeTruthy();
      expect(lookupBackgroundDescription('es', file)).toBeTruthy();
      expect(formatBackgroundLabel(file).length).toBeGreaterThan(0);
    }
    expect(formatBackgroundLabel('Sea and boat.jpg')).toBe('Sea And Boat');
    expect(formatBackgroundLabel('path1.jpg')).toBe('Path 1');
  });
});

describe('Accessibility contrast and share payload', () => {
  it('calculates WCAG contrast and chooses safest CVD text color', () => {
    const blackWhite = computeWcagContrastRatio(
      luminanceForHex('#FFFFFF'),
      luminanceForHex('#000000'),
    );
    expect(blackWhite).toBeCloseTo(21, 0);

    const onDark = suggestSafestTextColor(PRESET_COLORS, 0.05);
    expect(onDark.entry.hex).toBe('#FFFFFF');
    expect(onDark.guaranteedRatio).toBeGreaterThan(10);

    const onLight = suggestSafestTextColor(PRESET_COLORS, 0.9);
    expect(onLight.entry.hex).toBe('#000000');

    const cvd = worstCaseCvdContrast('#FFFFFF', 0.1);
    expect(cvd.minRatio).toBeGreaterThanOrEqual(7.0);
    expect(describeColorName('#0D2B52', 'en')).toContain('Blue');
  });

  it('always includes both Alt-Text and Caption in composeShareText', () => {
    const payload = composeShareText({
      altText: 'Mountain sunrise. Text on image: "The Lord is my shepherd" — Psalm 23:1.',
      caption: '📖 Psalm 23:1\n\n"The Lord is my shepherd"',
    });
    expect(payload).toContain('Alt-Text:');
    expect(payload).toContain('Mountain sunrise');
    expect(payload).toContain('📖 Psalm 23:1');
  });

  it('injects UTF-8 PNG Description iTXt chunk before IEND', () => {
    // Minimal fake PNG header + IEND chunk
    const header = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ]);
    const out = injectPngDescription(header, 'Accessible verse card alt text');
    const ascii = new TextDecoder().decode(out);
    expect(ascii).toContain('iTXtDescription');
    expect(ascii).toContain('Accessible verse card alt text');
    expect(ascii.endsWith('IEND\ufffdB`\ufffd') || out.slice(-8)[0] === 0x49).toBe(true);
  });
});

describe('TTS voice gender and ALL-CAPS normalization', () => {
  it('never matches "female" as "male" and selects male voices over enhanced female ones', () => {
    expect(inferVoiceGender('Microsoft Aria Female')).toBe('female');
    expect(inferVoiceGender('Daniel (Enhanced)')).toBe('male');
    expect(inferVoiceGender('Luciana')).toBe('female');
    expect(inferVoiceGender('Felipe')).toBe('male');
    expect(
      inferVoiceGender(
        'Português (Brasil)',
        'com.apple.voice.compact.pt-BR.Felipe',
      ),
    ).toBe('male');

    expect(selectBestVoice([], 'pt', 'male').genderMatched).toBe(false);
    expect(
      selectBestVoice(
        [{ name: 'Google português do Brasil', lang: 'pt-BR' }],
        'pt',
        'male',
      ).genderMatched,
    ).toBe(false);

    const ptVoices = [
      { name: 'Luciana (Enhanced)', lang: 'pt-BR', localService: true },
      { name: 'Felipe', lang: 'pt-BR', localService: true },
    ];
    const malePick = selectBestVoice(ptVoices, 'pt', 'male');
    expect(malePick.voice?.name).toBe('Felipe');
    expect(malePick.genderMatched).toBe(true);
    expect(malePick.pitch).toBe(1.0);

    const femaleOnly = [{ name: 'Luciana', lang: 'pt-BR', localService: true }];
    const fallbackMale = selectBestVoice(femaleOnly, 'pt', 'male');
    expect(fallbackMale.voice?.name).toBe('Luciana');
    expect(fallbackMale.genderMatched).toBe(false);
    expect(fallbackMale.pitch).toBeLessThan(1.0);
  });

  it('normalizes ALL-CAPS verses cleanly so synthesizers speak words instead of spelling letters', () => {
    const ptCaps = 'O SENHOR É O MEU PASTOR, NADA ME FALTARÁ.';
    const ptNorm = normalizeTextForSpeech(ptCaps);
    expect(ptNorm).toBe('O Senhor é o meu pastor, nada me faltará.');
    expect(ptNorm.length).toBe(ptCaps.length);

    const enCaps = 'THE LORD GOD IS MY STRENGTH.';
    const enNorm = normalizeTextForSpeech(enCaps);
    expect(enNorm).toBe('The Lord God is my strength.');
    expect(enNorm.length).toBe(enCaps.length);

    const esCaps = 'JEHOVÁ ES MI PASTOR; NADA ME FALTARÁ.';
    const esNorm = normalizeTextForSpeech(esCaps);
    expect(esNorm).toBe('Jehová es mi pastor; nada me faltará.');
    expect(esNorm.length).toBe(esCaps.length);
  });

  it('expands scripture chapter:verse references cleanly across EN, PT, and ES speech', () => {
    expect(formatBibleReferencesForSpeech('Proverbs 3:5-6', 'en')).toBe(
      'Proverbs chapter 3 verses 5 to 6',
    );
    expect(formatBibleReferencesForSpeech('John 3:16', 'en')).toBe(
      'John chapter 3 verse 16',
    );
    expect(formatBibleReferencesForSpeech('1 Corinthians 13:4–7', 'en')).toBe(
      '1 Corinthians chapter 13 verses 4 to 7',
    );
    expect(formatBibleReferencesForSpeech('John 3:16-16', 'en')).toBe(
      'John chapter 3 verse 16',
    );

    expect(formatBibleReferencesForSpeech('Provérbios 3:5-6', 'pt')).toBe(
      'Provérbios capítulo 3 versículos 5 a 6',
    );
    expect(formatBibleReferencesForSpeech('João 3:16', 'pt')).toBe(
      'João capítulo 3 versículo 16',
    );

    expect(formatBibleReferencesForSpeech('Proverbios 3:5-6', 'es')).toBe(
      'Proverbios capítulo 3 versículos 5 a 6',
    );
    expect(formatBibleReferencesForSpeech('Juan 3:16', 'es')).toBe(
      'Juan capítulo 3 versículo 16',
    );

    // Idempotent when already expanded and handles ALL-CAPS normalization
    const expanded = formatBibleReferencesForSpeech('Proverbs 3:5-6', 'en');
    expect(formatBibleReferencesForSpeech(expanded, 'en')).toBe(expanded);
    expect(
      normalizeTextForSpeech(
        formatBibleReferencesForSpeech('PROVERBS 3:5-6', 'en'),
      ),
    ).toBe('Proverbs chapter 3 verses 5 to 6');

    expect(
      buildSpokenNarrationText(
        'Proverbs 3:5-6',
        'Trust in the Lord with all your heart.',
        'en',
      ),
    ).toBe(
      'Proverbs chapter 3 verses 5 to 6. Trust in the Lord with all your heart.',
    );
  });

  it('maps neural shareable TTS voice IDs across PT, EN, and ES', () => {
    expect(getNeuralVoiceId('en', 'female')).toBe('en_US-hfc_female-medium');
    expect(getNeuralVoiceId('en', 'male')).toBe('en_US-hfc_male-medium');
    expect(getNeuralVoiceId('es', 'female')).toBe('es_ES-mls_9972-low');
    expect(getNeuralVoiceId('es', 'male')).toBe('es_ES-davefx-medium');
    expect(getNeuralVoiceId('pt', 'male')).toBe('pt_BR-faber-medium');
    expect(getNeuralVoiceId('pt', 'female')).toBe('pt_BR-edresson-low');
    expect(getNeuralVoiceDisplayName('pt', 'male')).toContain('Male');
    expect(getNeuralVoiceDisplayName('en', 'male')).toContain('Male');
    expect(getNeuralVoiceDisplayName('es', 'male')).toContain('Male');
  });

  it('applies and removes 4-color highlights across single verses and ranges', () => {
    let map = setRangeHighlight({}, 43, 3, 16, 18, 'yellow');
    expect(map[highlightKey(43, 3, 16)]).toBe('yellow');
    expect(map[highlightKey(43, 3, 17)]).toBe('yellow');
    expect(map[highlightKey(43, 3, 18)]).toBe('yellow');

    map = setRangeHighlight(map, 43, 3, 17, 17, 'pink');
    expect(map[highlightKey(43, 3, 17)]).toBe('pink');

    map = setRangeHighlight(map, 19, 23, 1, 2, 'green');
    map = setRangeHighlight(map, 19, 23, 3, 4, 'blue');
    expect(map[highlightKey(19, 23, 1)]).toBe('green');
    expect(map[highlightKey(19, 23, 3)]).toBe('blue');

    map = setRangeHighlight(map, 43, 3, 16, 18, null);
    expect(map[highlightKey(43, 3, 16)]).toBeUndefined();
    expect(map[highlightKey(43, 3, 17)]).toBeUndefined();
    expect(map[highlightKey(43, 3, 18)]).toBeUndefined();
    expect(map[highlightKey(19, 23, 1)]).toBe('green');
  });

  it('computes even video dimensions capped for WhatsApp/H.264 compatibility', () => {
    const portrait = computeEvenVideoDimensions(1080, 1920, 1080);
    expect(portrait).toEqual({ width: 608, height: 1080 });
    expect(portrait.width % 2).toBe(0);
    expect(portrait.height % 2).toBe(0);

    const odd = computeEvenVideoDimensions(701, 351, 1080);
    expect(odd.width % 2).toBe(0);
    expect(odd.height % 2).toBe(0);
    expect(odd.width).toBeGreaterThanOrEqual(700);
    expect(odd.height).toBeGreaterThanOrEqual(350);
  });

  it('shares a single MP4 video or PNG with Alt-Text + Caption text and falls back to files-only when canShare rejects text', async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const canShareMock = vi.fn().mockReturnValue(true);
    const writeTextMock = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal('navigator', {
      share: shareMock,
      canShare: canShareMock,
      clipboard: { writeText: writeTextMock },
    });

    const linkClick = vi.fn();
    vi.stubGlobal('document', {
      createElement: vi.fn(() => ({ href: '', download: '', click: linkClick })),
      body: {
        appendChild: vi.fn(),
        removeChild: vi.fn(),
      },
    });
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();

    try {
      const pngBlob = new Blob([new Uint8Array([137, 80, 78, 71])], {
        type: 'image/png',
      });
      const audioBlob = new Blob([new Uint8Array([82, 73, 70, 70])], {
        type: 'audio/wav',
      });
      const videoBlob = new Blob([new Uint8Array(2048)], {
        type: 'video/mp4',
      });

      const videoRes = await shareVerseCard({
        pngBlob,
        filename: 'verse.png',
        videoBlob,
        videoFilename: 'verse.mp4',
        audioBlob,
        audioFilename: 'verse.wav',
        altText: 'Mountain sunrise',
        caption: 'Proverbs 3:5-6',
        reference: 'Proverbs 3:5-6',
      });

      expect(videoRes.outcome).toBe('shared');
      expect(videoRes.audioSharedInline).toBe(true);
      expect(videoRes.copiedText).toBe(true);
      expect(shareMock).toHaveBeenCalledTimes(1);
      const videoArg = shareMock.mock.calls[0]?.[0] as {
        files?: File[];
        text?: string;
        title?: string;
      };
      expect(videoArg.files).toHaveLength(1);
      expect(videoArg.files?.[0]?.type).toBe('video/mp4');
      expect(videoArg.text).toContain('Alt-Text:');
      expect(videoArg.text).toContain('Mountain sunrise');
      expect(videoArg.text).toContain('Proverbs 3:5-6');
      expect(videoArg.title).toBeUndefined();

      shareMock.mockClear();

      // Without videoBlob, shares ONLY image/png + text and downloads wav separately
      const imageFallbackRes = await shareVerseCard({
        pngBlob,
        filename: 'verse.png',
        audioBlob,
        audioFilename: 'verse.wav',
        altText: 'Mountain sunrise',
        caption: 'Proverbs 3:5-6',
        reference: 'Proverbs 3:5-6',
      });
      expect(imageFallbackRes.outcome).toBe('shared');
      expect(imageFallbackRes.audioSharedInline).toBe(false);
      expect(linkClick).toHaveBeenCalledTimes(1);
      const imageArg = shareMock.mock.calls[0]?.[0] as {
        files?: File[];
        text?: string;
        title?: string;
      };
      expect(imageArg.files).toHaveLength(1);
      expect(imageArg.files?.[0]?.type).toBe('image/png');
      expect(imageArg.text).toContain('Alt-Text:');
      expect(imageArg.text).toContain('Mountain sunrise');
      expect(imageArg.title).toBeUndefined();

      shareMock.mockClear();

      const audioRes = await shareAudioOnly({
        audioBlob,
        audioFilename: 'verse.wav',
        reference: 'Proverbs 3:5-6',
        shareText: 'Proverbs 3:5-6\n\nAlt-Text: Mountain sunrise',
      });
      expect(audioRes).toBe('shared');
      expect(shareMock).toHaveBeenCalledTimes(1);
      const audioArg = shareMock.mock.calls[0]?.[0] as {
        files?: File[];
        text?: string;
        title?: string;
      };
      expect(audioArg.files).toHaveLength(1);
      expect(audioArg.files?.[0]?.type).toBe('audio/wav');
      expect(audioArg.text).toContain('Alt-Text: Mountain sunrise');
      expect(audioArg.title).toBeUndefined();

      // Graceful fallback to { files } only when browser rejects { files, text }
      shareMock.mockClear();
      canShareMock.mockImplementation((data: ShareData) => !data.text);
      const filesOnlyRes = await shareVerseCard({
        pngBlob,
        filename: 'verse.png',
        videoBlob,
        videoFilename: 'verse.mp4',
        altText: 'Mountain sunrise',
        caption: 'Proverbs 3:5-6',
        reference: 'Proverbs 3:5-6',
      });
      expect(filesOnlyRes.outcome).toBe('shared');
      const filesOnlyArg = shareMock.mock.calls[0]?.[0] as {
        files?: File[];
        text?: string;
      };
      expect(filesOnlyArg.files).toHaveLength(1);
      expect(filesOnlyArg.files?.[0]?.type).toBe('video/mp4');
      expect(filesOnlyArg.text).toBeUndefined();
    } finally {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
      vi.unstubAllGlobals();
    }
  });
});
