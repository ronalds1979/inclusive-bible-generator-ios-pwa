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

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function triggerPngDownload(blob: Blob, filename: string): void {
  triggerBlobDownload(blob, filename);
}

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

export async function shareVerseCard(params: {
  pngBlob: Blob;
  filename: string;
  audioBlob?: Blob;
  audioFilename?: string;
  altText: string;
  caption: string;
  reference: string;
}): Promise<{
  outcome: ShareOutcome;
  copiedText: boolean;
  shareText: string;
  audioSharedInline: boolean;
}> {
  const shareText = composeShareText({
    altText: params.altText,
    caption: params.caption,
  });

  // Clipboard best-effort copy (non-blocking if gesture sensitive)
  const copiedText = await copyTextToClipboard(shareText);

  const imageFile = new File([params.pngBlob], params.filename, {
    type: 'image/png',
  });
  const audioFile =
    params.audioBlob && params.audioFilename
      ? new File([params.audioBlob], params.audioFilename, {
          type: 'audio/wav',
        })
      : null;

  const multiFiles = audioFile ? [imageFile, audioFile] : [imageFile];
  const canShareMulti =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files: multiFiles }));

  if (canShareMulti) {
    try {
      await navigator.share({
        files: multiFiles,
        title: params.reference || 'Inclusive Bible',
        text: shareText,
      });
      return {
        outcome: 'shared',
        copiedText,
        shareText,
        audioSharedInline: Boolean(audioFile),
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          outcome: 'cancelled',
          copiedText,
          shareText,
          audioSharedInline: false,
        };
      }
      // Fall through if browser rejected multi-file payload
    }
  }

  // Fallback when browser only permits sharing a single file or no file sharing
  if (audioFile) {
    triggerBlobDownload(audioFile, audioFile.name);
  }

  const canShareSingle =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files: [imageFile] }));

  if (canShareSingle) {
    try {
      await navigator.share({
        files: [imageFile],
        title: params.reference || 'Inclusive Bible',
        text: shareText,
      });
      return {
        outcome: 'shared',
        copiedText,
        shareText,
        audioSharedInline: false,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          outcome: 'cancelled',
          copiedText,
          shareText,
          audioSharedInline: false,
        };
      }
    }
  }

  triggerBlobDownload(params.pngBlob, params.filename);
  return {
    outcome: 'downloaded',
    copiedText,
    shareText,
    audioSharedInline: false,
  };
}

export async function shareAudioOnly(params: {
  audioBlob: Blob;
  audioFilename: string;
  reference: string;
  shareText: string;
}): Promise<ShareOutcome> {
  const audioFile = new File([params.audioBlob], params.audioFilename, {
    type: 'audio/wav',
  });
  const canShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files: [audioFile] }));

  if (canShare) {
    try {
      await navigator.share({
        files: [audioFile],
        title: params.reference || 'Inclusive Bible Audio',
        text: params.shareText,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  triggerBlobDownload(params.audioBlob, params.audioFilename);
  return 'downloaded';
}
