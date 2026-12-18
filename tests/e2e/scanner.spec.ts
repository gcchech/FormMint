import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const contentScriptPath = path.resolve('dist/content.js');
const scannerScriptPath = path.resolve('dist/scanner.js');

interface ScanEntryPayload {
  localIndex: number;
  scanId?: string;
  globalIndex?: number;
  controlType: string;
  kind: string | null;
  value: string;
  optionValue: string | null;
  checked: boolean | null;
  css: string;
}

async function installMock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const store: Record<string, unknown> = {};
    const listeners: Array<
      (message: unknown, sender: unknown, sendResponse: (response?: unknown) => void) => void
    > = [];
    const outbox: unknown[] = [];
    const chromeMock = {
      runtime: {
        onMessage: {
          addListener(listener: (typeof listeners)[number]) {
            listeners.push(listener);
          },
        },
        sendMessage(message: unknown) {
          outbox.push(message);
          return Promise.resolve();
        },
        getManifest() {
          return { version: '0.3.1' };
        },
      },
      storage: {
        sync: {
          async get(key: string | string[] | Record<string, unknown> | null | undefined) {
            if (key == null) return { ...store };
            if (typeof key === 'string') return key in store ? { [key]: store[key] } : {};
            if (Array.isArray(key)) {
              const out: Record<string, unknown> = {};
              for (const item of key) if (item in store) out[item] = store[item];
              return out;
            }
            const out: Record<string, unknown> = {};
            for (const item of Object.keys(key)) {
              out[item] = item in store ? store[item] : key[item];
            }
            return out;
          },
          async set(values: Record<string, unknown>) {
            Object.assign(store, values);
          },
        },
      },
    };
    (window as any).chrome = chromeMock;
    (window as any).__scanMock = {
      store,
      outbox,
      send(message: unknown) {
        for (const listener of [...listeners]) listener(message, {}, () => undefined);
      },
      clearOutbox() {
        outbox.length = 0;
      },
    };
  });
}

async function openFixture(page: Page): Promise<void> {
  await installMock(page);
  await page.goto('/');
  await page.evaluate(() => {
    document.body.innerHTML = `
      <style>
        body { margin: 24px; font-family: sans-serif; }
        .field { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; width: 360px; }
        .field > span, .field > label.field-label { display: inline-block; width: 96px; flex: none; }
        .field input[type="text"], .field input:not([type]), .field select, .field textarea { flex: 1; min-width: 0; }
      </style>
      <div class="field"><label class="field-label" for="scan-name">姓名</label><input id="scan-name" autocomplete="off" /></div>
      <div class="field">
        <label class="field-label" for="scan-edu">学历</label>
        <select id="scan-edu">
          <option value="">请选择</option>
          <option value="bk">本科</option>
          <option value="ss">硕士</option>
          <option value="bs">博士</option>
        </select>
      </div>
      <div class="field">
        <span>性别</span>
        <label><input type="radio" name="scan-gender" value="m" />男</label>
        <label><input type="radio" name="scan-gender" value="f" />女</label>
      </div>
      <div class="field">
        <label class="field-label" for="scan-agree">同意用户协议</label>
        <input id="scan-agree" type="checkbox" />
      </div>
      <div class="field"><label class="field-label" for="scan-bank">银行卡号</label><input id="scan-bank" autocomplete="off" /></div>
      <div class="field"><label class="field-label" for="scan-member">会员卡号</label><input id="scan-member" autocomplete="off" /></div>
      <div class="field"><label class="field-label" for="scan-project">项目简介</label><textarea id="scan-project" rows="2"></textarea></div>
      <div class="field"><label class="field-label" for="scan-date">入住日期</label><input id="scan-date" type="date" /></div>
      <div class="field"><label class="field-label" for="scan-birth">出生日期</label><input id="scan-birth" placeholder="YYYY年MM月DD日" /></div>
    `;
  });
  await page.addScriptTag({ path: contentScriptPath });
  await page.addScriptTag({ path: scannerScriptPath });
}

