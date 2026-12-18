/// <reference types="chrome" />
import cssText from './palette.css';
import { formatDateValue } from '../core/dateFormat';
import { generateValue } from '../core/generators';
import { inferField, type FieldContext } from '../core/inference';
import { ext } from '../shared/browser';
import {
  KIND_META,
  KIND_ORDER,
  isContentMessage,
  isLongTextKind,
  type ContentMessage,
  type DataMode,
  type FieldKind,
} from '../shared/kinds';
import type { FormMintBridge } from '../shared/scan';
import { cloneDefaultSettings, isHostDisabled } from '../shared/settings';
import { loadSettings } from '../shared/storage';
import {
  fillElement,
  getFieldContext,
  resolveDateFormat,
  resolveTarget,
  undoFill,
  type FieldElement,
  type FillSnapshot,
  type TextField,
} from './filler';

const LOADED_FLAG = '__formMintContentLoaded__';

interface PaletteItem {
  kind: FieldKind;
  label: string;
  value: string;
  recommended: boolean;
}

interface PaletteState {
  target: TextField;
  mode: DataMode;
  items: PaletteItem[];
  selectedIndex: number;
  recommendedKind: FieldKind | null;
  context: FieldContext;
  filterText: string;
}

interface PanelRefs {
  panel: HTMLDivElement;
  list: HTMLDivElement;
  rows: { row: HTMLDivElement; value: HTMLDivElement }[];
  modeButtons: Record<DataMode, HTMLButtonElement>;
}

interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
  tone?: 'default' | 'warn';
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function generateForTarget(
  kind: FieldKind,
  mode: DataMode,
  target: TextField,
  context?: FieldContext,
  regenerate = false,
): string {
  const value = generateValue(kind, {
    mode,
    multiline: target instanceof HTMLTextAreaElement,
    regenerate,
  });
  if (kind === 'date' || kind === 'birthDate') {
    return formatDateValue(value, resolveDateFormat(target, context));
  }
  return value;
}

