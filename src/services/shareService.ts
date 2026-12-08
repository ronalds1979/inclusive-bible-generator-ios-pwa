export function composeShareText(params: {
  altText: string;
  caption: string;
  shareMessageOverride?: string;
}): string {
  const cleanAlt = params.altText.trim();
  const cleanCaption = params.caption.trim();
  const cleanOverride = params.shareMessageOverride?.trim() ?? '';

  const lowerAlt = cleanAlt.toLowerCase();
  const labeledAlt = !cleanAlt
    ? ''
    : lowerAlt.startsWith('#') || lowerAlt.startsWith('alt-text')
      ? cleanAlt
      : `Alt-Text: ${cleanAlt}`;

  let combined = cleanOverride || cleanCaption;
  if (cleanAlt && !combined.includes(cleanAlt)) {
    combined = combined ? `${combined}\n\n${labeledAlt}` : labeledAlt;
  }
  if (cleanCaption && !combined.includes(cleanCaption)) {
    combined = combined ? `${combined}\n\n${cleanCaption}` : cleanCaption;
  }
  return combined.trim();
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall back to execCommand below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

export function triggerPngDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

export async function shareVerseCard(params: {
  pngBlob: Blob;
  filename: string;
  altText: string;
  caption: string;
  reference: string;
}): Promise<{ outcome: ShareOutcome; copiedText: boolean; shareText: string }> {
  const shareText = composeShareText({
    altText: params.altText,
    caption: params.caption,
  });

  // Always copy composed Alt-Text + caption to clipboard before opening share sheet
  // so users on iOS WhatsApp/Instagram have Alt-Text ready if a target strips text alongside files.
  const copiedText = await copyTextToClipboard(shareText);

  const file = new File([params.pngBlob], params.filename, {
    type: 'image/png',
  });

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files: [file] }));

  if (canShareFiles) {
    try {
      await navigator.share({
        files: [file],
        title: params.reference || 'Inclusive Bible',
        text: shareText,
      });
      return { outcome: 'shared', copiedText, shareText };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { outcome: 'cancelled', copiedText, shareText };
      }
      // Fall through to direct download on unsupported platforms
    }
  }

  triggerPngDownload(params.pngBlob, params.filename);
  return { outcome: 'downloaded', copiedText, shareText };
}
