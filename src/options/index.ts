import { ext, getBrowserFlavor, getShortcutsPageUrl } from '../shared/browser';
import {
  COMMAND_DEFS,
  KIND_META,
  KIND_ORDER,
  isDataMode,
  isLongTextKind,
  type DataMode,
  type FieldKind,
} from '../shared/kinds';
import { parseDomainList, SETTINGS_VERSION, type Settings } from '../shared/settings';
import { loadSettings, saveSettings } from '../shared/storage';

const modeCards = Array.from(document.querySelectorAll<HTMLElement>('.mode-card'));
const modeInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="mode"]'));
const kindGrid = document.getElementById('kind-grid') as HTMLDivElement;
const kindSearch = document.getElementById('kind-search') as HTMLInputElement | null;
const kindEmpty = document.getElementById('kind-empty') as HTMLParagraphElement;
const kindError = document.getElementById('kind-error') as HTMLParagraphElement;
const domainInput = document.getElementById('disabled-domains') as HTMLTextAreaElement;
const shortcutList = document.getElementById('shortcut-list') as HTMLDivElement;
const shortcutsButton = document.getElementById('open-shortcuts') as HTMLButtonElement;
const shortcutHint = document.getElementById('shortcut-hint') as HTMLParagraphElement;
const saveStatus = document.getElementById('save-status') as HTMLDivElement;
const versionLabel = document.getElementById('version') as HTMLSpanElement;

let settings: Settings = {
  version: SETTINGS_VERSION,
  defaultMode: 'realistic',
  enabledKinds: [...KIND_ORDER],
  disabledDomains: [],
};

let saveSeq = 0;
let saveQueue: Promise<void> = Promise.resolve();
let statusTimer: number | null = null;
let domainTimer: number | null = null;

function setStatus(text: string, tone: 'saving' | 'ok' | 'error'): void {
  if (statusTimer !== null) {
    window.clearTimeout(statusTimer);
    statusTimer = null;
  }
  saveStatus.textContent = text;
  saveStatus.dataset.tone = tone;
  saveStatus.classList.add('is-visible');
  if (tone !== 'saving') {
    statusTimer = window.setTimeout(() => {
      saveStatus.classList.remove('is-visible');
    }, tone === 'error' ? 5000 : 1900);
  }
}

function queueSave(next: Settings, okMessage = '已保存'): void {
  settings = {
    version: SETTINGS_VERSION,
    defaultMode: next.defaultMode,
    enabledKinds: [...next.enabledKinds],
    disabledDomains: [...next.disabledDomains],
  };
  const seq = (saveSeq += 1);
  const snapshot: Settings = {
    version: settings.version,
    defaultMode: settings.defaultMode,
    enabledKinds: [...settings.enabledKinds],
    disabledDomains: [...settings.disabledDomains],
  };
  setStatus('保存中…', 'saving');
  saveQueue = saveQueue
    .then(async () => {
      await saveSettings(snapshot);
      if (seq === saveSeq) setStatus(okMessage, 'ok');
    })
    .catch((error: unknown) => {
      console.error('[FormMint] 保存设置失败', error);
      if (seq === saveSeq) setStatus('保存失败，请重试', 'error');
    });
}

function syncModeCards(): void {
  for (const input of modeInputs) {
    input.checked = input.value === settings.defaultMode;
  }
  for (const card of modeCards) {
    card.classList.toggle('is-active', card.dataset.mode === settings.defaultMode);
  }
}

function renderKinds(): void {
  kindGrid.replaceChildren();
  const query = (kindSearch?.value ?? '').trim().toLowerCase();
  let visibleCount = 0;
  for (const kind of KIND_ORDER) {
    const meta = KIND_META[kind];
    if (query && !String(meta.label).toLowerCase().includes(query)) continue;
    visibleCount += 1;
    const label = document.createElement('label');
    label.className = 'kind-card';
    label.dataset.kind = kind;

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'kind';
    input.value = kind;
    input.checked = settings.enabledKinds.includes(kind);

    const body = document.createElement('span');
    body.className = 'kind-body';

    const head = document.createElement('span');
    head.className = 'kind-head';
    const name = document.createElement('span');
    name.className = 'kind-name';
    name.textContent = meta.label;
    const desc = document.createElement('span');
    desc.className = 'kind-desc';
    desc.textContent = meta.description;
    head.append(name);
    if (isLongTextKind(kind)) {
      const badge = document.createElement('span');
      badge.className = 'kind-badge';
      badge.textContent = '长文本';
      head.append(badge);
    }
    head.append(desc);

    const samples = document.createElement('span');
    samples.className = 'kind-samples';
    const real = document.createElement('span');
    real.innerHTML = '<b>拟真</b>';
    real.append(document.createTextNode(meta.realisticSample));
    const test = document.createElement('span');
    test.innerHTML = '<b>测试</b>';
    test.append(document.createTextNode(meta.testSample));
    samples.append(real, test);
    body.append(head, samples);

    label.append(input, body);
    label.classList.toggle('is-checked', input.checked);
    input.addEventListener('change', () => onKindToggle(kind, input, label));
    kindGrid.append(label);
  }
  kindEmpty.hidden = visibleCount > 0;
}

