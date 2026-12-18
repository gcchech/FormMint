import { expect, test, type Locator, type Page } from '@playwright/test';
import path from 'node:path';
import { KIND_ORDER } from '../../src/shared/kinds';

const contentScriptPath = path.resolve('dist/content.js');
const KIND_COUNT = KIND_ORDER.length;

interface FormState {
  form: Record<string, string>;
  nativeForm: Record<string, string>;
}

type ExtensionNamespace = 'chrome' | 'browser';

async function installChromeMock(page: Page, namespace: ExtensionNamespace = 'chrome'): Promise<void> {
  await page.addInitScript((namespace) => {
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
    const w = window as any;
    w.__fmMock = {
      store,
      setSettings(settings: unknown) {
        store.settings = settings;
      },
      send(message: unknown) {
        for (const listener of [...listeners]) listener(message, {}, () => undefined);
      },
    };
    try {
      Object.defineProperty(window, namespace, {
        value: chromeMock,
        configurable: true,
        writable: true,
      });
    } catch {
      w[namespace] = chromeMock;
    }
  }, namespace);
}

async function openDemo(page: Page, namespace: ExtensionNamespace = 'chrome'): Promise<void> {
  await installChromeMock(page, namespace);
  await page.goto('/');
  await page.waitForSelector('[data-field="mobile"] input');
  await page.addScriptTag({ path: contentScriptPath });
}

async function setSettings(page: Page, settings: Record<string, unknown>): Promise<void> {
  await page.evaluate((value) => (window as any).__fmMock.setSettings(value), settings);
}

async function openPicker(page: Page): Promise<void> {
  await page.evaluate(() => (window as any).__fmMock.send({ type: 'FORM_MINT_OPEN_PICKER' }));
}

async function directFill(page: Page, kind: string): Promise<void> {
  await page.evaluate(
    (value) => (window as any).__fmMock.send({ type: 'FORM_MINT_FILL', kind: value }),
    kind,
  );
}

async function readState(page: Page): Promise<FormState> {
  return JSON.parse(await page.getByTestId('state').innerText()) as FormState;
}

async function expectFocused(locator: Locator): Promise<void> {
  await expect
    .poll(() => locator.evaluate((el) => el === document.activeElement))
    .toBe(true);
}

test('面板按字段推荐手机号、填入 Element Plus 表单项并同步 Vue 状态，且可撤销', async ({ page }) => {
  await openDemo(page);
  const input = page.locator('[data-field="mobile"] input');
  await input.click();
  await openPicker(page);

  const panel = page.locator('.fm-panel.fm-visible');
  await expect(panel).toBeVisible();
  await expectFocused(input);

  const fieldBox = await input.boundingBox();
  const panelBox = await panel.boundingBox();
  expect(fieldBox).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(panelBox!.x).toBeGreaterThan(fieldBox!.x + fieldBox!.width);

  const firstRow = panel.locator('.fm-row').first();
  await expect(firstRow).toHaveAttribute('data-kind', 'mobile');
  await expect(firstRow).toContainText('推荐');
  const preview = await firstRow.locator('.fm-row-value').innerText();
  expect(preview).toMatch(/^1[3-9]\d{9}$/);

  await page.keyboard.press('Enter');
  await expect(page.locator('.fm-panel')).toHaveCount(0);
  await expect(input).toHaveValue(preview);
  await expectFocused(input);

  let state = await readState(page);
  expect(state.form.mobile).toBe(preview);
  expect(state.form.name).toBe('');

  const toast = page.locator('.fm-toast.fm-visible');
  await expect(toast).toContainText('已填入手机号');
  await toast.locator('.fm-toast-action').click();

  await expect(input).toHaveValue('');
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已撤销上一次填入');
  state = await readState(page);
  expect(state.form.mobile).toBe('');
});

