import {
  ASPECT_RATIOS,
  type VerseCardRenderConfig,
  type VerseFontFamily,
  type VerseTextStyleOptions,
} from '../types/verse';
import { hexToRgb, luminanceForHex } from './contrast';
import { injectPngDescription } from './pngMetadata';

const FONT_CSS_MAP: Record<VerseFontFamily, string> = {
  sans: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
  atkinsonHyperlegible: "'AtkinsonHyperlegible', system-ui, sans-serif",
  lexend: "'Lexend', 'AtkinsonHyperlegible', system-ui, sans-serif",
  playfairDisplay: "'PlayfairDisplay', Georgia, serif",
  lora: "'Lora', Georgia, serif",
  montserrat: "'Montserrat', system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  condensed:
    "'Avenir Next Condensed', 'Roboto Condensed', 'Helvetica Neue', system-ui, sans-serif",
  cursive: "'Snell Roundhand', 'Bradley Hand', 'Segoe Script', Georgia, serif",
  monospace: "'SF Mono', Menlo, 'Courier New', monospace",
};

const BUNDLED_FACE_NAME: Partial<Record<VerseFontFamily, string>> = {
  atkinsonHyperlegible: 'AtkinsonHyperlegible',
  lexend: 'Lexend',
  playfairDisplay: 'PlayfairDisplay',
  lora: 'Lora',
  montserrat: 'Montserrat',
};

const imageCache = new Map<string, HTMLImageElement>();

export async function loadImageElement(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!src.startsWith('blob:')) {
        imageCache.set(src, img);
      }
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function ensureFontReady(style: VerseTextStyleOptions): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const bundled = BUNDLED_FACE_NAME[style.fontFamily];
  if (bundled) {
    const weight = style.isBold ? '700' : '400';
    const fontStyle = style.isItalic ? 'italic' : 'normal';
    try {
      await Promise.all([
        document.fonts.load(`${fontStyle} ${weight} 24px "${bundled}"`),
        document.fonts.load(`normal 400 18px "${bundled}"`),
      ]);
    } catch {
      // proceed even if a variable/italic combination falls back cleanly
    }
  }
  await document.fonts.ready;
}

function buildFontString(
  sizePx: number,
  fontFamily: VerseFontFamily,
  weight: string | number,
  italic: boolean,
): string {
  const family = FONT_CSS_MAP[fontFamily] ?? FONT_CSS_MAP.sans;
  const style = italic ? 'italic ' : '';
  return `${style}${weight} ${sizePx}px ${family}`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  letterSpacingPx: number,
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  const measureWithSpacing = (segment: string): number => {
    const base = ctx.measureText(segment).width;
    if (!letterSpacingPx || segment.length <= 1) return base;
    return base + letterSpacingPx * (segment.length - 1);
  };

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (measureWithSpacing(candidate) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSpacedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: 'left' | 'center' | 'right',
  letterSpacingPx: number,
): void {
  if (!letterSpacingPx || Math.abs(letterSpacingPx) < 0.05) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) +
    letterSpacingPx * Math.max(0, chars.length - 1);

  let cursorX = x;
  if (align === 'center') cursorX = x - totalWidth / 2;
  else if (align === 'right') cursorX = x - totalWidth;

  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacingPx;
  }
}

