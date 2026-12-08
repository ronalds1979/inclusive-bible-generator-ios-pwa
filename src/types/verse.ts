export type UiLang =
  | 'Português (Brasil)'
  | 'English (US/UK)'
  | 'Español (España)';

export type BibleLang = 'pt' | 'en' | 'es';

export type AspectRatioKey = '1:1' | '3:4' | '9:16' | '4:3';

export interface AspectRatioSpec {
  key: AspectRatioKey;
  label: string;
  ratio: number; // width / height
  exportWidth: number;
  exportHeight: number;
}

export const ASPECT_RATIOS: Record<AspectRatioKey, AspectRatioSpec> = {
  '1:1': {
    key: '1:1',
    label: '1:1',
    ratio: 1,
    exportWidth: 1080,
    exportHeight: 1080,
  },
  '3:4': {
    key: '3:4',
    label: '3:4',
    ratio: 3 / 4,
    exportWidth: 1080,
    exportHeight: 1440,
  },
  '9:16': {
    key: '9:16',
    label: '9:16',
    ratio: 9 / 16,
    exportWidth: 1080,
    exportHeight: 1920,
  },
  '4:3': {
    key: '4:3',
    label: '4:3',
    ratio: 4 / 3,
    exportWidth: 1440,
    exportHeight: 1080,
  },
};

export type VerseFontFamily =
  | 'sans'
  | 'atkinsonHyperlegible'
  | 'lexend'
  | 'playfairDisplay'
  | 'lora'
  | 'montserrat'
  | 'serif'
  | 'condensed'
  | 'cursive'
  | 'monospace';

export type VerseTextShadow = 'none' | 'soft' | 'strong';
export type VerseTextBackdrop = 'none' | 'scrim' | 'frosted' | 'solid';
export type VerseCardAccent = 'none' | 'divider' | 'frame';
export type VerseTextAlign = 'left' | 'center' | 'right';

export interface VerseTextStyleOptions {
  fontFamily: VerseFontFamily;
  isBold: boolean;
  isItalic: boolean;
  shadow: VerseTextShadow;
  textAlign: VerseTextAlign;
  backdrop: VerseTextBackdrop;
  accent: VerseCardAccent;
  lineHeight: number;
  letterSpacing: number;
}

export const DEFAULT_STYLE_OPTIONS: VerseTextStyleOptions = {
  fontFamily: 'playfairDisplay',
  isBold: true,
  isItalic: false,
  shadow: 'soft',
  textAlign: 'center',
  backdrop: 'none',
  accent: 'divider',
  lineHeight: 1.3,
  letterSpacing: 0,
};

export interface PresetColor {
  hex: string;
  localeKey: string;
}

export const PRESET_COLORS: readonly PresetColor[] = [
  { hex: '#FFFFFF', localeKey: 'color_white' },
  { hex: '#FFD54F', localeKey: 'color_gold' },
  { hex: '#FFF8E1', localeKey: 'color_cream' },
  { hex: '#81D4FA', localeKey: 'color_sky_blue' },
  { hex: '#FFAB91', localeKey: 'color_coral' },
  { hex: '#0D2B52', localeKey: 'color_deep_navy' },
  { hex: '#000000', localeKey: 'color_black' },
];

export interface StylePreset {
  key: string;
  options: VerseTextStyleOptions;
}

export const STYLE_PRESETS: readonly StylePreset[] = [
  {
    key: 'preset_editorial',
    options: {
      fontFamily: 'playfairDisplay',
      isBold: true,
      isItalic: false,
      shadow: 'soft',
      textAlign: 'center',
      backdrop: 'none',
      accent: 'divider',
      lineHeight: 1.3,
      letterSpacing: 0,
    },
  },
  {
    key: 'preset_minimal',
    options: {
      fontFamily: 'montserrat',
      isBold: true,
      isItalic: false,
      shadow: 'soft',
      textAlign: 'left',
      backdrop: 'none',
      accent: 'none',
      lineHeight: 1.25,
      letterSpacing: 0,
    },
  },
  {
    key: 'preset_devotional',
    options: {
      fontFamily: 'lora',
      isBold: false,
      isItalic: true,
      shadow: 'none',
      textAlign: 'center',
      backdrop: 'frosted',
      accent: 'none',
      lineHeight: 1.4,
      letterSpacing: 0,
    },
  },
  {
    key: 'preset_wcag',
    options: {
      fontFamily: 'sans',
      isBold: true,
      isItalic: false,
      shadow: 'none',
      textAlign: 'center',
      backdrop: 'solid',
      accent: 'none',
      lineHeight: 1.35,
      letterSpacing: 0,
    },
  },
  {
    key: 'preset_hyperlegible',
    options: {
      fontFamily: 'atkinsonHyperlegible',
      isBold: true,
      isItalic: false,
      shadow: 'none',
      textAlign: 'left',
      backdrop: 'scrim',
      accent: 'none',
      lineHeight: 1.4,
      letterSpacing: 0.2,
    },
  },
  {
    key: 'preset_dyslexia',
    options: {
      fontFamily: 'lexend',
      isBold: false,
      isItalic: false,
      shadow: 'none',
      textAlign: 'left',
      backdrop: 'solid',
      accent: 'none',
      lineHeight: 1.5,
      letterSpacing: 0.4,
    },
  },
];

export type VisionSimMode =
  | 'normal'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'grayscale'
  | 'lowVisionBlur';

export interface BibleVersion {
  id: string;
  name: string;
  bollsCode?: string;
}

export interface BibleSearchResult {
  bookName: string;
  bookNumber: number;
  chapter: number;
  verse: number;
  reference: string;
  text: string;
}

export interface BackgroundBandMetrics {
  meanLum: number;
  minLum: number;
  maxLum: number;
}

export interface BackgroundLuminanceProfile {
  overallMeanLum: number;
  overallTone: 'dark' | 'mid' | 'light';
  bands: BackgroundBandMetrics[]; // 9 vertical bands from top (0) to bottom (8)
}

export interface ContrastReport {
  ratio: number;
  cvdMinRatio: number;
  worstCvdMode: VisionSimMode;
  passesAA: boolean;
  passesAAA: boolean;
  backdropAssistsContrast: boolean;
  effectiveRatio: number;
  bgTone: 'dark' | 'mid' | 'light';
}

export interface VerseCardRenderConfig {
  verseText: string;
  reference: string;
  bgSrc: string;
  aspectRatio: AspectRatioKey;
  dimOpacity: number;
  fontSize: number;
  fontColor: string;
  yOffset: number; // -400 .. 400 in 360px logical card space (scaled cleanly on export)
  style: VerseTextStyleOptions;
  isPlaceholderVerse?: boolean;
  isPlaceholderRef?: boolean;
  versePlaceholder?: string;
  refPlaceholder?: string;
}