test('面板内 Tab 切换拟真/测试模式，R 换一个，数字键快速选择填入', async ({ page }) => {
  await openDemo(page);

  const idInput = page.locator('[data-field="idCard"] input');
  await idInput.click();
  await openPicker(page);
  const panel = page.locator('.fm-panel.fm-visible');
  await expect(panel).toBeVisible();

  const firstRow = panel.locator('.fm-row').first();
  await expect(firstRow).toHaveAttribute('data-kind', 'idCard');
  await expect(firstRow).toContainText('推荐');
  const realisticId = await firstRow.locator('.fm-row-value').innerText();
  expect(realisticId).toMatch(/^\d{17}[\dX]$/);

  await page.keyboard.press('Tab');
  await expect(panel).toHaveAttribute('data-mode', 'test');
  const testId = await firstRow.locator('.fm-row-value').innerText();
  expect(testId).toMatch(/^TEST-ID-\d{6}$/);

  await page.keyboard.press('Enter');
  await expect(idInput).toHaveValue(testId);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已填入身份证号（测试模式）');
  let state = await readState(page);
  expect(state.form.idCard).toBe(testId);

  const emailInput = page.locator('[data-field="email"] input');
  await emailInput.click();
  await openPicker(page);
  await expect(page.locator('.fm-panel.fm-visible')).toBeVisible();
  const emailPanel = page.locator('.fm-panel.fm-visible');
  const emailFirst = emailPanel.locator('.fm-row').first();
  await expect(emailFirst).toHaveAttribute('data-kind', 'email');

  const firstEmail = await emailFirst.locator('.fm-row-value').innerText();
  await page.keyboard.press('r');
  const regenerated = await emailFirst.locator('.fm-row-value').innerText();
  expect(regenerated).not.toBe(firstEmail);
  expect(regenerated).toMatch(/@example\.(com|net|org)$/);

  const secondRow = emailPanel.locator('.fm-row').nth(1);
  const secondKind = await secondRow.getAttribute('data-kind');
  const secondPreview = await secondRow.locator('.fm-row-value').innerText();
  await page.keyboard.press('2');

  await expect(emailInput).toHaveValue(secondPreview);
  state = await readState(page);
  expect(secondKind).toBe('name');
  expect(state.form.email).toBe(secondPreview);
  expect(state.form.name).toBe('');
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已填入姓名');
});

test('右侧栏字段空间不足时面板翻转到左侧，Esc 与点击外部可关闭', async ({ page }) => {
  await openDemo(page);
  const input = page.locator('#native-name');
  await input.click();
  await openPicker(page);

  const panel = page.locator('.fm-panel.fm-visible');
  await expect(panel).toBeVisible();
  const fieldBox = await input.boundingBox();
  const panelBox = await panel.boundingBox();
  expect(fieldBox).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(fieldBox!.x);
  expect(panelBox!.x).toBeGreaterThanOrEqual(8);
  expect(panelBox!.y).toBeGreaterThanOrEqual(8);
  expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(720 - 8 + 1);

  await page.keyboard.press('Escape');
  await expect(page.locator('.fm-panel')).toHaveCount(0);

  await openPicker(page);
  await expect(page.locator('.fm-panel.fm-visible')).toBeVisible();
  await page.locator('.hero h1').click();
  await expect(page.locator('.fm-panel')).toHaveCount(0);
});

test('直填快捷键覆盖全部 7 种类型，Element Plus 表单的 v-model 状态全部同步', async ({ page }) => {
  await openDemo(page);
  const fields = [
    { field: 'name', kind: 'name', key: 'name', selector: 'input' },
    { field: 'mobile', kind: 'mobile', key: 'mobile', selector: 'input' },
    { field: 'landline', kind: 'landline', key: 'landline', selector: 'input' },
    { field: 'email', kind: 'email', key: 'email', selector: 'input' },
    { field: 'idCard', kind: 'idCard', key: 'idCard', selector: 'input' },
    { field: 'address', kind: 'address', key: 'address', selector: 'textarea' },
    { field: 'creditCode', kind: 'creditCode', key: 'creditCode', selector: 'input' },
  ];

  for (const entry of fields) {
    const input = page.locator(`[data-field="${entry.field}"] ${entry.selector}`);
    await input.click();
    await directFill(page, entry.kind);
    await expect
      .poll(async () => await input.inputValue(), { message: `${entry.kind} should fill the field` })
      .not.toBe('');
    const value = await input.inputValue();
    await expect
      .poll(async () => (await readState(page)).form[entry.key], {
        message: `${entry.kind} should sync to Vue state`,
      })
      .toBe(value);
    console.log(`${entry.kind}: ${value}`);
  }

  const state = await readState(page);
  expect(state.form.mobile).toMatch(/^1[3-9]\d{9}$/);
  expect(state.form.email).toMatch(/@example\.(com|net|org)$/);
  expect(state.form.idCard).toMatch(/^\d{17}[\dX]$/);
  expect(state.form.creditCode).toMatch(/^[0-9A-HJ-NPQRTUWXY]{18}$/);
  expect(state.form.address.length).toBeGreaterThan(15);
});