function onKindToggle(kind: FieldKind, input: HTMLInputElement, card: HTMLLabelElement): void {
  const selected = new Set<FieldKind>(settings.enabledKinds);
  if (input.checked) {
    selected.add(kind);
  } else {
    selected.delete(kind);
  }

  if (selected.size === 0) {
    input.checked = true;
    kindError.hidden = false;
    card.classList.add('is-shaking');
    window.setTimeout(() => card.classList.remove('is-shaking'), 360);
    return;
  }

  kindError.hidden = true;
  card.classList.toggle('is-checked', input.checked);
  const enabledKinds = KIND_ORDER.filter((item) => selected.has(item));
  queueSave({ ...settings, enabledKinds });
}

function flushDomains(): void {
  if (domainTimer !== null) {
    window.clearTimeout(domainTimer);
    domainTimer = null;
  }
  const domains = parseDomainList(domainInput.value);
  queueSave({ ...settings, disabledDomains: domains });
  const normalized = domains.join('\n');
  if (domainInput.value.trim() !== normalized) {
    domainInput.value = normalized;
  }
}

async function refreshShortcuts(): Promise<void> {
  let shortcutMap = new Map<string, string>();
  try {
    if (ext.commands?.getAll) {
      const commands = await ext.commands.getAll();
      shortcutMap = new Map(commands.map((command) => [command.name ?? '', command.shortcut ?? ''] as const));
    }
  } catch (error) {
    console.warn('[FormMint] 无法读取快捷键', error);
  }

  shortcutList.replaceChildren();
  for (const def of COMMAND_DEFS) {
    const row = document.createElement('div');
    row.className = 'shortcut-row';
    row.dataset.command = def.name;

    const info = document.createElement('div');
    info.className = 'shortcut-info';
    const title = document.createElement('span');
    title.className = 'shortcut-title';
    title.textContent = def.label;
    const desc = document.createElement('span');
    desc.className = 'shortcut-desc';
    desc.textContent = def.description;
    info.append(title, desc);

    const shortcut = shortcutMap.get(def.name) ?? '';
    const key = document.createElement('kbd');
    key.className = shortcut ? 'shortcut-key' : 'shortcut-key is-unset';
    key.textContent = shortcut || '未设置';

    row.append(info, key);
    shortcutList.append(row);
  }
}

function bindEvents(): void {
  for (const input of modeInputs) {
    input.addEventListener('change', () => {
      if (!input.checked || !isDataMode(input.value)) return;
      const mode = input.value as DataMode;
      queueSave({ ...settings, defaultMode: mode });
      syncModeCards();
    });
  }

  domainInput.addEventListener('input', () => {
    if (domainTimer !== null) window.clearTimeout(domainTimer);
    domainTimer = window.setTimeout(() => {
      domainTimer = null;
      queueSave({ ...settings, disabledDomains: parseDomainList(domainInput.value) });
    }, 450);
  });

  domainInput.addEventListener('blur', () => {
    const pending = domainTimer !== null;
    if (domainTimer !== null) {
      window.clearTimeout(domainTimer);
      domainTimer = null;
    }
    const domains = parseDomainList(domainInput.value);
    if (pending || domains.join('\n') !== settings.disabledDomains.join('\n')) {
      flushDomains();
    } else {
      const normalized = domains.join('\n');
      if (domainInput.value.trim() !== normalized) domainInput.value = normalized;
    }
  });

  shortcutsButton.addEventListener('click', () => {
    const url = getShortcutsPageUrl();
    if (!url) return;
    void ext.tabs.create({ url }).catch((error: unknown) => {
      console.warn('[FormMint] 无法打开快捷键页面', error);
      setStatus('无法打开快捷键页面', 'error');
    });
  });

  kindSearch?.addEventListener('input', () => renderKinds());

  window.addEventListener('focus', () => {
    void refreshShortcuts();
  });
}

function applyBrowserUi(): void {
  const flavor = getBrowserFlavor();
  if (flavor === 'firefox') {
    shortcutHint.textContent =
      'Firefox 最多只允许预置 4 个建议快捷键（当前预置整页扫描 Alt+Shift+S、面板 Alt+S、手机 Alt+1、邮箱 Alt+2；Linux 上数字键被浏览器占用，对应为 Alt+Shift+1、Alt+Shift+2）。点击「管理快捷键」打开附加组件管理器，在齿轮菜单中选择「管理扩展快捷键」。修改后返回本页会自动刷新。';
  } else if (flavor === 'safari') {
    shortcutsButton.hidden = true;
    shortcutHint.textContent =
      '快捷键由 Safari 统一管理，请在 Safari 设置的「扩展」中查看与修改，修改后返回本页会自动刷新。';
  }
}

async function init(): Promise<void> {
  applyBrowserUi();
  try {
    versionLabel.textContent = `v${ext.runtime.getManifest().version}`;
  } catch {
    // Keep the static version label when the manifest is unavailable.
  }

  settings = await loadSettings();
  renderKinds();
  syncModeCards();
  domainInput.value = settings.disabledDomains.join('\n');
  bindEvents();
  await refreshShortcuts();
}

void init();
