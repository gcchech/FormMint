import { chromium, expect, test } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { KIND_ORDER } from '../../src/shared/kinds';

const KIND_COUNT = KIND_ORDER.length;

test('扩展可加载，设置页可读取并保存配置', async () => {
  const extensionPath = path.resolve('dist');
  const userDataDir = mkdtempSync(path.join(os.tmpdir(), 'formmint-e2e-'));
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });

  try {
    let [serviceWorker] = context.serviceWorkers();
    if (!serviceWorker) {
      serviceWorker = await context.waitForEvent('serviceworker', { timeout: 15_000 });
    }
    const extensionId = new URL(serviceWorker.url()).host;
    expect(extensionId).toMatch(/^[a-p]{32}$/);

    const commandShortcuts = await serviceWorker.evaluate(async () => {
      const commands = await chrome.commands.getAll();
      return Object.fromEntries(commands.map((command) => [command.name ?? '', command.shortcut ?? '']));
    });
    expect(Object.keys(commandShortcuts).filter((name) => name !== '_execute_action')).toHaveLength(9);
    // Linux 上 Alt+1/2 被浏览器占用为切换标签页，扩展改用 Alt+Shift+1/2
    const linux = process.platform === 'linux';
    expect(commandShortcuts['open-scanner']).toBe('Alt+Shift+S');
    expect(commandShortcuts['open-picker']).toBe('Alt+S');
    expect(commandShortcuts['fill-mobile']).toBe(linux ? 'Alt+Shift+1' : 'Alt+1');
    expect(commandShortcuts['fill-email']).toBe(linux ? 'Alt+Shift+2' : 'Alt+2');
    expect(commandShortcuts['fill-id-card']).toBe('');
    expect(commandShortcuts['fill-name']).toBe('');

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/options.html`);
    await expect(page.locator('h1')).toHaveText('FormMint');
    await expect(page.locator('.kind-card')).toHaveCount(KIND_COUNT);
    await expect(page.locator('.shortcut-row')).toHaveCount(9);
    await expect(page.locator('.mode-card[data-mode="realistic"]')).toHaveClass(/is-active/);

    const kindSearch = page.locator('#kind-search');
    const kindEmpty = page.locator('#kind-empty');
    await expect(kindEmpty).toBeHidden();
    await kindSearch.fill('学号');
    const matchedKinds = page.locator('.kind-card');
    await expect(matchedKinds.first()).toBeVisible();
    expect(await matchedKinds.count()).toBeGreaterThan(0);
    expect(await matchedKinds.count()).toBeLessThan(KIND_COUNT);
    await expect(page.locator('.kind-card[data-kind="studentId"]')).toHaveCount(1);
    await kindSearch.fill('不存在的类型名');
    await expect(page.locator('.kind-card')).toHaveCount(0);
    await expect(kindEmpty).toBeVisible();
    await kindSearch.fill('');
    await expect(page.locator('.kind-card')).toHaveCount(KIND_COUNT);
    await expect(kindEmpty).toBeHidden();

    await page.locator('.mode-card[data-mode="test"]').click();
    await expect(page.locator('.mode-card[data-mode="test"]')).toHaveClass(/is-active/);
    await expect(page.locator('#save-status')).toContainText('已保存');

    const stored = await page.evaluate(async () => {
      const result = await chrome.storage.sync.get('settings');
      return result.settings as { defaultMode?: string; enabledKinds?: string[] };
    });
    expect(stored.defaultMode).toBe('test');
    expect(stored.enabledKinds).toHaveLength(KIND_COUNT);

    const domainInput = page.locator('#disabled-domains');
    await domainInput.fill('https://Bank.Example.com/path\nsub.example.com');
    await domainInput.blur();
    await expect(domainInput).toHaveValue('bank.example.com\nsub.example.com');
    await expect(page.locator('#save-status')).toContainText('已保存');

    const storedWithDomains = await page.evaluate(async () => {
      const result = await chrome.storage.sync.get('settings');
      return result.settings as { disabledDomains?: string[] };
    });
    expect(storedWithDomains.disabledDomains).toEqual(['bank.example.com', 'sub.example.com']);

    const kindToggle = page.locator('.kind-card[data-kind="landline"] input');
    await kindToggle.uncheck();
    await expect(kindToggle).not.toBeChecked();
    const storedAfterToggle = await page.evaluate(async () => {
      const result = await chrome.storage.sync.get('settings');
      return result.settings as { enabledKinds?: string[] };
    });
    expect(storedAfterToggle.enabledKinds).not.toContain('landline');
    expect(storedAfterToggle.enabledKinds).toHaveLength(KIND_COUNT - 1);
  } finally {
    await context.close();
    rmSync(userDataDir, { recursive: true, force: true });
  }
});