test('直填遵循测试模式、停用类型和禁用域名配置', async ({ page }) => {
  await openDemo(page);
  await setSettings(page, {
    defaultMode: 'test',
    enabledKinds: ['name', 'email', 'idCard', 'address', 'creditCode', 'landline'],
    disabledDomains: [],
  });

  const nativeEmail = page.locator('#native-email');
  await nativeEmail.click();
  await directFill(page, 'email');
  await expect
    .poll(async () => await nativeEmail.inputValue())
    .toMatch(/^test\.[a-z]+\.[a-z]+\d+@example\.test$/);
  const testEmail = await nativeEmail.inputValue();
  expect((await readState(page)).nativeForm.email).toBe(testEmail);

  const nativeName = page.locator('#native-name');
  await nativeName.click();
  await directFill(page, 'name');
  await expect.poll(async () => await nativeName.inputValue()).toMatch(/^测试用户|^演示联系人/);
  const testName = await nativeName.inputValue();
  expect((await readState(page)).nativeForm.name).toBe(testName);

  await directFill(page, 'mobile');
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('「手机号」已在设置中停用');
  await expect(nativeName).toHaveValue(testName);

  await setSettings(page, {
    defaultMode: 'realistic',
    enabledKinds: ['name', 'mobile', 'email', 'idCard', 'address', 'creditCode', 'landline'],
    disabledDomains: ['127.0.0.1'],
  });
  await openPicker(page);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('当前网站已在 FormMint 设置中禁用');
  await expect(page.locator('.fm-panel')).toHaveCount(0);

  await directFill(page, 'email');
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('当前网站已在 FormMint 设置中禁用');
  await expect(nativeEmail).toHaveValue(testEmail);
});

test('密码等敏感字段受保护，未聚焦输入框时给出提示', async ({ page }) => {
  await openDemo(page);

  const password = page.locator('#native-password');
  await password.click();
  await openPicker(page);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('敏感字段不会被填充');
  await expect(page.locator('.fm-panel')).toHaveCount(0);

  await directFill(page, 'idCard');
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('敏感字段不会被填充');
  await expect(password).toHaveValue('');

  await page.locator('.hero h1').click();
  await openPicker(page);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('请先把光标放在输入框中');
  await expect(page.locator('.fm-panel')).toHaveCount(0);
});

test('仅暴露 browser 命名空间的宿主环境也能正常填充并同步状态', async ({ page }) => {
  await openDemo(page, 'browser');
  const input = page.locator('[data-field="mobile"] input');
  await input.click();
  await directFill(page, 'mobile');

  await expect
    .poll(async () => await input.inputValue())
    .toMatch(/^1[3-9]\d{9}$/);
  const value = await input.inputValue();
  await expect.poll(async () => (await readState(page)).form.mobile).toBe(value);
});

