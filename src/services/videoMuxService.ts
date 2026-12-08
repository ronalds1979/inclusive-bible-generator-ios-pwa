export interface MuxedVideoResult {
  blob: Blob;
  filename: string;
}

const TARGET_SAMPLE_RATE = 44100;
const TARGET_CHANNELS = 2;
const AUDIO_TAIL_PAD_SECONDS = 0.35;
const MIN_VALID_MP4_BYTES = 1024;

export function computeEvenVideoDimensions(
  srcWidth: number,
  srcHeight: number,
  maxDimension = 1080,
): { width: number; height: number } {
  if (
    !Number.isFinite(srcWidth) ||
    !Number.isFinite(srcHeight) ||
    srcWidth <= 0 ||
    srcHeight <= 0
  ) {
    const safeMax = Math.max(2, Math.floor(maxDimension / 2) * 2);
    return { width: safeMax, height: safeMax };
  }

  const maxEven = Math.max(2, Math.floor(maxDimension / 2) * 2);
  const largest = Math.max(srcWidth, srcHeight);
  const scale = largest > maxDimension ? maxDimension / largest : 1;

  const toEven = (val: number) =>
    Math.min(maxEven, Math.max(2, Math.round((val * scale) / 2) * 2));

  return {
    width: toEven(srcWidth),
    height: toEven(srcHeight),
  };
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext ||
    null
  );
}

function getOfflineAudioContextConstructor():
  | typeof OfflineAudioContext
  | null {
  if (typeof window === 'undefined') return null;
  return (
    window.OfflineAudioContext ||
    (
      window as unknown as {
        webkitOfflineAudioContext?: typeof OfflineAudioContext;
      }
    ).webkitOfflineAudioContext ||
    null
  );
}

function renderOfflineContext(
  ctx: OfflineAudioContext,
): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    // Support both Promise-based and Safari legacy oncomplete APIs
    const maybePromise = ctx.startRendering();
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise.then(resolve, reject);
      return;
    }
    ctx.oncomplete = (e) => resolve(e.renderedBuffer);
  });
}

async function decodeAndResampleAudio(
  audioBlob: Blob,
  existingContext?: AudioContext | null,
): Promise<AudioBuffer> {
  const rawBuffer = await audioBlob.arrayBuffer();
  const AudioCtx = getAudioContextConstructor();
  const OfflineCtx = getOfflineAudioContextConstructor();
  if (!AudioCtx || !OfflineCtx) {
    throw new Error('Web Audio API unavailable');
  }

  let ownContext: AudioContext | null = null;
  const ctx =
    existingContext && existingContext.state !== 'closed'
      ? existingContext
      : (ownContext = new AudioCtx());

  try {
    const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));
    const totalLength = Math.max(
      TARGET_SAMPLE_RATE,
      Math.ceil((decoded.duration + AUDIO_TAIL_PAD_SECONDS) * TARGET_SAMPLE_RATE),
    );
    const offline = new OfflineCtx(
      TARGET_CHANNELS,
      totalLength,
      TARGET_SAMPLE_RATE,
    );

    // Ensure mono voices duplicate equally to L/R stereo channels at unity gain
    const stereoInput = offline.createBuffer(
      TARGET_CHANNELS,
      decoded.length,
      decoded.sampleRate,
    );
    const ch0 = decoded.getChannelData(0);
    const ch1 = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : ch0;
    stereoInput.copyToChannel(ch0, 0);
    stereoInput.copyToChannel(ch1, 1);

    const source = offline.createBufferSource();
    source.buffer = stereoInput;
    source.connect(offline.destination);
    source.start(0);

    return await renderOfflineContext(offline);
  } finally {
    if (ownContext && ownContext.state !== 'closed') {
      await ownContext.close().catch(() => {});
    }
  }
}

async function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to decode PNG blob'));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawOpaqueFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
): void {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
}

