/// <reference types="vite/client" />

export {};

declare global {
  interface Window {
    /** Present only inside the Tauri desktop shell; never required by the web build. */
    __TAURI_INTERNALS__?: {
      invoke: <T>(command: string, args?: Record<string, unknown>) => Promise<T>;
    };
  }
}
