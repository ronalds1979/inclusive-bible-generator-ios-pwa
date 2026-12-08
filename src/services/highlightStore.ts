export type HighlightColor = 'yellow' | 'green' | 'pink' | 'blue';

export const HIGHLIGHT_COLORS: readonly HighlightColor[] = [
  'yellow',
  'green',
  'pink',
  'blue',
];

const HIGHLIGHTS_STORAGE_KEY = 'inclusive_bible_highlights_v1';

export function highlightKey(
  bookNr: number,
  chapter: number,
  verse: number,
): string {
  return `${bookNr}:${chapter}:${verse}`;
}

export function loadHighlights(): Record<string, HighlightColor> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(HIGHLIGHTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, HighlightColor> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'yellow' || v === 'green' || v === 'pink' || v === 'blue') {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveHighlights(map: Record<string, HighlightColor>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(HIGHLIGHTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function setRangeHighlight(
  map: Record<string, HighlightColor>,
  bookNr: number,
  chapter: number,
  startVerse: number,
  endVerse: number,
  color: HighlightColor | null,
): Record<string, HighlightColor> {
  const minV = Math.min(startVerse, endVerse);
  const maxV = Math.max(startVerse, endVerse);
  const next: Record<string, HighlightColor> = { ...map };
  for (let v = minV; v <= maxV; v++) {
    const key = highlightKey(bookNr, chapter, v);
    if (color === null) {
      delete next[key];
    } else {
      next[key] = color;
    }
  }
  return next;
}