async function muxWithWebCodecs(
  canvas: HTMLCanvasElement,
  audioBuffer: AudioBuffer,
): Promise<Blob | null> {
  if (
    typeof VideoEncoder === 'undefined' ||
    typeof AudioEncoder === 'undefined' ||
    typeof VideoFrame === 'undefined' ||
    typeof AudioData === 'undefined'
  ) {
    return null;
  }

  const { width, height } = canvas;
  const fps = 2;
  const frameDurationUs = Math.round(1_000_000 / fps);

  const avcCandidates = [
    'avc1.42001f',
    'avc1.42E01E',
    'avc1.4d0028',
    'avc1.640028',
  ];
  let videoConfig: VideoEncoderConfig | null = null;
  for (const codec of avcCandidates) {
    const candidate: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate: 1_200_000,
      framerate: fps,
      avc: { format: 'avc' },
    };
    try {
      const support = await VideoEncoder.isConfigSupported(candidate);
      if (support.supported) {
        videoConfig = support.config ?? candidate;
        break;
      }
    } catch {
      // try next profile
    }
  }
  if (!videoConfig) return null;

  const audioCandidate: AudioEncoderConfig = {
    codec: 'mp4a.40.2',
    numberOfChannels: TARGET_CHANNELS,
    sampleRate: TARGET_SAMPLE_RATE,
    bitrate: 128_000,
  };
  let audioConfig: AudioEncoderConfig | null = null;
  try {
    const support = await AudioEncoder.isConfigSupported(audioCandidate);
    if (support.supported) {
      audioConfig = support.config ?? audioCandidate;
    }
  } catch {
    return null;
  }
  if (!audioConfig) return null;

  const { ArrayBufferTarget, Muxer } = await import('mp4-muxer');
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: TARGET_CHANNELS,
      sampleRate: TARGET_SAMPLE_RATE,
    },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encodeError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });
  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  try {
    videoEncoder.configure(videoConfig);
    audioEncoder.configure(audioConfig);

    const totalFrames = audioBuffer.length;
    const totalDurationUs = Math.round(
      (totalFrames / TARGET_SAMPLE_RATE) * 1_000_000,
    );
    const numVideoFrames = Math.max(
      2,
      Math.ceil(totalDurationUs / frameDurationUs),
    );

    for (let idx = 0; idx < numVideoFrames; idx++) {
      if (encodeError) throw encodeError;
      const frame = new VideoFrame(canvas, {
        timestamp: idx * frameDurationUs,
        duration: frameDurationUs,
      });
      try {
        videoEncoder.encode(frame, { keyFrame: idx % 4 === 0 });
      } finally {
        frame.close();
      }
    }

    const left = audioBuffer.getChannelData(0);
    const right =
      audioBuffer.numberOfChannels > 1
        ? audioBuffer.getChannelData(1)
        : left;
    const chunkSize = 1024;
    for (let offset = 0; offset < totalFrames; offset += chunkSize) {
      if (encodeError) throw encodeError;
      const frames = Math.min(chunkSize, totalFrames - offset);
      const planar = new Float32Array(frames * TARGET_CHANNELS);
      planar.set(left.subarray(offset, offset + frames), 0);
      planar.set(right.subarray(offset, offset + frames), frames);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: TARGET_SAMPLE_RATE,
        numberOfChannels: TARGET_CHANNELS,
        numberOfFrames: frames,
        timestamp: Math.round((offset / TARGET_SAMPLE_RATE) * 1_000_000),
        data: planar,
      });
      try {
        audioEncoder.encode(audioData);
      } finally {
        audioData.close();
      }
    }

    await Promise.all([videoEncoder.flush(), audioEncoder.flush()]);
    if (encodeError) throw encodeError;

    muxer.finalize();
    const outBlob = new Blob([target.buffer], { type: 'video/mp4' });
    return outBlob.size > MIN_VALID_MP4_BYTES ? outBlob : null;
  } finally {
    if (videoEncoder.state !== 'closed') videoEncoder.close();
    if (audioEncoder.state !== 'closed') audioEncoder.close();
  }
}

async function muxWithMediaRecorder(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  audioBuffer: AudioBuffer,
  existingContext?: AudioContext | null,
): Promise<Blob | null> {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof canvas.captureStream !== 'function'
  ) {
    return null;
  }

  const mp4Candidates = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'];
  const mimeType = mp4Candidates.find((m) => MediaRecorder.isTypeSupported(m));
  if (!mimeType) return null;

  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;

  let ownContext: AudioContext | null = null;
  const audioCtx =
    existingContext && existingContext.state !== 'closed'
      ? existingContext
      : (ownContext = new AudioCtx());

  let redrawInterval: number | null = null;
  let canvasStream: MediaStream | null = null;

  try {
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    const dest = audioCtx.createMediaStreamDestination();
    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(dest);

    canvasStream = canvas.captureStream(10);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 1_200_000,
      audioBitsPerSecond: 128_000,
    });

    const stopped = new Promise<void>((resolve, reject) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };
      recorder.onstop = () => resolve();
      recorder.onerror = () =>
        reject(new Error('MediaRecorder MP4 encoding failed'));
    });

    redrawInterval = window.setInterval(() => {
      drawOpaqueFrame(ctx, img, canvas.width, canvas.height);
    }, 120);

    recorder.start(250);
    source.start(0);

    await new Promise<void>((resolve) => {
      source.onended = () => {
        window.setTimeout(resolve, 200);
      };
    });

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    await stopped;

    const blob = new Blob(chunks, { type: 'video/mp4' });
    return blob.size > MIN_VALID_MP4_BYTES ? blob : null;
  } finally {
    if (redrawInterval !== null) window.clearInterval(redrawInterval);
    canvasStream?.getTracks().forEach((t) => t.stop());
    if (ownContext && ownContext.state !== 'closed') {
      await ownContext.close().catch(() => {});
    }
  }
}

export async function muxImageAndAudioToVideo(params: {
  pngBlob: Blob;
  audioBlob: Blob;
  filenameBase: string;
  audioContext?: AudioContext | null;
}): Promise<MuxedVideoResult | null> {
  if (typeof document === 'undefined') return null;

  const [img, audioBuffer] = await Promise.all([
    loadImageFromBlob(params.pngBlob),
    decodeAndResampleAudio(params.audioBlob, params.audioContext),
  ]);

  const { width, height } = computeEvenVideoDimensions(
    img.naturalWidth || 1080,
    img.naturalHeight || 1080,
    1080,
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawOpaqueFrame(ctx, img, width, height);

  let videoBlob: Blob | null = null;
  try {
    videoBlob = await muxWithWebCodecs(canvas, audioBuffer);
  } catch {
    videoBlob = null;
  }

  if (!videoBlob) {
    try {
      videoBlob = await muxWithMediaRecorder(
        canvas,
        ctx,
        img,
        audioBuffer,
        params.audioContext,
      );
    } catch {
      videoBlob = null;
    }
  }

  if (!videoBlob || videoBlob.size <= MIN_VALID_MP4_BYTES) {
    return null;
  }

  const safeBase = params.filenameBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/(^-|-$)/g, '');

  return {
    blob: videoBlob,
    filename: `inclusive-bible-${safeBase || 'verse'}.mp4`,
  };
}