async function startScan(page: Page, requestId = 'req-1'): Promise<ScanEntryPayload[]> {
  await page.evaluate(() => (window as any).__scanMock.clearOutbox());
  await page.evaluate(
    (id) => (window as any).__scanMock.send({ type: 'FORM_MINT_SCAN_START', requestId: id }),
    requestId,
  );
  const payload = await page.evaluate(async (id) => {
    const outbox = (window as any).__scanMock.outbox as any[];
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const hit = outbox.find(
        (message) =>
          message?.type === 'FORM_MINT_SCAN_FRAME_RESULT' && message.requestId === id,
      );
      if (hit) return hit.payload;
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    throw new Error('扫描结果未返回');
  }, requestId);

  const results = (payload.entries as ScanEntryPayload[]).map((entry, index) => ({
    ...entry,
    scanId: payload.scanId,
    frameId: 0,
    frameLabel: payload.frameLabel,
    frameUrl: payload.frameUrl,
    globalIndex: index + 1,
  }));

  await page.evaluate(
    ({ id, results: aggregated, payload: framePayload }) => {
      (window as any).__scanMock.send({
        type: 'FORM_MINT_SCAN_RESULTS',
        requestId: id,
        results: aggregated,
        frames: [
          {
            frameId: 0,
            frameLabel: framePayload.frameLabel,
            frameUrl: framePayload.frameUrl,
            count: framePayload.entries.length,
          },
        ],
      });
    },
    { id: requestId, results, payload },
  );
  return results;
}

async function relayAction(page: Page, actionType: string): Promise<any> {
  const action = await page.evaluate(async (type) => {
    const outbox = (window as any).__scanMock.outbox as any[];
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const hit = outbox.find(
        (message) =>
          message?.type === 'FORM_MINT_SCAN_ACTION' && message.action?.type === type,
      );
      if (hit) {
        (window as any).__scanMock.clearOutbox();
        return hit.action;
      }
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    throw new Error(`未收到动作 ${type}`);
  }, actionType);
  await page.evaluate(
    (value) => (window as any).__scanMock.send({ type: 'FORM_MINT_SCAN_ACTION', action: value }),
    action,
  );
  return action;
}

async function relayFillResults(page: Page): Promise<void> {
  const fillResult = await page.evaluate(async () => {
    const outbox = (window as any).__scanMock.outbox as any[];
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const hit = outbox.find((message) => message?.type === 'FORM_MINT_SCAN_FILL_RESULT');
      if (hit) {
        (window as any).__scanMock.clearOutbox();
        return hit;
      }
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    throw new Error('未收到填入结果');
  });
  await page.evaluate((value) => (window as any).__scanMock.send(value), fillResult);
}

async function readForm(page: Page): Promise<Record<string, string | boolean>> {
  return page.evaluate(() => {
    const value = (selector: string) =>
      (document.querySelector(selector) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null)
        ?.value ?? '';
    return {
      name: value('#scan-name'),
      edu: value('#scan-edu'),
      member: value('#scan-member'),
      bank: value('#scan-bank'),
      note: value('#scan-project'),
      date: value('#scan-date'),
      birth: value('#scan-birth'),
      gender:
        (document.querySelector('input[name="scan-gender"]:checked') as HTMLInputElement | null)
          ?.value ?? '',
      agree:
        (document.querySelector('#scan-agree') as HTMLInputElement | null)?.checked ?? false,
    };
  });
}