test('长文本：textarea 推荐并填入多段文案，空文本域优先展示长文本，单行输入自动压平', async ({ page }) => {
  await openDemo(page);
  await page.evaluate(() => {
    const container = document.createElement('div');
    container.id = 'long-text-fields';
    container.style.cssText =
      'position: fixed; top: 16px; left: 16px; z-index: 50; width: 420px; padding: 10px; background: #fff; border: 1px solid #dbe3e9; border-radius: 12px; display: flex; flex-direction: column; gap: 8px;';
    container.innerHTML = `
      <div class="el-form-item">
        <label class="el-form-item__label" for="lt-news">新闻正文</label>
        <textarea id="lt-news" rows="2"></textarea>
      </div>
      <div class="el-form-item">
        <label class="el-form-item__label" for="lt-project">项目简介</label>
        <textarea id="lt-project" rows="2"></textarea>
      </div>
      <div class="el-form-item">
        <label class="el-form-item__label" for="lt-bio">个人简介</label>
        <textarea id="lt-bio" rows="2"></textarea>
      </div>
      <textarea id="lt-empty" rows="2" aria-label="自定义字段"></textarea>
      <div class="el-form-item">
        <label class="el-form-item__label" for="lt-single">项目简介</label>
        <input id="lt-single" autocomplete="off" />
      </div>
    `;
    document.body.append(container);
  });

  const takePreview = async (panel: Locator): Promise<string> => {
    const text = await panel.locator('.fm-row').first().locator('.fm-row-value').textContent();
    return text ?? '';
  };

  // 新闻正文：推荐正确、行带“长文本”标签，Tab 切换测试模式后填入
  const news = page.locator('#lt-news');
  await news.click();
  await openPicker(page);
  let panel = page.locator('.fm-panel.fm-visible');
  await expect(panel).toBeVisible();
  let firstRow = panel.locator('.fm-row').first();
  await expect(firstRow).toHaveAttribute('data-kind', 'newsContent');
  await expect(firstRow).toContainText('推荐');
  await expect(firstRow).toContainText('长文本');
  const realisticNews = await takePreview(panel);
  expect(realisticNews.length).toBeGreaterThan(80);
  expect(realisticNews).toContain('\n\n');
  expect(realisticNews).not.toMatch(/TEST|测试/);

  await page.keyboard.press('Tab');
  await expect(panel).toHaveAttribute('data-mode', 'test');
  const testNews = await takePreview(panel);
  expect(testNews).toMatch(/^【测试新闻正文】TEST-NEWS-\d{6}/);
  await page.keyboard.press('Enter');
  await expect(page.locator('.fm-panel')).toHaveCount(0);
  await expect(news).toHaveValue(testNews);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已填入新闻正文（测试模式）');

  const cases = [
    { selector: '#lt-project', kind: 'projectIntro', label: '项目简介' },
    { selector: '#lt-bio', kind: 'personalBio', label: '个人简介' },
  ];
  for (const entry of cases) {
    const input = page.locator(entry.selector);
    await input.click();
    await openPicker(page);
    panel = page.locator('.fm-panel.fm-visible');
    await expect(panel).toBeVisible();
    firstRow = panel.locator('.fm-row').first();
    await expect(firstRow).toHaveAttribute('data-kind', entry.kind);
    await expect(firstRow).toContainText('推荐');
    const preview = await takePreview(panel);
    expect(preview.length).toBeGreaterThan(80);
    expect(preview).toContain('\n\n');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue(preview);
    await expect(page.locator('.fm-toast.fm-visible')).toContainText(`已填入${entry.label}`);
  }

  // 无关键字的 textarea：长文本类型排在最前且不误报“推荐”
  const emptyArea = page.locator('#lt-empty');
  await emptyArea.click();
  await openPicker(page);
  panel = page.locator('.fm-panel.fm-visible');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.fm-context-text')).toHaveText('选择要填入的数据类型');
  firstRow = panel.locator('.fm-row').first();
  await expect(firstRow).toHaveAttribute('data-kind', 'longText');
  await expect(firstRow).not.toContainText('推荐');
  await expect(firstRow).toContainText('长文本');
  const genericText = await takePreview(panel);
  expect(genericText).toContain('\n\n');
  await page.keyboard.press('Enter');
  await expect(emptyArea).toHaveValue(genericText);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已填入通用长文本');

  // 单行 input 上的长文本类型：自动压平为单行，可正常填入
  const single = page.locator('#lt-single');
  await single.click();
  await openPicker(page);
  panel = page.locator('.fm-panel.fm-visible');
  await expect(panel).toBeVisible();
  firstRow = panel.locator('.fm-row').first();
  await expect(firstRow).toHaveAttribute('data-kind', 'projectIntro');
  const singlePreview = await takePreview(panel);
  expect(singlePreview.length).toBeGreaterThan(80);
  expect(singlePreview).not.toContain('\n');
  await page.keyboard.press('Enter');
  await expect(single).toHaveValue(singlePreview);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已填入项目简介');
});

