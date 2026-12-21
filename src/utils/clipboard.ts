type TauriInvoke = <T>(command: string, args?: Record<string, unknown>) => Promise<T>;

function tauriInvoke(): TauriInvoke | null {
  const internals = (window as Window & { __TAURI_INTERNALS__?: { invoke?: TauriInvoke } }).__TAURI_INTERNALS__;
  return typeof internals?.invoke === 'function' ? internals.invoke : null;
}

export function isTauriRuntime(): boolean {
  return tauriInvoke() !== null;
}

/** Read text only when explicitly requested (never polls in the background). */
export async function readTextOS(): Promise<string | null> {
  const invoke = tauriInvoke();
  if (!invoke) return null;
  try {
    const text = await invoke<string>('plugin:clipboard-manager|read_text', {});
    return typeof text === 'string' ? text : null;
  } catch {
    return null;
  }
}

export async function copyTextOS(text: string): Promise<boolean> {
  // Prefer the native Tauri clipboard plugin when running inside the desktop shell.
  const invoke = tauriInvoke();
  if (invoke) {
    try {
      await invoke('plugin:clipboard-manager|write_text', { text });
      return true;
    } catch {
      // Fall through to the browser API if the native command is unavailable.
    }
  }
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.setAttribute('readonly', '');
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function copyImageOS(dataUrl: string): Promise<boolean> {
  try {
    // Always encode as PNG before writing to the OS clipboard.
    const img = new Image();
    img.src = dataUrl;
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
    });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d')!.drawImage(img, 0, 0);
    const pngBlob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (!pngBlob) throw new Error('no blob');
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      return true;
    }
  } catch {
    // The caller reports an honest failure instead of a false success.
  }
  return false;
}

/** Opens the image in an external editor on Windows; in the browser it downloads the file. */
export async function editImageOS(dataUrl: string, editor: string, filename = 'screenshot.png'): Promise<boolean> {
  const invoke = tauriInvoke();
  if (invoke) {
    try {
      await invoke('steklo_edit_image', { dataUrl, editor });
      return true;
    } catch {
      return false;
    }
  }
  downloadDataUrl(dataUrl, filename);
  return true;
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