function localTodayIso(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

test('整页扫描面板：枚举推荐、敏感字段保护、中文搜索、一键填入与撤销', async ({ page }) => {
  await openFixture(page);
  const results = await startScan(page);
  const isoToday = localTodayIso();
  expect(results).toHaveLength(9);

  const panel = page.locator('.fm-scan-panel');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.fm-scan-title')).toHaveText('FormMint · 表单控件识别');
  await expect(panel.locator('.fm-scan-stats')).toContainText(`共 ${results.length} 项`);
  await expect(panel.locator('.fm-scan-stats')).toContainText('来源 1 帧');
  await expect(panel.locator('.fm-scan-row')).toHaveCount(results.length);
  await expect(page.locator('.fm-scan-badge')).toHaveCount(results.length);

  const selectRow = panel.locator('.fm-scan-row', { hasText: '枚举规则：学历 → 本科' });
  await expect(selectRow).toHaveCount(1);
  await expect(selectRow).toContainText('选项: 请选择 / 本科 / 硕士 / 博士');
  await expect(selectRow).toContainText('推荐: 本科');

  const radioRow = panel.locator('.fm-scan-row', { hasText: '枚举规则：性别 → 男' });
  await expect(radioRow).toHaveCount(1);
  await expect(radioRow).toContainText('选项: 男 / 女');
  await expect(panel.locator('.fm-scan-row', { hasText: '单选' })).toHaveCount(1);

  const checkboxRow = panel.locator('.fm-scan-row', { hasText: '枚举规则：是否 → 勾选' });
  await expect(checkboxRow).toHaveCount(1);
  await expect(checkboxRow).toContainText('推荐: 勾选');

  const bankRow = panel.locator('.fm-scan-row', { hasText: 'CSS: #scan-bank' });
  await expect(bankRow).toHaveCount(1);
  await expect(bankRow.locator('.fm-scan-check')).toBeDisabled();
  await expect(bankRow).not.toContainText('推荐:');

  const memberRow = panel.locator('.fm-scan-row', { hasText: 'CSS: #scan-member' });
  await expect(memberRow).toHaveCount(1);
  await expect(memberRow.locator('.fm-scan-check')).toBeEnabled();
  await expect(memberRow).toContainText('推荐: VIP');

  const noteRow = panel.locator('.fm-scan-row', { hasText: 'CSS: #scan-project' });
  await expect(noteRow).toContainText('projectIntro');
  await expect(noteRow).toContainText('推荐:');

  const dateRow = panel.locator('.fm-scan-row', { hasText: 'CSS: #scan-date' });
  await expect(dateRow).toContainText('date');
  await expect(dateRow.locator('.fm-scan-value')).toContainText(`推荐: ${isoToday}`);

  const birthRow = panel.locator('.fm-scan-row', { hasText: 'CSS: #scan-birth' });
  await expect(birthRow).toContainText('birthDate');
  await expect(birthRow.locator('.fm-scan-value')).toContainText(
    /推荐: (?:19[7-9]\d|200[0-3])年\d{2}月\d{2}日/,
  );

  const search = panel.locator('.fm-scan-search');
  await search.fill('项目简介');
  await expect(panel.locator('.fm-scan-row')).toHaveCount(1);
  await expect(panel.locator('.fm-scan-row')).toContainText('CSS: #scan-project');
  await search.fill('没有这个类型');
  await expect(panel.locator('.fm-scan-row')).toHaveCount(0);
  await expect(panel.locator('.fm-scan-empty')).toContainText('没有符合筛选条件的元素');
  await panel.locator('.fm-scan-search-clear').click();
  await expect(panel.locator('.fm-scan-row')).toHaveCount(results.length);

  await panel.locator('.fm-scan-btn', { hasText: '一键填入全部' }).click();
  await relayAction(page, 'FORM_MINT_SCAN_FILL');
  await relayFillResults(page);
  await expect(page.locator('.fm-scan-toast')).toContainText(/已填入 \d+ 项/);
  await expect(page.locator('.fm-scan-toast-action')).toHaveText('撤销');

  const filled = await readForm(page);
  expect(String(filled.name).length).toBeGreaterThan(0);
  expect(filled.edu).toBe('bk');
  expect(String(filled.member)).toMatch(/^VIP\d{8}$/);
  expect(filled.bank).toBe('');
  expect(String(filled.note).length).toBeGreaterThan(40);
  expect(String(filled.note)).toContain('\n');
  expect(String(filled.date)).toBe(isoToday);
  expect(String(filled.birth)).toMatch(/^(?:19[7-9]\d|200[0-3])年\d{2}月\d{2}日$/);
  expect(filled.gender).toBe('m');
  expect(filled.agree).toBe(true);

  await page.locator('.fm-scan-toast-action').click();
  await relayAction(page, 'FORM_MINT_SCAN_UNDO');
  await expect(page.locator('.fm-scan-toast')).toContainText('已撤销');

  const restored = await readForm(page);
  expect(restored.name).toBe('');
  expect(restored.edu).toBe('');
  expect(restored.member).toBe('');
  expect(restored.bank).toBe('');
  expect(restored.note).toBe('');
  expect(restored.date).toBe('');
  expect(restored.birth).toBe('');
  expect(restored.gender).toBe('');
  expect(restored.agree).toBe(false);

  await panel.locator('.fm-scan-icon-btn').click();
  await expect(page.locator('.fm-scan-panel')).toHaveCount(0);
  await expect(page.locator('.fm-scan-badge')).toHaveCount(0);
});