test('扩展类型：面板识别并填入公司名称/开户行/车架号/会员卡号，银行卡号仍被保护', async ({ page }) => {
  await openDemo(page);
  await page.evaluate(() => {
    const container = document.createElement('div');
    container.id = 'extra-fields';
    container.style.cssText =
      'position: fixed; top: 16px; left: 16px; z-index: 50; width: 280px; padding: 10px; background: #fff; border: 1px solid #dbe3e9; border-radius: 12px; display: flex; flex-direction: column; gap: 8px;';
    container.innerHTML = `
      <div class="el-form-item">
        <label class="el-form-item__label">公司名称</label>
        <input id="extra-company" autocomplete="off" />
      </div>
      <div class="el-form-item">
        <label class="el-form-item__label">开户行</label>
        <input id="extra-bank" autocomplete="off" />
      </div>
      <div class="el-form-item">
        <label class="el-form-item__label">车架号</label>
        <input id="extra-vin" autocomplete="off" />
      </div>
      <div class="el-form-item">
        <label class="el-form-item__label">会员卡号</label>
        <input id="extra-member" autocomplete="off" />
      </div>
      <div class="el-form-item">
        <label class="el-form-item__label">银行卡号</label>
        <input id="extra-bank-card" autocomplete="off" />
      </div>
    `;
    document.body.append(container);
  });

  const cases = [
    { input: '#extra-company', kind: 'company', pattern: /(?:有限公司|有限责任公司|股份有限公司|集团有限公司)$/ },
    { input: '#extra-bank', kind: 'bankName', pattern: /支行$/ },
    { input: '#extra-vin', kind: 'vin', pattern: /^[0-9A-HJ-NPR-Z]{17}$/ },
    { input: '#extra-member', kind: 'memberNo', pattern: /^VIP\d{8}$/ },
  ];

  for (const entry of cases) {
    const input = page.locator(entry.input);
    await input.click();
    await openPicker(page);
    const panel = page.locator('.fm-panel.fm-visible');
    await expect(panel).toBeVisible();
    const firstRow = panel.locator('.fm-row').first();
    await expect(firstRow).toHaveAttribute('data-kind', entry.kind);
    await expect(firstRow).toContainText('推荐');
    await page.keyboard.press('Enter');
    await expect.poll(async () => await input.inputValue()).toMatch(entry.pattern);
  }

  const bankCard = page.locator('#extra-bank-card');
  await bankCard.click();
  await openPicker(page);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('敏感字段不会被填充');
  await expect(page.locator('.fm-panel')).toHaveCount(0);
  await expect(bankCard).toHaveValue('');
});

test('面板支持按中文类型名搜索：输入不误触发快捷键，数字键选择可见项，Esc 仅关闭面板', async ({ page }) => {
  await openDemo(page);
  const input = page.locator('[data-field="mobile"] input');
  await input.click();
  await openPicker(page);
  const panel = page.locator('.fm-panel.fm-visible');
  await expect(panel).toBeVisible();

  const search = panel.locator('.fm-search');
  await expect(search).toBeVisible();
  await search.click();
  await page.keyboard.type('学号');
  await expect(search).toHaveValue('学号');
  await expect(panel).toBeVisible();
  await expect(input).toHaveValue('');
  await expect(panel.locator('.fm-row[data-kind="studentId"]')).toBeVisible();
  await expect(panel.locator('.fm-row[data-kind="mobile"]')).toBeHidden();
  const visibleCount = await panel.locator('.fm-row:visible').count();
  expect(visibleCount).toBeGreaterThan(0);
  expect(visibleCount).toBeLessThan(KIND_COUNT);

  await page.keyboard.press('Backspace');
  await expect(search).toHaveValue('学');

  await search.fill('不存在的类型名');
  await expect(panel.locator('.fm-row:visible')).toHaveCount(0);
  await expect(panel).toBeVisible();

  await search.fill('学号');
  const preview = await panel
    .locator('.fm-row[data-kind="studentId"] .fm-row-value')
    .innerText();
  await search.blur();
  await page.keyboard.press('1');
  await expect(page.locator('.fm-panel')).toHaveCount(0);
  await expect(input).toHaveValue(preview);
  await expect(page.locator('.fm-toast.fm-visible')).toContainText('已填入学号');
  const state = await readState(page);
  expect(state.form.mobile).toBe(preview);

  const nameInput = page.locator('#native-name');
  await nameInput.click();
  await openPicker(page);
  const secondPanel = page.locator('.fm-panel.fm-visible');
  await expect(secondPanel).toBeVisible();
  const secondSearch = secondPanel.locator('.fm-search');
  await secondSearch.click();
  await page.keyboard.type('邮箱');
  await expect(secondSearch).toHaveValue('邮箱');
  await expect(page.locator('.fm-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.fm-panel')).toHaveCount(0);
  await expect(nameInput).toHaveValue('');
});