export async function renderVerseCardToCanvas(
  canvas: HTMLCanvasElement,
  config: VerseCardRenderConfig,
  targetWidth?: number,
): Promise<void> {
  const spec = ASPECT_RATIOS[config.aspectRatio];
  const logicalWidth = 360;
  const logicalHeight = logicalWidth / spec.ratio;
  const renderWidth = targetWidth ?? spec.exportWidth;
  const renderHeight = Math.round(renderWidth / spec.ratio);
  const scale = renderWidth / logicalWidth;

  canvas.width = renderWidth;
  canvas.height = renderHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  await ensureFontReady(config.style);

  // 1. Background cover-fit image
  try {
    const img = await loadImageElement(config.bgSrc);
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
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, renderWidth, renderHeight);
  } catch {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, renderWidth, renderHeight);
  }

  // 2. Dim overlay
  if (config.dimOpacity > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, Math.min(0.85, config.dimOpacity))})`;
    ctx.fillRect(0, 0, renderWidth, renderHeight);
  }

  const fgRgb = hexToRgb(config.fontColor);
  const fgLum = luminanceForHex(config.fontColor);
  const darkText = fgLum < 0.4;
  const isVeryDarkText = fgLum < 0.25;

  // 3. Optional editorial frame inset border
  if (config.style.accent === 'frame') {
    const pad = 10 * scale;
    ctx.save();
    ctx.strokeStyle = `rgba(${fgRgb.r}, ${fgRgb.g}, ${fgRgb.b}, 0.45)`;
    ctx.lineWidth = 1.25 * scale;
    drawRoundedRectPath(
      ctx,
      pad,
      pad,
      renderWidth - pad * 2,
      renderHeight - pad * 2,
      4 * scale,
    );
    ctx.stroke();
    ctx.restore();
  }

  // 4. Compute text layout and fit inside safe card margins (scaled from 360px logical layout)
  const rawVerse = config.verseText.trim();
  const rawRef = config.reference.trim();
  const displayVerse = rawVerse || config.versePlaceholder || '';
  const displayRef = rawRef || config.refPlaceholder || '';

  const baseMaxWidth = (logicalWidth - 40 - 28) * scale; // horizontal margins + backdrop padding
  const maxContentHeight = (logicalHeight - 44) * scale;
  const letterSpacingPx =
    (config.style.fontFamily === 'condensed' && config.style.letterSpacing === 0
      ? -0.2
      : config.style.letterSpacing) * scale;

  const desiredVerseLogicalPx = config.fontSize * 0.66;
  let versePx = desiredVerseLogicalPx * scale;
  const minVersePx = Math.max(10 * scale, versePx * 0.42);

  let wrappedVerse: string[] = [];
  let refPx = Math.max(8 * scale, versePx * 0.52);
  let gapAfterVerse = 0;
  let totalBlockHeight = 0;

  const measureLayout = (candidateVersePx: number) => {
    const fontWeight = config.style.isBold ? 700 : 400;
    ctx.font = buildFontString(
      candidateVersePx,
      config.style.fontFamily,
      fontWeight,
      config.style.isItalic,
    );
    const vLines = wrapTextLines(
      ctx,
      displayVerse,
      baseMaxWidth,
      letterSpacingPx,
    );
    const vLineHeight = candidateVersePx * config.style.lineHeight;
    const vHeight = vLines.length * vLineHeight;

    const rPx = (candidateVersePx * 0.66) / 1.28;
    const dividerGap =
      config.style.accent === 'divider'
        ? Math.max(12 * scale, Math.min(24 * scale, candidateVersePx * 0.4))
        : 0;
    const refGap = displayRef
      ? Math.max(10 * scale, Math.min(20 * scale, candidateVersePx * 0.35))
      : 0;
    const rHeight = displayRef ? rPx * 1.25 : 0;

    return {
      vLines,
      vLineHeight,
      vHeight,
      rPx,
      dividerGap,
      refGap,
      rHeight,
      total: vHeight + dividerGap + refGap + rHeight,
    };
  };

  let layout = measureLayout(versePx);
  // Fit long passages cleanly without clipping
  let low = minVersePx;
  let high = versePx;
  if (layout.total > maxContentHeight) {
    for (let iter = 0; iter < 12; iter++) {
      const mid = (low + high) / 2;
      const probe = measureLayout(mid);
      if (probe.total <= maxContentHeight) {
        low = mid;
        layout = probe;
      } else {
        high = mid;
      }
    }
    versePx = low;
    layout = measureLayout(versePx);
  }

  wrappedVerse = layout.vLines;
  refPx = layout.rPx;
  gapAfterVerse = layout.dividerGap + layout.refGap;
  totalBlockHeight = layout.total;

  // Compute maximum line width so backdrop wraps snugly like FittedBox/Container
  const fontWeight = config.style.isBold ? 700 : 400;
  ctx.font = buildFontString(
    versePx,
    config.style.fontFamily,
    fontWeight,
    config.style.isItalic,
  );
  let maxTextWidth = 0;
  for (const line of wrappedVerse) {
    const w =
      ctx.measureText(line).width +
      Math.max(0, line.length - 1) * letterSpacingPx;
    if (w > maxTextWidth) maxTextWidth = w;
  }
  ctx.font = buildFontString(
    refPx,
    config.style.fontFamily,
    config.style.isBold ? 600 : 400,
    config.style.isItalic || !rawRef,
  );
  if (displayRef) {
    const rw = ctx.measureText(displayRef).width;
    if (rw > maxTextWidth) maxTextWidth = rw;
  }

  const padX =
    config.style.backdrop === 'scrim'
      ? 18 * scale
      : config.style.backdrop === 'none'
        ? 8 * scale
        : 16 * scale;
  const padY =
    config.style.backdrop === 'scrim'
      ? 16 * scale
      : config.style.backdrop === 'none'
        ? 6 * scale
        : 14 * scale;

  const boxWidth = Math.min(
    renderWidth - 28 * scale,
    Math.max(maxTextWidth + padX * 2, 120 * scale),
  );
  const boxHeight = totalBlockHeight + padY * 2;
  const boxX = (renderWidth - boxWidth) / 2;
  const centerY = renderHeight / 2 + config.yOffset * scale;
  const boxY = Math.max(
    14 * scale,
    Math.min(renderHeight - boxHeight - 14 * scale, centerY - boxHeight / 2),
  );

  // 5. Draw selected backdrop (scrim / frosted / solid)
  if (config.style.backdrop === 'scrim') {
    const cx = boxX + boxWidth / 2;
    const cy = boxY + boxHeight / 2;
    const rad = Math.max(boxWidth, boxHeight) * 0.68;
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
    if (darkText) {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.80)');
      grad.addColorStop(0.72, 'rgba(255, 255, 255, 0.46)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      grad.addColorStop(0.72, 'rgba(0, 0, 0, 0.42)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.save();
    drawRoundedRectPath(ctx, boxX, boxY, boxWidth, boxHeight, 18 * scale);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  } else if (config.style.backdrop === 'frosted') {
    ctx.save();
    drawRoundedRectPath(ctx, boxX, boxY, boxWidth, boxHeight, 14 * scale);
    ctx.clip();
    // Apply frosted blur over current canvas background inside the box
    ctx.filter = `blur(${10 * scale}px)`;
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = 'none';
    ctx.fillStyle = darkText
      ? 'rgba(255, 255, 255, 0.72)'
      : 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
    ctx.strokeStyle = darkText
      ? 'rgba(0, 0, 0, 0.14)'
      : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1 * scale;
    drawRoundedRectPath(ctx, boxX, boxY, boxWidth, boxHeight, 14 * scale);
    ctx.stroke();
    ctx.restore();
  } else if (config.style.backdrop === 'solid') {
    ctx.save();
    drawRoundedRectPath(ctx, boxX, boxY, boxWidth, boxHeight, 14 * scale);
    ctx.fillStyle = darkText
      ? 'rgba(255, 255, 255, 0.90)'
      : 'rgba(0, 0, 0, 0.78)';
    ctx.fill();
    ctx.strokeStyle = darkText
      ? 'rgba(0, 0, 0, 0.18)'
      : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1 * scale;
    ctx.stroke();
    ctx.restore();
  }

  // 6. Draw verse text, optional divider, and reference
  const align = config.style.textAlign;
  const anchorX =
    align === 'left'
      ? boxX + padX
      : align === 'right'
        ? boxX + boxWidth - padX
        : boxX + boxWidth / 2;

  ctx.save();
  ctx.textBaseline = 'top';
  ctx.fillStyle = `rgba(${fgRgb.r}, ${fgRgb.g}, ${fgRgb.b}, ${rawVerse ? 1 : 0.78})`;

  if (config.style.shadow === 'soft') {
    ctx.shadowColor = isVeryDarkText
      ? 'rgba(255,255,255,0.7)'
      : 'rgba(0,0,0,0.54)';
    ctx.shadowBlur = 8 * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = (isVeryDarkText ? 1.5 : 2) * scale;
  } else if (config.style.shadow === 'strong') {
    ctx.shadowColor = isVeryDarkText
      ? 'rgba(255,255,255,0.95)'
      : 'rgba(0,0,0,0.88)';
    ctx.shadowBlur = 12 * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = (isVeryDarkText ? 2 : 3) * scale;
  }

  ctx.font = buildFontString(
    versePx,
    config.style.fontFamily,
    fontWeight,
    config.style.isItalic,
  );

  let cursorY = boxY + padY;
  for (const line of wrappedVerse) {
    drawSpacedLine(ctx, line, anchorX, cursorY, align, letterSpacingPx);
    cursorY += layout.vLineHeight;
  }

  // Optional divider accent bar
  if (config.style.accent === 'divider' && displayRef) {
    const barWidth = 44 * scale;
    const barY = cursorY + layout.dividerGap * 0.5;
    const barX =
      align === 'left'
        ? boxX + padX
        : align === 'right'
          ? boxX + boxWidth - padX - barWidth
          : boxX + (boxWidth - barWidth) / 2;
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = `rgba(${fgRgb.r}, ${fgRgb.g}, ${fgRgb.b}, 0.6)`;
    drawRoundedRectPath(ctx, barX, barY, barWidth, 2 * scale, 1 * scale);
    ctx.fill();
    ctx.restore();
  }

  cursorY += gapAfterVerse;

  if (displayRef) {
    ctx.fillStyle = `rgba(${fgRgb.r}, ${fgRgb.g}, ${fgRgb.b}, ${rawRef ? 1 : 0.85})`;
    ctx.font = buildFontString(
      refPx,
      config.style.fontFamily,
      config.style.isBold ? 600 : 400,
      config.style.isItalic || !rawRef,
    );
    drawSpacedLine(ctx, displayRef, anchorX, cursorY, align, 0.4 * scale);
  }

  ctx.restore();
}

export async function exportVerseCardPngBlob(
  config: VerseCardRenderConfig,
  altText: string,
): Promise<Blob> {
  const offscreen = document.createElement('canvas');
  await renderVerseCardToCanvas(offscreen, config);

  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    offscreen.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas failed to export PNG blob.'));
      },
      'image/png',
      1.0,
    );
  });

  if (!altText.trim()) return rawBlob;
  const buf = new Uint8Array(await rawBlob.arrayBuffer());
  const annotated = injectPngDescription(buf, altText);
  const exactCopy = new Uint8Array(annotated.length);
  exactCopy.set(annotated);
  return new Blob([exactCopy], { type: 'image/png' });
}