function main(): void {
  const scope = globalThis as Record<string, unknown>;
  if (scope[LOADED_FLAG]) return;
  scope[LOADED_FLAG] = true;

  let host: HTMLDivElement | null = null;
  let shadow: ShadowRoot | null = null;
  let layer: HTMLDivElement | null = null;

  let palette: PaletteState | null = null;
  let panelRefs: PanelRefs | null = null;
  let panelAbort: AbortController | null = null;

  let toastEl: HTMLDivElement | null = null;
  let toastAbort: AbortController | null = null;
  let toastTimer: number | null = null;

  let lastUndo: FillSnapshot | null = null;

  function ensureOverlay(): HTMLDivElement {
    const mountTarget = document.fullscreenElement ?? document.documentElement;
    if (!host || !host.isConnected || !shadow || !layer) {
      host = document.createElement('div');
      host.id = 'form-mint-root';
      host.style.cssText =
        'all: initial; position: fixed; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647; pointer-events: none;';
      shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = cssText;
      layer = createElement('div', 'fm-layer');
      shadow.append(style, layer);
    }
    if (host.parentElement !== mountTarget) mountTarget.append(host);
    return layer;
  }

  function hideToast(): void {
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastAbort?.abort();
    toastAbort = null;
    toastEl?.remove();
    toastEl = null;
  }

  function showToast(message: string, options: ToastOptions = {}): void {
    hideToast();
    const root = ensureOverlay();
    const toast = createElement('div', 'fm-toast');
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    if (options.tone === 'warn') toast.classList.add('fm-toast--warn');

    const dot = createElement('span', 'fm-toast-dot');
    const text = createElement('span', 'fm-toast-text', message);
    toast.append(dot, text);

    if (options.actionLabel && options.onAction) {
      const action = createElement('button', 'fm-toast-action', options.actionLabel);
      action.type = 'button';
      const abort = new AbortController();
      toastAbort = abort;
      action.addEventListener('pointerdown', (event) => event.preventDefault(), { signal: abort.signal });
      action.addEventListener(
        'click',
        () => {
          const callback = options.onAction;
          hideToast();
          callback?.();
        },
        { signal: abort.signal },
      );
      toast.append(action);
    }

    root.append(toast);
    toastEl = toast;
    requestAnimationFrame(() => toast.classList.add('fm-visible'));
    toastTimer = window.setTimeout(hideToast, options.duration ?? (options.actionLabel ? 4600 : 3000));
  }

  function buildPanel(): void {
    if (!palette) return;
    const root = ensureOverlay();

    const panel = createElement('div', 'fm-panel');
    panel.dataset.mode = palette.mode;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'FormMint 合成数据');

    const header = createElement('div', 'fm-header');
    const brand = createElement('div', 'fm-brand');
    const logo = createElement('div', 'fm-logo', 'F');
    logo.setAttribute('aria-hidden', 'true');
    const brandText = createElement('div', 'fm-brand-text');
    brandText.append(
      createElement('div', 'fm-brand-title', 'FormMint'),
      createElement('div', 'fm-brand-sub', '合成数据填充'),
    );
    brand.append(logo, brandText);

    const modes = createElement('div', 'fm-modes');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', '数据风格');
    const modeButtons = {} as Record<DataMode, HTMLButtonElement>;
    for (const mode of ['realistic', 'test'] as const) {
      const label = mode === 'realistic' ? '拟真' : '测试';
      const button = createElement('button', 'fm-mode-btn', label);
      button.type = 'button';
      button.dataset.mode = mode;
      button.title =
        mode === 'realistic'
          ? '拟真模式：格式可过校验，适合开发联调与自动化测试'
          : '显式测试模式：肉眼可识别，可能无法通过严格校验';
      button.addEventListener('pointerdown', (event) => event.preventDefault());
      button.addEventListener('click', () => setPaletteMode(mode));
      modeButtons[mode] = button;
      modes.append(button);
    }
    header.append(brand, modes);

    const contextLine = createElement('div', 'fm-context');
    const contextText = createElement('span', 'fm-context-text');
    contextLine.append(contextText);

    const searchInput = createElement('input', 'fm-search');
    searchInput.type = 'search';
    searchInput.placeholder = '搜索类型…';
    searchInput.setAttribute('aria-label', '搜索数据类型');
    searchInput.addEventListener('input', () => {
      if (!palette) return;
      palette.filterText = searchInput.value;
      applyPaletteFilter(searchInput.value);
    });

    const list = createElement('div', 'fm-list');
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', '数据类型');

    const rows: PanelRefs['rows'] = [];
    palette.items.forEach((item, index) => {
      const isLong = isLongTextKind(item.kind);
      const row = createElement('div', isLong ? 'fm-row fm-row--long' : 'fm-row');
      row.setAttribute('role', 'option');
      row.dataset.kind = item.kind;
      row.dataset.index = String(index);
      row.setAttribute('aria-selected', 'false');

      const indexBadge = createElement('span', 'fm-index', index < 9 ? String(index + 1) : '·');
      const main = createElement('div', 'fm-row-main');
      const top = createElement('div', 'fm-row-top');
      top.append(createElement('span', 'fm-row-label', item.label));
      if (item.recommended) top.append(createElement('span', 'fm-tag', '推荐'));
      if (isLong) top.append(createElement('span', 'fm-tag fm-tag--group', '长文本'));

      const value = createElement('div', 'fm-row-value', item.value);
      value.title = item.value;
      main.append(top, value);
      row.append(indexBadge, main);

      row.addEventListener('pointerdown', (event) => event.preventDefault());
      row.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        if (!palette || palette.selectedIndex === index) return;
        setSelected(index, false);
      });
      row.addEventListener('click', () => {
        if (!palette) return;
        setSelected(index, false);
        fillCurrentItem();
      });

      list.append(row);
      rows.push({ row, value });
    });

    const footer = createElement('div', 'fm-footer');
    const hint = (keys: string[], label: string) => {
      const wrap = createElement('span', 'fm-hint');
      for (const key of keys) wrap.append(createElement('kbd', 'fm-kbd', key));
      wrap.append(document.createTextNode(label));
      return wrap;
    };
    footer.append(
      hint(['↑', '↓'], '选择'),
      hint(['Enter'], '填入'),
      hint(['R'], '换一个'),
      hint(['Tab'], '模式'),
      hint(['Esc'], '关闭'),
    );

    const footnote = createElement('div', 'fm-footnote');
    footnote.append(
      document.createTextNode(
        palette.mode === 'test'
          ? '显式测试数据：可能无法通过严格格式校验'
          : '仅用于开发、测试与演示 · 数据不会离开本机',
      ),
    );

    const oldPanel = panelRefs?.panel;
    panel.append(header, contextLine, searchInput, list, footer, footnote);
    panel.style.visibility = 'hidden';
    root.append(panel);
    oldPanel?.remove();

    panelRefs = { panel, list, rows, modeButtons };

    syncPaletteUI();
    updateContextLine();
    positionPanel();
    if (palette.filterText) {
      searchInput.value = palette.filterText;
      applyPaletteFilter(palette.filterText);
    }
    panel.style.visibility = '';
    panel.classList.add('fm-visible');
  }

  function applyPaletteFilter(query: string): void {
    if (!palette || !panelRefs) return;
    const current = palette;
    const needle = query.trim().toLowerCase();
    let firstVisible = -1;
    current.items.forEach((item, index) => {
      const row = panelRefs?.rows[index]?.row;
      const hit = !needle || item.label.toLowerCase().includes(needle);
      if (row) row.style.display = hit ? '' : 'none';
      if (hit && firstVisible < 0) firstVisible = index;
    });
    if (needle && firstVisible >= 0) {
      const currentRow = panelRefs.rows[current.selectedIndex]?.row;
      if (!currentRow || currentRow.style.display === 'none') {
        setSelected(firstVisible, false);
      }
    }
  }

  function updateContextLine(): void {
    if (!palette || !panelRefs) return;
    const textEl = panelRefs.panel.querySelector('.fm-context-text');
    if (!textEl) return;
    if (palette.recommendedKind) {
      const topLabel = KIND_META[palette.recommendedKind].label;
      textEl.textContent =
        palette.items.length > 1
          ? `识别为「${topLabel}」· 其他类型同样可选`
          : `识别为「${topLabel}」`;
    } else {
      textEl.textContent = '选择要填入的数据类型';
    }
  }

  function syncPaletteUI(): void {
    if (!palette || !panelRefs) return;
    const current = palette;
    const { panel, rows, modeButtons } = panelRefs;
    panel.dataset.mode = current.mode;

    for (const mode of ['realistic', 'test'] as const) {
      modeButtons[mode].setAttribute('aria-pressed', current.mode === mode ? 'true' : 'false');
      modeButtons[mode].classList.toggle('fm-active', current.mode === mode);
    }

    const footnote = panel.querySelector('.fm-footnote');
    if (footnote) {
      footnote.textContent =
        current.mode === 'test'
          ? '显式测试数据：可能无法通过严格格式校验'
          : '仅用于开发、测试与演示 · 数据不会离开本机';
    }

    current.items.forEach((item, index) => {
      const ref = rows[index];
      if (!ref) return;
      ref.value.textContent = item.value;
      ref.value.title = item.value;
      const selected = index === current.selectedIndex;
      ref.row.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
  }

  function setSelected(index: number, scroll = true): void {
    if (!palette || !panelRefs) return;
    const current = palette;
    const count = current.items.length;
    if (count === 0) return;
    const step = index >= current.selectedIndex ? 1 : -1;
    let targetIndex = ((index % count) + count) % count;
    let tries = 0;
    while (
      tries < count &&
      panelRefs.rows[targetIndex]?.row &&
      panelRefs.rows[targetIndex].row.style.display === 'none'
    ) {
      targetIndex = (targetIndex + step + count) % count;
      tries += 1;
    }
    current.selectedIndex = targetIndex;

    panelRefs.rows.forEach(({ row }, i) => {
      row.setAttribute('aria-selected', i === current.selectedIndex ? 'true' : 'false');
    });

    if (scroll) {
      const selectedRow = panelRefs.rows[current.selectedIndex]?.row;
      if (selectedRow) scrollRowIntoView(panelRefs.list, selectedRow);
    }
  }

  function scrollRowIntoView(list: HTMLDivElement, row: HTMLDivElement): void {
    const rowTop = row.offsetTop - list.offsetTop;
    const rowBottom = rowTop + row.offsetHeight;
    if (rowTop < list.scrollTop) {
      list.scrollTop = rowTop;
    } else if (rowBottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = rowBottom - list.clientHeight;
    }
  }

  function positionPanel(): void {
    if (!palette || !panelRefs) return;
    const panel = panelRefs.panel;
    const target = palette.target;

    if (!target.isConnected) {
      closePalette();
      return;
    }

    const rect = target.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) {
      closePalette();
      return;
    }

    const edge = 8;
    const gap = 12;
    const panelWidth = panel.offsetWidth;
    const panelHeight = panel.offsetHeight;

    let left = rect.right + gap;
    if (left + panelWidth > vw - edge) {
      left = rect.left - gap - panelWidth;
    }
    if (left < edge) {
      left = Math.max(edge, Math.min(vw - panelWidth - edge, rect.left));
    }
    left = Math.max(edge, Math.min(vw - panelWidth - edge, left));

    let top = rect.top + rect.height / 2 - panelHeight / 2;
    top = Math.max(edge, Math.min(vh - panelHeight - edge, top));

    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(top)}px`;
  }

  function closePalette(): void {
    if (!palette && !panelRefs) return;
    palette = null;
    panelAbort?.abort();
    panelAbort = null;
    panelRefs?.panel.remove();
    panelRefs = null;
  }

  function bindPanelEvents(): void {
    panelAbort?.abort();
    const abort = new AbortController();
    panelAbort = abort;
    const { signal } = abort;

    window.addEventListener('keydown', onPaletteKeydown, { capture: true, signal });

    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!palette || !host) return;
        if (!event.composedPath().includes(host)) closePalette();
      },
      { capture: true, signal },
    );

    document.addEventListener(
      'focusin',
      (event) => {
        if (!palette) return;
        const path = event.composedPath();
        if (host && path.includes(host)) return;
        if (event.target !== palette.target) closePalette();
      },
      { capture: true, signal },
    );

    document.addEventListener('scroll', positionPanel, { capture: true, passive: true, signal });
    window.addEventListener('resize', positionPanel, { passive: true, signal });
  }

  function onPaletteKeydown(event: KeyboardEvent): void {
    if (!palette) return;
    if (event.isComposing || event.keyCode === 229) return;

    const swallow = () => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    };

    const key = event.key;
    const withModifier = event.ctrlKey || event.metaKey || event.altKey;

    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (path.some((node) => node instanceof Element && node.classList.contains('fm-search'))) {
      if (key === 'Escape') {
        swallow();
        closePalette();
      }
      return;
    }

    if (!withModifier && key === 'Escape') {
      swallow();
      closePalette();
      return;
    }

    if (!withModifier && key === 'Tab') {
      swallow();
      setPaletteMode(palette.mode === 'realistic' ? 'test' : 'realistic');
      return;
    }

    if (!withModifier && (key === 'ArrowDown' || key === 'ArrowUp')) {
      swallow();
      const delta = key === 'ArrowDown' ? 1 : -1;
      setSelected((palette.selectedIndex ?? 0) + delta);
      return;
    }

    if (!withModifier && key === 'Enter') {
      swallow();
      fillCurrentItem();
      return;
    }

    if ((key === 'r' || key === 'R') && !withModifier) {
      swallow();
      regenerateSelected();
      return;
    }

    if (!withModifier && /^[1-9]$/.test(key)) {
      swallow();
      const visibleIndices: number[] = [];
      palette.items.forEach((_item, index) => {
        const row = panelRefs?.rows[index]?.row;
        if (!row || row.style.display !== 'none') visibleIndices.push(index);
      });
      const position = Number(key) - 1;
      if (position < visibleIndices.length) {
        setSelected(visibleIndices[position], false);
        fillCurrentItem();
      }
      return;
    }

    if (!withModifier && (key.length === 1 || key === 'Backspace' || key === 'Delete')) {
      swallow();
    }
  }

  function setPaletteMode(mode: DataMode): void {
    if (!palette || palette.mode === mode) return;
    const target = palette.target;
    palette.mode = mode;
    palette.items = palette.items.map((item) => ({
      ...item,
      value: generateForTarget(item.kind, mode, target, palette?.context),
    }));
    syncPaletteUI();
    positionPanel();
  }

  function regenerateSelected(): void {
    if (!palette) return;
    const item = palette.items[palette.selectedIndex];
    if (!item) return;
    item.value = generateForTarget(item.kind, palette.mode, palette.target, palette.context, true);
    syncPaletteUI();
  }

  function fillCurrentItem(): void {
    if (!palette) return;
    const item = palette.items[palette.selectedIndex];
    if (!item) return;
    const target = palette.target;
    const mode = palette.mode;
    closePalette();
    commitFill(target, item.kind, item.value, mode);
  }

  function commitFill(target: TextField, kind: FieldKind, value: string, mode: DataMode): void {
    const result = fillElement(target, value);
    if (!result.ok) {
      showToast(
        mode === 'test'
          ? '该输入框不接受显式测试格式，请试试「拟真」模式'
          : '该输入框不接受当前格式，请换一种类型',
        { tone: 'warn' },
      );
      return;
    }

    lastUndo = result.snapshot;
    const suffix = mode === 'test' ? '（测试模式）' : '';
    showToast(`已填入${KIND_META[kind].label}${suffix}`, {
      actionLabel: '撤销',
      onAction: undoLastFill,
    });
  }

  function undoLastFill(): void {
    const snapshot = lastUndo;
    if (!snapshot) {
      showToast('没有可撤销的填入', { tone: 'warn' });
      return;
    }
    lastUndo = null;
    const result = undoFill(snapshot);
    if (!result.ok) {
      showToast(result.reason === 'changed' ? '字段内容已被修改，无法撤销' : '输入框已不在页面中，无法撤销', {
        tone: 'warn',
      });
      return;
    }
    showToast('已撤销上一次填入');
  }

  async function openPickerFlow(): Promise<void> {
    if (palette) {
      closePalette();
      return;
    }

    const settings = await loadSettings();
    if (isHostDisabled(location.hostname, settings.disabledDomains)) {
      showToast('当前网站已在 FormMint 设置中禁用', { tone: 'warn' });
      return;
    }

    const check = resolveTarget();
    if (!check.ok) {
      showToast(check.message, { tone: 'warn' });
      return;
    }

    const inference = inferField(check.context, settings.enabledKinds);
    const recommendedKind = inference.recognized ? inference.topKind : null;
    const mode = settings.defaultMode;
    const items: PaletteItem[] = inference.ranked.map(({ kind }) => ({
      kind,
      label: KIND_META[kind].label,
      value: generateForTarget(kind, mode, check.target, check.context),
      recommended: kind === recommendedKind,
    }));

    palette = {
      target: check.target,
      mode,
      items,
      selectedIndex: 0,
      recommendedKind,
      context: check.context,
      filterText: '',
    };

    buildPanel();
    bindPanelEvents();
  }

  async function directFillFlow(kind: FieldKind): Promise<void> {
    if (palette) closePalette();
    const settings = await loadSettings();
    if (!settings.enabledKinds.includes(kind)) {
      showToast(`「${KIND_META[kind].label}」已在设置中停用`, { tone: 'warn' });
      return;
    }
    if (isHostDisabled(location.hostname, settings.disabledDomains)) {
      showToast('当前网站已在 FormMint 设置中禁用', { tone: 'warn' });
      return;
    }

    const check = resolveTarget();
    if (!check.ok) {
      showToast(check.message, { tone: 'warn' });
      return;
    }

    const mode = settings.defaultMode;
    const value = generateForTarget(kind, mode, check.target, check.context);
    commitFill(check.target, kind, value, mode);
  }

  function handleMessage(message: ContentMessage): void {
    if (message.type === 'FORM_MINT_OPEN_PICKER') {
      void openPickerFlow();
    } else if (message.type === 'FORM_MINT_FILL') {
      void directFillFlow(message.kind);
    }
  }

  ext.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (!isContentMessage(message)) return false;
    handleMessage(message);
    sendResponse({ ok: true });
    return false;
  });

  scope.__formMintApi = {
    generate: (
      kind: FieldKind,
      options: { mode?: DataMode; multiline?: boolean; regenerate?: boolean } = {},
    ) =>
      generateValue(kind, {
        mode: options.mode ?? 'realistic',
        multiline: options.multiline ?? true,
        regenerate: options.regenerate ?? false,
      }),
    buildContext: (element: FieldElement) => getFieldContext(element),
    classify: (context: FieldContext, enabledKinds?: readonly FieldKind[]) =>
      inferField(context, enabledKinds).ranked,
    kinds: KIND_ORDER,
    defaults: cloneDefaultSettings,
    readSettings: loadSettings,
    labels: KIND_META,
  } satisfies FormMintBridge;
}

main();
