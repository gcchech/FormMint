import { ext } from '../shared/browser';
import { COMMAND_MESSAGES, type ContentMessage } from '../shared/kinds';
import type { ScanAction, ScanEntry, ScanFramePayload, ScanFrameSummary } from '../shared/scan';

interface PendingScan {
  tabId: number;
  results: Array<ScanFramePayload & { frameId: number; tabId?: number }>;
  timer: ReturnType<typeof setTimeout> | null;
}

let scanSequence = 0;
const pendingScans = new Map<string, PendingScan>();

async function flashBadge(tabId: number): Promise<void> {
  try {
    await ext.action.setBadgeBackgroundColor({ tabId, color: '#b45309' });
    await ext.action.setBadgeText({ tabId, text: '!' });
    setTimeout(() => {
      void ext.action.setBadgeText({ tabId, text: '' }).catch(() => undefined);
    }, 1800);
  } catch {
    // The tab may have been closed already.
  }
}

async function inject(tabId: number, allFrames: boolean): Promise<void> {
  if (!allFrames) {
    await ext.scripting.executeScript({
      target: { tabId, allFrames: false },
      files: ['content.js'],
    });
    return;
  }
  try {
    await ext.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['content.js', 'scanner.js'],
    });
  } catch {
    // Restricted frames (e.g. cross-origin iframes) may reject allFrames injection; fall back to the top frame.
    await ext.scripting.executeScript({
      target: { tabId, allFrames: false },
      files: ['content.js', 'scanner.js'],
    });
  }
}

async function sendToTab(tabId: number, message: unknown): Promise<void> {
  try {
    await ext.tabs.sendMessage(tabId, message);
  } catch (error) {
    console.warn('[FormMint] 无法向页面发送消息：', error);
  }
}

function flushScan(requestId: string): void {
  const state = pendingScans.get(requestId);
  if (!state) return;
  pendingScans.delete(requestId);

  const frames = state.results.slice().sort((a, b) => a.frameId - b.frameId);
  const results: ScanEntry[] = [];

  frames.forEach((frame) => {
    const entries = Array.isArray(frame.entries) ? frame.entries : [];
    entries.forEach((entry) => {
      results.push({
        ...entry,
        scanId: frame.scanId,
        frameId: frame.frameId,
        frameLabel: frame.frameLabel,
        frameUrl: frame.frameUrl,
        frameError: frame.error,
        frameDebug: frame.debug,
      });
    });
  });

  results.sort((a, b) => (a.frameId ?? 0) - (b.frameId ?? 0) || a.localIndex - b.localIndex);
  results.forEach((entry, index) => {
    entry.globalIndex = index + 1;
  });

  const frameSummaries: ScanFrameSummary[] = frames.map((frame) => ({
    frameId: frame.frameId,
    frameLabel: frame.frameLabel,
    frameUrl: frame.frameUrl,
    count: Array.isArray(frame.entries) ? frame.entries.length : 0,
    error: frame.error,
    debug: frame.debug,
  }));

  void sendToTab(state.tabId, {
    type: 'FORM_MINT_SCAN_RESULTS',
    requestId,
    results,
    frames: frameSummaries,
  });
}

async function startScan(tabId: number | undefined, injectScripts = true): Promise<void> {
  if (typeof tabId !== 'number') return;
  const requestId = `scan-${Date.now()}-${++scanSequence}`;
  pendingScans.set(requestId, { tabId, results: [], timer: null });

  try {
    if (injectScripts) {
      await inject(tabId, true);
    }
    await sendToTab(tabId, { type: 'FORM_MINT_SCAN_START', requestId });
  } catch (error) {
    pendingScans.delete(requestId);
    console.warn('[FormMint] 无法启动页面扫描：', error);
    await flashBadge(tabId);
    return;
  }

  const state = pendingScans.get(requestId);
  if (!state) return;
  state.timer = setTimeout(() => flushScan(requestId), 3000);
}

async function openPicker(tabId: number | undefined): Promise<void> {
  if (typeof tabId !== 'number') return;
  try {
    await inject(tabId, false);
    await sendToTab(tabId, { type: 'FORM_MINT_OPEN_PICKER' });
  } catch (error) {
    console.warn('[FormMint] 无法在当前页面运行：', error);
    await flashBadge(tabId);
  }
}

async function directFill(tabId: number | undefined, message: ContentMessage): Promise<void> {
  if (typeof tabId !== 'number') return;
  try {
    await inject(tabId, false);
    await sendToTab(tabId, message);
  } catch (error) {
    console.warn('[FormMint] 无法在当前页面运行：', error);
    await flashBadge(tabId);
  }
}

ext.action.onClicked.addListener((tab) => {
  if (typeof tab?.id === 'number') void startScan(tab.id, true);
});

ext.commands?.onCommand?.addListener((command) => {
  if (command === 'open-scanner') {
    void (async () => {
      try {
        const [tab] = await ext.tabs.query({ active: true, lastFocusedWindow: true });
        await startScan(tab?.id, true);
      } catch (error) {
        console.warn('[FormMint] 无法获取活动标签页：', error);
      }
    })();
    return;
  }

  const message = COMMAND_MESSAGES[command];
  if (!message) return;
  void (async () => {
    try {
      const [tab] = await ext.tabs.query({ active: true, lastFocusedWindow: true });
      if (message.type === 'FORM_MINT_OPEN_PICKER') {
        await openPicker(tab?.id);
      } else {
        await directFill(tab?.id, message);
      }
    } catch (error) {
      console.warn('[FormMint] 无法获取活动标签页：', error);
    }
  })();
});

ext.runtime.onMessage.addListener((message: unknown, sender) => {
  if (!message || typeof message !== 'object') return;
  const msg = message as Record<string, unknown>;

  if (msg.type === 'FORM_MINT_SCAN_REQUEST') {
    const tabId = sender.tab?.id;
    if (typeof tabId === 'number') void startScan(tabId, true);
    return;
  }

  if (msg.type === 'FORM_MINT_SCAN_FRAME_RESULT') {
    const requestId = typeof msg.requestId === 'string' ? msg.requestId : '';
    const state = pendingScans.get(requestId);
    if (!state) return;
    const payload = msg.payload as ScanFramePayload;
    state.results.push({
      ...payload,
      frameId: sender.frameId ?? 0,
      tabId: sender.tab?.id,
    });
    if (state.timer !== null) clearTimeout(state.timer);
    state.timer = setTimeout(() => flushScan(requestId), 600);
    return;
  }

  if (msg.type === 'FORM_MINT_SCAN_FRAME_UPDATE') {
    const tabId = sender.tab?.id;
    if (typeof tabId === 'number') {
      void sendToTab(tabId, { type: 'FORM_MINT_SCAN_UPDATE', payload: msg.payload });
    }
    return;
  }

  if (msg.type === 'FORM_MINT_SCAN_ACTION') {
    const tabId = sender.tab?.id;
    if (typeof tabId !== 'number') return;
    const action = msg.action as ScanAction | undefined;
    if (action?.type === 'FORM_MINT_SCAN_CLOSE') {
      pendingScans.forEach((state, requestId) => {
        if (state.tabId !== tabId) return;
        if (state.timer !== null) clearTimeout(state.timer);
        pendingScans.delete(requestId);
      });
    }
    void sendToTab(tabId, { type: 'FORM_MINT_SCAN_ACTION', action });
    return;
  }

  if (msg.type === 'FORM_MINT_SCAN_FILL_RESULT') {
    const tabId = sender.tab?.id;
    if (typeof tabId === 'number') void sendToTab(tabId, message);
  }
});
