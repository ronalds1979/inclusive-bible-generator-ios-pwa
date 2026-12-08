import {
  ASPECT_RATIOS,
  type AspectRatioKey,
  type BackgroundBandMetrics,
  type BackgroundLuminanceProfile,
  type ContrastReport,
  type PresetColor,
  type VerseTextBackdrop,
  type VisionSimMode,
} from '../types/verse';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 255, g: 255, b: 255 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const clamp = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`.toUpperCase();
}

export function relativeLuminance(rgb: RgbColor): number {
  const channel = (v: number) => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function luminanceForHex(hex: string): number {
  return relativeLuminance(hexToRgb(hex));
}

export function computeWcagContrastRatio(lum1: number, lum2: number): number {
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function grayscaleRgbForLuminance(lum: number): RgbColor {
  const clamped = Math.max(0, Math.min(1, lum));
  const srgb =
    clamped <= 0.0031308
      ? clamped * 12.92
      : 1.055 * clamped ** (1 / 2.4) - 0.055;
  const ch = Math.max(0, Math.min(255, Math.round(srgb * 255)));
  return { r: ch, g: ch, b: ch };
}

export const VISION_COLOR_MATRICES: Readonly<
  Partial<Record<VisionSimMode, readonly number[]>>
> = {
  protanopia: [
    0.567, 0.433, 0.0, 0, 0,
    0.558, 0.442, 0.0, 0, 0,
    0.0, 0.242, 0.758, 0, 0,
    0, 0, 0, 1, 0,
  ],
  deuteranopia: [
    0.625, 0.375, 0.0, 0, 0,
    0.7, 0.3, 0.0, 0, 0,
    0.0, 0.3, 0.7, 0, 0,
    0, 0, 0, 1, 0,
  ],
  tritanopia: [
    0.95, 0.05, 0.0, 0, 0,
    0.0, 0.433, 0.567, 0, 0,
    0.0, 0.475, 0.525, 0, 0,
    0, 0, 0, 1, 0,
  ],
  grayscale: [
    0.2126, 0.7152, 0.0722, 0, 0,
    0.2126, 0.7152, 0.0722, 0, 0,
    0.2126, 0.7152, 0.0722, 0, 0,
    0, 0, 0, 1, 0,
  ],
};

export function simulateRgb(rgb: RgbColor, mode: VisionSimMode): RgbColor {
  const m = VISION_COLOR_MATRICES[mode];
  if (!m) return rgb;
  const nr = Math.max(0, Math.min(255, Math.round(m[0] * rgb.r + m[1] * rgb.g + m[2] * rgb.b)));
  const ng = Math.max(0, Math.min(255, Math.round(m[5] * rgb.r + m[6] * rgb.g + m[7] * rgb.b)));
  const nb = Math.max(0, Math.min(255, Math.round(m[10] * rgb.r + m[11] * rgb.g + m[12] * rgb.b)));
  return { r: nr, g: ng, b: nb };
}

export function worstCaseCvdContrast(
  fgHex: string,
  bgLuminance: number,
): { minRatio: number; worstMode: VisionSimMode } {
  const fgRgb = hexToRgb(fgHex);
  const bgRgb = grayscaleRgbForLuminance(bgLuminance);
  const modes: VisionSimMode[] = ['protanopia', 'deuteranopia', 'tritanopia'];
  let minRatio = Infinity;
  let worstMode: VisionSimMode = 'protanopia';

  for (const mode of modes) {
    const simFg = simulateRgb(fgRgb, mode);
    const simBg = simulateRgb(bgRgb, mode);
    const ratio = computeWcagContrastRatio(
      relativeLuminance(simFg),
      relativeLuminance(simBg),
    );
    if (ratio < minRatio) {
      minRatio = ratio;
      worstMode = mode;
    }
  }
  return { minRatio, worstMode };
}

export function suggestSafestTextColor(
  candidates: readonly PresetColor[],
  bgLuminance: number,
): { entry: PresetColor; guaranteedRatio: number } {
  const bgRgb = grayscaleRgbForLuminance(bgLuminance);
  let best = candidates[0];
  let bestRatio = -1;

  for (const candidate of candidates) {
    const fgRgb = hexToRgb(candidate.hex);
    const normalRatio = computeWcagContrastRatio(
      relativeLuminance(fgRgb),
      relativeLuminance(bgRgb),
    );
    const cvd = worstCaseCvdContrast(candidate.hex, bgLuminance).minRatio;
    const guaranteed = Math.min(normalRatio, cvd);
    if (guaranteed > bestRatio) {
      bestRatio = guaranteed;
      best = candidate;
    }
  }
  return { entry: best, guaranteedRatio: bestRatio };
}

export function pickBandLuminance(
  profile: BackgroundLuminanceProfile | null,
  yOffset: number,
  fontHex: string,
): number {
  if (!profile || profile.bands.length === 0) {
    return 0.18;
  }
  // yOffset range [-400..400] maps to [0..8] vertical band index
  const normalized = Math.max(0, Math.min(1, (yOffset + 220) / 440));
  const idx = Math.round(normalized * (profile.bands.length - 1));
  const band = profile.bands[idx] ?? profile.bands[Math.floor(profile.bands.length / 2)];
  const fgIsLight = luminanceForHex(fontHex) >= 0.45;
  // Blend mean with worst-case peak in that band so bright clouds or dark shadows behind text count
  return fgIsLight
    ? band.meanLum * 0.6 + band.maxLum * 0.4
    : band.meanLum * 0.6 + band.minLum * 0.4;
}

export function evaluateContrast(params: {
  fontHex: string;
  backdrop: VerseTextBackdrop;
  dimOpacity: number;
  yOffset: number;
  profile: BackgroundLuminanceProfile | null;
}): ContrastReport {
  const { fontHex, backdrop, dimOpacity, yOffset, profile } = params;
  const rawBgLum = pickBandLuminance(profile, yOffset, fontHex);
  // Apply background dim overlay: L_dimmed = L_bg * (1 - dim)^2.2 (approx sRGB darkening)
  const effectiveRawLum = rawBgLum * (1 - dimOpacity) ** 2.2;
  const fgLum = luminanceForHex(fontHex);
  const darkText = fgLum < 0.4;

  // Backdrop overlays blend background toward protective backing
  let effectiveBgLum = effectiveRawLum;
  if (backdrop === 'scrim') {
    const scrimLum = darkText ? 1.0 : 0.0;
    effectiveBgLum = effectiveRawLum * 0.35 + scrimLum * 0.65;
  } else if (backdrop === 'frosted') {
    const frostAlpha = darkText ? 0.72 : 0.42;
    const frostLum = darkText ? 1.0 : 0.0;
    effectiveBgLum = effectiveRawLum * (1 - frostAlpha) + frostLum * frostAlpha;
  } else if (backdrop === 'solid') {
    const solidAlpha = darkText ? 0.9 : 0.78;
    const solidLum = darkText ? 1.0 : 0.0;
    effectiveBgLum = effectiveRawLum * (1 - solidAlpha) + solidLum * solidAlpha;
  }

  const ratio = computeWcagContrastRatio(fgLum, effectiveBgLum);
  const { minRatio: cvdMinRatio, worstMode: worstCvdMode } =
    worstCaseCvdContrast(fontHex, effectiveBgLum);
  const effectiveRatio = Math.min(ratio, cvdMinRatio);
  const bgTone: 'dark' | 'mid' | 'light' =
    effectiveRawLum < 0.25 ? 'dark' : effectiveRawLum > 0.58 ? 'light' : 'mid';

  return {
    ratio,
    cvdMinRatio,
    worstCvdMode,
    passesAA: effectiveRatio >= 4.5,
    passesAAA: effectiveRatio >= 7.0,
    backdropAssistsContrast: backdrop !== 'none',
    effectiveRatio,
    bgTone,
  };
}

export function findBestVerticalPosition(
  profile: BackgroundLuminanceProfile | null,
  fontHex: string,
): number {
  if (!profile || profile.bands.length === 0) return 0;
  const fgLum = luminanceForHex(fontHex);
  let bestBandIdx = Math.floor(profile.bands.length / 2);
  let bestScore = -1;

  profile.bands.forEach((band, idx) => {
    // Penalize extreme edges slightly so text sits in balanced framing
    const centerPenalty = Math.abs(idx - (profile.bands.length - 1) / 2) * 0.08;
    const worstLum = fgLum >= 0.45 ? band.maxLum : band.minLum;
    const score = computeWcagContrastRatio(fgLum, worstLum) - centerPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestBandIdx = idx;
    }
  });

  const normalized = bestBandIdx / Math.max(1, profile.bands.length - 1);
  return Math.round((normalized * 440 - 220) / 10) * 10;
}

export function computeAutoDim(
  profile: BackgroundLuminanceProfile | null,
  yOffset: number,
  fontHex: string,
): number {
  const fgLum = luminanceForHex(fontHex);
  const bgLum = pickBandLuminance(profile, yOffset, fontHex);
  if (fgLum < 0.35) {
    // Dark ink needs bright background; reduce dim
    return 0;
  }
  for (let dim = 0; dim <= 0.85; dim += 0.05) {
    const dimmedLum = bgLum * (1 - dim) ** 2.2;
    if (computeWcagContrastRatio(fgLum, dimmedLum) >= 5.2) {
      return Number(dim.toFixed(2));
    }
  }
  return 0.75;
}

export function sampleBackgroundProfile(
  img: HTMLImageElement,
  aspectRatio: AspectRatioKey,
): BackgroundLuminanceProfile {
  const spec = ASPECT_RATIOS[aspectRatio];
  const sampleWidth = 144;
  const sampleHeight = Math.max(80, Math.round(sampleWidth / spec.ratio));
  const canvas = document.createElement('canvas');
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      overallMeanLum: 0.25,
      overallTone: 'dark',
      bands: Array.from({ length: 9 }, () => ({
        meanLum: 0.25,
        minLum: 0.2,
        maxLum: 0.3,
      })),
    };
  }

  // Cover-fit crop
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > spec.ratio) {
    sw = img.naturalHeight * spec.ratio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / spec.ratio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sampleWidth, sampleHeight);
  const data = ctx.getImageData(0, 0, sampleWidth, sampleHeight).data;

  const bandCount = 9;
  const bands: BackgroundBandMetrics[] = [];
  let totalLumSum = 0;
  let totalPixels = 0;

  for (let b = 0; b < bandCount; b++) {
    const yStart = Math.floor((b * sampleHeight) / bandCount);
    const yEnd = Math.floor(((b + 1) * sampleHeight) / bandCount);
    let sum = 0;
    let count = 0;
    let minLum = 1;
    let maxLum = 0;

    for (let y = yStart; y < yEnd; y++) {
      for (let x = 0; x < sampleWidth; x++) {
        const i = (y * sampleWidth + x) * 4;
        const lum = relativeLuminance({
          r: data[i],
          g: data[i + 1],
          b: data[i + 2],
        });
        sum += lum;
        count++;
        if (lum < minLum) minLum = lum;
        if (lum > maxLum) maxLum = lum;
      }
    }
    const meanLum = count > 0 ? sum / count : 0.25;
    totalLumSum += sum;
    totalPixels += count;
    bands.push({ meanLum, minLum, maxLum });
  }

  const overallMeanLum = totalPixels > 0 ? totalLumSum / totalPixels : 0.25;
  const overallTone =
    overallMeanLum < 0.25 ? 'dark' : overallMeanLum > 0.58 ? 'light' : 'mid';
  return { overallMeanLum, overallTone, bands };
}

export function describeColorName(hex: string, lang: string): string {
  const normLang = lang.toLowerCase().startsWith('pt')
    ? 'pt-BR'
    : lang.toLowerCase().startsWith('es')
      ? 'es'
      : 'en';
  const pick = (en: string, pt: string, es: string) =>
    normLang === 'pt-BR' ? pt : normLang === 'es' ? es : en;

  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  if (l >= 0.94) return pick('White', 'Branco', 'Blanco');
  if (l <= 0.1) return pick('Black', 'Preto', 'Negro');
  if (s <= 0.12) {
    if (l >= 0.72) return pick('Light Gray', 'Cinza Claro', 'Gris Claro');
    if (l <= 0.35) return pick('Dark Gray', 'Cinza Escuro', 'Gris Oscuro');
    return pick('Gray', 'Cinza', 'Gris');
  }

  const prefix =
    l >= 0.75
      ? pick('Light ', 'Claro ', 'Claro ')
      : l <= 0.3
        ? pick('Dark ', 'Escuro ', 'Oscuro ')
        : '';

  let base: string;
  if (h < 15 || h >= 345) base = pick('Red', 'Vermelho', 'Rojo');
  else if (h < 40) base = pick('Orange / Coral', 'Laranja / Coral', 'Naranja / Coral');
  else if (h < 65) base = pick('Gold / Yellow', 'Dourado / Amarelo', 'Dorado / Amarillo');
  else if (h < 160) base = pick('Green', 'Verde', 'Verde');
  else if (h < 200) base = pick('Teal / Cyan', 'Verde-Água / Ciano', 'Turquesa / Cian');
  else if (h < 255) base = pick('Blue', 'Azul', 'Azul');
  else if (h < 295) base = pick('Purple', 'Roxo', 'Morado');
  else base = pick('Pink / Magenta', 'Rosa / Magenta', 'Rosa / Magenta');

  if (normLang === 'en') return `${prefix}${base}`.trim();
  if (!prefix) return base;
  return `${base} ${prefix.trim().toLowerCase()}`;
}
