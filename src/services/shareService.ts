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

function canShareFiles(files: File[]): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    files.length === 0 ||
    files.some((f) => f.size <= 0)
  ) {
    return false;
  }
  if (!navigator.canShare) return true;
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

function startClipboardCopy(text: string): Promise<boolean> {
  if (
    !text ||
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.writeText
  ) {
    return Promise.resolve(false);
  }
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

export async function shareVerseCard(params: {
  pngBlob: Blob;
  filename: string;
  videoBlob?: Blob;
  videoFilename?: string;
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

  // Omit `title` and `text` when sharing media files so iOS Safari UIActivityViewController
  // treats the payload strictly as media attachments, and invoke navigator.share() before
  // any await so user gesture activation never expires.
  // Priority 1: Single MP4 video (image + audio muxed) — accepted natively by WhatsApp/Messages/Instagram.
  if (
    params.videoBlob &&
    params.videoBlob.size > 1024 &&
    params.videoFilename
  ) {
    const videoFile = new File([params.videoBlob], params.videoFilename, {
      type: params.videoBlob.type || 'video/mp4',
    });
    if (canShareFiles([videoFile])) {
      try {
        const sharePromise = navigator.share({ files: [videoFile] });
        const copyPromise = startClipboardCopy(shareText);
        await sharePromise;
        return {
          outcome: 'shared',
          copiedText: await copyPromise,
          shareText,
          audioSharedInline: true,
        };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return {
            outcome: 'cancelled',
            copiedText: false,
            shareText,
            audioSharedInline: false,
          };
        }
      }
    }

    const copiedText = await copyTextToClipboard(shareText);
    triggerBlobDownload(params.videoBlob, params.videoFilename);
    return {
      outcome: 'downloaded',
      copiedText,
      shareText,
      audioSharedInline: true,
    };
  }

  // Priority 2: Single PNG image — never pass heterogeneous [PNG, WAV] arrays to navigator.share,
  // which causes WhatsApp on iOS to reject the attachment and error with "Can't send empty message".
  const imageFile = new File([params.pngBlob], params.filename, {
    type: 'image/png',
  });
  if (params.audioBlob && params.audioBlob.size > 0 && params.audioFilename) {
    triggerBlobDownload(params.audioBlob, params.audioFilename);
  }

  if (canShareFiles([imageFile])) {
    try {
      const sharePromise = navigator.share({ files: [imageFile] });
      const copyPromise = startClipboardCopy(shareText);
      await sharePromise;
      return {
        outcome: 'shared',
        copiedText: await copyPromise,
        shareText,
        audioSharedInline: false,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          outcome: 'cancelled',
          copiedText: false,
          shareText,
          audioSharedInline: false,
        };
      }
    }
  }

  const copiedText = await copyTextToClipboard(shareText);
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

  if (canShareFiles([audioFile])) {
    try {
      const sharePromise = navigator.share({ files: [audioFile] });
      void startClipboardCopy(params.shareText);
      await sharePromise;
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  await copyTextToClipboard(params.shareText);
  triggerBlobDownload(params.audioBlob, params.audioFilename);
  return 'downloaded';
}
