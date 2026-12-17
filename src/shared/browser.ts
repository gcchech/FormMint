type ExtensionApi = typeof chrome;

const globalScope = globalThis as unknown as { browser?: ExtensionApi; chrome?: ExtensionApi };

export const ext: ExtensionApi = globalScope.browser ?? globalScope.chrome!;

export type BrowserFlavor = 'chromium' | 'firefox' | 'safari';

export function getBrowserFlavor(): BrowserFlavor {
  try {
    const baseUrl = ext.runtime.getURL('');
    if (baseUrl.startsWith('moz-extension://')) return 'firefox';
    if (baseUrl.startsWith('safari-web-extension://')) return 'safari';
  } catch {
    // Fall back to Chromium when the runtime is unavailable.
  }
  return 'chromium';
}

export function getShortcutsPageUrl(): string | null {
  const flavor = getBrowserFlavor();
  if (flavor === 'firefox') return 'about:addons';
  if (flavor === 'safari') return null;
  return 'chrome://extensions/shortcuts';
}
