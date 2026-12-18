import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const contentScriptPath = path.resolve('dist/content.js');

async function installChromeMock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const store: Record<string, unknown> = {};
    const listeners: Array<
      (message: unknown, sender: unknown, sendResponse: (response?: unknown) => void) => void
    > = [];
    const chromeMock = {
      runtime: {
        onMessage: {
          addListener(listener: (typeof listeners)[number]) {
            listeners.push(listener);
          },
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
    (window as any).__fmMock = {
      store,
      setSettings(settings: unknown) {
        store.settings = settings;
      },
      send(message: unknown) {
        for (const listener of [...listeners]) listener(message, {}, () => undefined);
      },
    };
  });
}

async function openFixture(page: Page): Promise<void> {
  await installChromeMock(page);
  await page.goto('/');
  await page.evaluate(() => {
    document.body.innerHTML = `
      <style>
        body { margin: 24px; font-family: sans-serif; }
        .field { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; width: 420px; }
        .field > label { display: inline-block; width: 100px; flex: none; }
        .field input { flex: 1; min-width: 0; height: 28px; }
      </style>
      <div class="field"><label for="native-date">入住日期</label><input id="native-date" type="date" /></div>
      <div class="field"><label for="birth-text">出生日期</label><input id="birth-text" placeholder="YYYY年MM月DD日" /></div>
      <div class="field"><label for="compact-date">日期</label><input id="compact-date" placeholder="YYYYMMDD" /></div>
      <div class="field"><label for="mdy-date">日期</label><input id="mdy-date" placeholder="MM/DD/YYYY" /></div>
      <div class="field"><label for="slash-date">日期</label><input id="slash-date" placeholder="如 2025/03/18" /></div>
      <div class="field"><label for="existing-date">日期</label><input id="existing-date" value="2024/05/06" /></div>
      <div class="field"><label for="pattern-date">日期</label><input id="pattern-date" placeholder="请输入日期" pattern="\\d{8}" /></div>
      <div class="field"><label for="native-datetime">预约时间</label><input id="native-datetime" type="datetime-local" /></div>
      <div class="field"><label for="native-month">月份</label><input id="native-month" type="month" /></div>
      <div class="field"><label for="birth-native">出生日期</label><input id="birth-native" type="date" /></div>
    `;
  });
  await page.addScriptTag({ path: contentScriptPath });
}

async function openPickerOn(page: Page, selector: string): Promise<void> {
  await page.locator(selector).click();
  await page.evaluate(() => (window as any).__fmMock.send({ type: 'FORM_MINT_OPEN_PICKER' }));
  await expect(page.locator('.fm-panel')).toBeVisible();
}

function rowValue(page: Page, kind: string) {
  return page.locator(`.fm-row[data-kind="${kind}"] .fm-row-value`);
}

function localToday(): { year: string; month: string; day: string } {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return { year: String(now.getFullYear()), month: pad(now.getMonth() + 1), day: pad(now.getDate()) };
}

