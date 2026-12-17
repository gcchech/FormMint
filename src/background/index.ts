import { ext } from '../shared/browser';
import { COMMAND_MESSAGES, type ContentMessage } from '../shared/kinds';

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

async function runInTab(tabId: number, message: ContentMessage): Promise<void> {
  try {
    await ext.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await ext.tabs.sendMessage(tabId, message);
  } catch (error) {
    console.warn('[FormMint] 无法在当前页面运行：', error);
    await flashBadge(tabId);
  }
}

ext.action.onClicked.addListener((tab) => {
  if (typeof tab.id === 'number') {
    void runInTab(tab.id, { type: 'FORM_MINT_OPEN_PICKER' });
  }
});

ext.commands?.onCommand?.addListener((command) => {
  const message = COMMAND_MESSAGES[command];
  if (!message) return;
  void (async () => {
    try {
      const [tab] = await ext.tabs.query({ active: true, lastFocusedWindow: true });
      if (typeof tab?.id === 'number') {
        await runInTab(tab.id, message);
      }
    } catch (error) {
      console.warn('[FormMint] 无法获取当前标签页：', error);
    }
  })();
});
