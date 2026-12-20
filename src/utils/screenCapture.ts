// Screen capture for the "Ножницы" (Snipping) mode.
//
// Real capture: navigator.mediaDevices.getDisplayMedia() — the browser shows its own
// picker (entire screen / window / tab). The user must confirm it; the page can never
// capture the desktop silently. We grab one video frame and stop the stream at once.
//
// Fallback ("демо-кадр"): only when the API itself is unavailable or the context is not
// secure. A user cancellation/denial returns null and never creates a history entry.

export interface ScreenFrame {
  url: string; // JPEG data URL of the frame
  width: number;
  height: number;
  demo: boolean; // true = wallpaper fallback, NOT the real screen
  note: string; // human readable status shown to the user
}

export interface CropResult {
  dataUrl: string;
  width: number;
  height: number;
  bytes: number;
}

const MAX_FRAME_W = 2560;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

function wait(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

/** Demo frame: neutral generated gradient, never a photo/wallpaper. */
export async function makeDemoFrame(note: string): Promise<ScreenFrame> {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const c = document.createElement('canvas');
  c.width = vw;
  c.height = vh;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, vw, vh);
  g.addColorStop(0, '#0e1b30');
  g.addColorStop(0.55, '#142744');
  g.addColorStop(1, '#090f1e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);
  ctx.fillStyle = 'rgba(56,189,248,0.16)';
  ctx.beginPath();
  ctx.arc(vw * 0.78, vh * 0.22, Math.min(vw, vh) * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,184,107,0.13)';
  ctx.beginPath();
  ctx.arc(vw * 0.2, vh * 0.78, Math.min(vw, vh) * 0.18, 0, Math.PI * 2);
  ctx.fill();
  return { url: c.toDataURL('image/jpeg', 0.9), width: vw, height: vh, demo: true, note };
}

function waitForVideoFrame(video: HTMLVideoElement): Promise<void> {
  return new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 1500);
    const v = video as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
    };
    if (typeof v.requestVideoFrameCallback === 'function') {
      v.requestVideoFrameCallback(() => {
        clearTimeout(timeout);
        resolve();
      });
    } else {
      setTimeout(() => {
        clearTimeout(timeout);
        resolve();
      }, 300);
    }
  });
}

/**
 * Ask the browser for a screen picker, take exactly one frame, then release the stream.
 * Returns null on cancellation/denial; only an unavailable API produces a labelled demo frame.
 */
export async function captureScreenFrame(): Promise<ScreenFrame | null> {
  const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
  if (!window.isSecureContext || !md || typeof md.getDisplayMedia !== 'function') {
    return makeDemoFrame('Демо-кадр: браузер не даёт доступ к экрану (нужен Chrome или Edge)');
  }

  let stream: MediaStream;
  try {
    stream = await md.getDisplayMedia({
      video: { cursor: 'never' } as MediaTrackConstraints,
      audio: false,
    });
  } catch {
    // The system picker was cancelled or access was denied. Do not open the overlay
    // and do not create a history item; the caller will show an honest message.
    return null;
  }

  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    await waitForVideoFrame(video);
    await wait(60);

    let w = video.videoWidth;
    let h = video.videoHeight;
    if (!w || !h) throw new Error('empty frame');
    if (w > MAX_FRAME_W) {
      const k = MAX_FRAME_W / w;
      w = MAX_FRAME_W;
      h = Math.round(h * k);
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d')!.drawImage(video, 0, 0, w, h);
    video.srcObject = null;
    return {
      url: c.toDataURL('image/jpeg', 0.92),
      width: w,
      height: h,
      demo: false,
      note: 'Реальный снимок выбранного экрана или окна',
    };
  } catch {
    return null;
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}

/**
 * Crop a region given in VIEWPORT coordinates out of a frame.
 * The overlay shows the whole frame stretched over the viewport, so the mapping is
 * relative: viewport px -> frame px = px / viewport * frame size.
 */
export async function cropFrame(
  frameUrl: string,
  rect: { x: number; y: number; w: number; h: number },
  maxOutW = 1400
): Promise<CropResult> {
  const img = await loadImage(frameUrl);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const kx = img.naturalWidth / vw;
  const ky = img.naturalHeight / vh;
  const sx = Math.max(0, Math.round(rect.x * kx));
  const sy = Math.max(0, Math.round(rect.y * ky));
  const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round(rect.w * kx)));
  const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round(rect.h * ky)));
  const scale = sw > maxOutW ? maxOutW / sw : 1;
  const ow = Math.max(1, Math.round(sw * scale));
  const oh = Math.max(1, Math.round(sh * scale));
  const c = document.createElement('canvas');
  c.width = ow;
  c.height = oh;
  c.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, ow, oh);
  const dataUrl = c.toDataURL('image/jpeg', 0.88);
  return { dataUrl, width: ow, height: oh, bytes: Math.round((dataUrl.length - 23) * 0.75) };
}