test('面板与直填按字段识别的日期格式生成并填入', async ({ page }) => {
  await openFixture(page);
  const { year, month, day } = localToday();
  const isoToday = `${year}-${month}-${day}`;

  await openPickerOn(page, '#native-date');
  await expect(page.locator('.fm-context-text')).toContainText('识别为「日期」');
  await expect(rowValue(page, 'date')).toHaveText(isoToday);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#native-date')).toHaveValue(isoToday);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已填入日期');
  await page.locator('.fm-toast-action').click();
  await expect(page.locator('#native-date')).toHaveValue('');

  await openPickerOn(page, '#birth-text');
  await expect(page.locator('.fm-context-text')).toContainText('识别为「出生日期」');
  await expect(rowValue(page, 'birthDate')).toHaveText(
    /^(?:19[7-9]\d|200[0-3])年\d{2}月\d{2}日$/,
  );
  await page.locator('.fm-row[data-kind="birthDate"]').click();
  await expect(page.locator('#birth-text')).toHaveValue(
    /^(?:19[7-9]\d|200[0-3])年\d{2}月\d{2}日$/,
  );

  await openPickerOn(page, '#compact-date');
  await expect(rowValue(page, 'date')).toHaveText(`${year}${month}${day}`);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#compact-date')).toHaveValue(`${year}${month}${day}`);

  await openPickerOn(page, '#mdy-date');
  await expect(rowValue(page, 'date')).toHaveText(`${month}/${day}/${year}`);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#mdy-date')).toHaveValue(`${month}/${day}/${year}`);

  await openPickerOn(page, '#slash-date');
  await expect(rowValue(page, 'date')).toHaveText(`${year}/${month}/${day}`);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#slash-date')).toHaveValue(`${year}/${month}/${day}`);

  await openPickerOn(page, '#existing-date');
  await expect(rowValue(page, 'date')).toHaveText(`${year}/${month}/${day}`);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#existing-date')).toHaveValue(`${year}/${month}/${day}`);

  await openPickerOn(page, '#pattern-date');
  await expect(rowValue(page, 'date')).toHaveText(`${year}${month}${day}`);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#pattern-date')).toHaveValue(`${year}${month}${day}`);

  await openPickerOn(page, '#native-datetime');
  await expect(page.locator('.fm-context-text')).toContainText('识别为「日期」');
  await expect(rowValue(page, 'date')).toHaveText(`${isoToday}T00:00`);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#native-datetime')).toHaveValue(`${isoToday}T00:00`);

  await openPickerOn(page, '#native-month');
  await expect(page.locator('.fm-context-text')).toContainText('识别为「日期」');
  await expect(rowValue(page, 'date')).toHaveText(`${year}-${month}`);
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#native-month')).toHaveValue(`${year}-${month}`);

  await openPickerOn(page, '#birth-native');
  await expect(page.locator('.fm-context-text')).toContainText('识别为「出生日期」');
  await expect(rowValue(page, 'birthDate')).toHaveText(/^(?:19[7-9]\d|200[0-3])-\d{2}-\d{2}$/);
  await page.locator('.fm-row[data-kind="birthDate"]').click();
  await expect(page.locator('#birth-native')).toHaveValue(
    /^(?:19[7-9]\d|200[0-3])-\d{2}-\d{2}$/,
  );
});

test('日期面板按 R 换一个生成非今天日期', async ({ page }) => {
  await openFixture(page);
  const { year, month, day } = localToday();
  const isoToday = `${year}-${month}-${day}`;

  await openPickerOn(page, '#native-date');
  await expect(rowValue(page, 'date')).toHaveText(isoToday);

  await page.keyboard.press('r');
  await expect(rowValue(page, 'date')).not.toHaveText(isoToday);
  await expect(rowValue(page, 'date')).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
});

test('日期测试模式：文本保留 0000 标记，原生日期控件回退为合法日期', async ({ page }) => {
  await openFixture(page);
  await page.evaluate(() =>
    (window as any).__fmMock.setSettings({
      version: 3,
      defaultMode: 'test',
      enabledKinds: ['date', 'birthDate'],
      disabledDomains: [],
    }),
  );

  await openPickerOn(page, '#native-date');
  await expect(rowValue(page, 'date')).toHaveText('1900-01-01');
  await page.locator('.fm-row[data-kind="date"]').click();
  await expect(page.locator('#native-date')).toHaveValue('1900-01-01');

  await openPickerOn(page, '#birth-text');
  await expect(rowValue(page, 'birthDate')).toHaveText('1900年01月01日');
  await page.locator('.fm-row[data-kind="birthDate"]').click();
  await expect(page.locator('#birth-text')).toHaveValue('1900年01月01日');

  await page.locator('.fm-toast-action').click();
  await expect(page.locator('#birth-text')).toHaveValue('');
});
