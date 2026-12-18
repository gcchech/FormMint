import { formatDateValue } from '../core/dateFormat';
import type { FieldContext } from '../core/inference';
import { SENSITIVE_TEXT_PATTERN, resolveDateFormat } from '../content/filler';
import { ext as api } from '../shared/browser';
import { cloneDefaultSettings, isHostDisabled, type Settings } from '../shared/settings';
import type {
  ControlType,
  FormMintBridge,
  ScanAction,
  ScanDebug,
  ScanEntry,
  ScanEnumOption,
  ScanFillResultMessage,
  ScanFramePayload,
  ScanFrameSummary,
  ScanResultsMessage,
  ScanStartMessage,
  ScanUpdateMessage,
  Stability,
} from '../shared/scan';
import scannerCss from './scanner.css';

const LOADED_FLAG = '__formMintScannerLoaded__';

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface ControlOption {
  text: string;
  value: string;
  element: HTMLElement;
}

interface EnumResolution {
  options: ScanEnumOption[];
  matched: boolean;
  rule: string | null;
  reason?: string;
  optionText?: string;
  optionValue?: string;
  checked?: boolean;
}

interface EnumRule {
  key: string;
  label: string;
  field: RegExp;
  options: RegExp;
  preferred: readonly string[];
}

interface FillMeta {
  controlType?: ControlType;
  optionValue?: string | null;
  checked?: boolean | null;
}

interface ChoiceState {
  element: HTMLInputElement;
  checked: boolean;
}

interface TextSnapshot {
  controlType: 'text';
  actionId?: string;
  element: HTMLInputElement | HTMLTextAreaElement;
  before: string;
  after: string;
  start: number | null;
  end: number | null;
}

interface SelectSnapshot {
  controlType: 'select';
  actionId?: string;
  element: HTMLSelectElement;
  before: string;
  after: string;
}

interface ChoiceSnapshot {
  controlType: 'radio' | 'checkbox';
  actionId?: string;
  states: ChoiceState[];
}

type Snapshot = TextSnapshot | SelectSnapshot | ChoiceSnapshot;

type WriteResult =
  | { ok: true; snapshot: Snapshot }
  | { ok: false; reason: 'detached' | 'format' | 'choice' };

interface ReactTracked {
  _valueTracker?: { setValue?: (value: string) => void };
}

interface FillAggregate {
  ok: number;
  fail: number;
  timer?: number;
}

const ALLOWED_TYPES = new Set([
  'text',
  'search',
  'tel',
  'email',
  'url',
  'number',
  'date',
  'month',
  'datetime-local',
]);
const MAX_RESULTS = 2000;
const SKIP_TAGS = new Set([
  'HTML',
  'BODY',
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'SVG',
  'PATH',
  'HEAD',
  'META',
  'LINK',
  'BASE',
  'TITLE',
]);
const STABILITY_RANK: Record<Stability, number> = { high: 0, medium: 1, low: 2 };
const FORM_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const OWN_ROOT_IDS = new Set(['formmint-scanner-root', 'form-mint-root']);
const MODAL_CLASS_TOKENS = new Set([
  'el-dialog',
  'el-message-box',
  'el-drawer',
  'ant-modal',
  'ant-drawer-content-wrapper',
  'modal-dialog',
  'n-modal',
  'n-drawer',
  'MuiDialog-paper',
  'MuiDrawer-paper',
  't-dialog',
  't-drawer',
  'arco-modal',
  'arco-drawer',
  'ivu-modal',
  'p-dialog',
  'q-dialog',
  'van-dialog',
  'layui-layer',
]);
const MODAL_OVERLAY_SELECTOR =
  '.el-overlay, .ant-modal-root, .ant-modal-wrap, .n-modal-container, .MuiModal-root, .t-dialog__ctx, .arco-modal-container, .ivu-modal-mask, .p-dialog-mask, .layui-layer-shade, .van-overlay';
const DYNAMIC = /(?:^|[^a-z0-9])(?:[a-f0-9]{8,}|\d{5,}|(?:tmp|rand|random|hash|uid|uuid)[_-]?\d*|v?\d{1,3}\.\d{1,3})(?:$|[^a-z0-9])/i;
const ENUM_RULES: readonly EnumRule[] = [
  {
    key: 'gender',
    label: '性别',
    field: /性别|gender|sex/i,
    options: /男|女|male|female/i,
    preferred: ['男', 'male', '女', 'female'],
  },
  {
    key: 'boolean',
    label: '是否',
    field: /是否|同意|接受|授权|确认|开通|启用|agree|accept|terms/i,
    options: /(^|[\s/])(是|否|同意|不同意|接受|拒绝|true|false|yes|no|y|n)($|[\s/])/i,
    preferred: ['是', '同意', '接受', 'true', 'yes'],
  },
  {
    key: 'education',
    label: '学历',
    field: /学历|学位|education|degree/i,
    options: /本科|大专|专科|硕士|研究生|博士|高中|初中|学士|无/i,
    preferred: ['本科', '硕士', '大专', '博士', '学士'],
  },
  {
    key: 'marital',
    label: '婚姻',
    field: /婚姻|婚否|marital/i,
    options: /未婚|已婚|离异|丧偶/i,
    preferred: ['未婚', '已婚'],
  },
  {
    key: 'politics',
    label: '政治面貌',
    field: /政治面貌|politics/i,
    options: /党员|团员|群众|民主党派/i,
    preferred: ['群众', '共青团员', '中共党员'],
  },
  {
    key: 'nation',
    label: '民族',
    field: /民族|nation/i,
    options: /汉族|回族|满族|蒙古族|藏族|维吾尔族|壮族/i,
    preferred: ['汉族'],
  },
];
const NON_ACTION_TYPES = new Set([
  'FORM_MINT_SCAN_START',
  'FORM_MINT_SCAN_RESULTS',
  'FORM_MINT_SCAN_UPDATE',
  'FORM_MINT_SCAN_FILL_RESULT',
  'FORM_MINT_SCAN_REQUEST',
  'FORM_MINT_SCAN_FRAME_RESULT',
  'FORM_MINT_SCAN_FRAME_UPDATE',
]);

function main(): void {
  const scope = globalThis as Record<string, unknown>;
  if (scope[LOADED_FLAG]) return;
  scope[LOADED_FLAG] = true;

  const IS_TOP = window.top === window;
  const bridge = (globalThis as { __formMintApi?: FormMintBridge }).__formMintApi;

  let shadowRoot: ShadowRoot | null = null;
  let overlayHost: HTMLDivElement | null = null;
  let panelHost: HTMLDivElement | null = null;
  let toastHost: HTMLDivElement | null = null;
  let myScanId: string | null = null;
  let localElements = new Map<number, FormControl>();
  let allEntries: ScanEntry[] = [];
  let frameSummaries: ScanFrameSummary[] = [];
  let selectedKeys = new Set<string>();
  let settingsCache: Settings | null = null;
  let overlayHidden = false;
  let hoveredIndex: number | null = null;
  let observer: MutationObserver | null = null;
  let rescanTimer: number | null = null;
  let panelClosed = false;
  let searchText = '';
  let panelOffset: { x: number; y: number } | null = null;
  let categoryFilterValue: 'all' | 'fillable' | 'unfilled' = 'all';
  let sourceFilterValue = 'all';
  let controlTypeFilterValue = 'all';
  const CONTROL_LABELS: Record<string, string> = {
    text: '输入框',
    textarea: '文本域',
    select: '下拉',
    'select-multiple': '多选下拉',
    radio: '单选',
    checkbox: '复选',
  };
  const snapshots = new Map<string, Snapshot>();
  const fillAggregation = new Map<string, FillAggregate>();

  function uid(): string {
    try {
      return (
        globalThis.crypto?.randomUUID?.() ??
        `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
      );
    } catch {
      return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }

  function escapeCss(value: unknown): string {
    if (typeof CSS !== 'undefined' && CSS.escape) return CSS.escape(String(value));
    return String(value).replace(/[^a-zA-Z0-9_-]/g, (char) => `\\${char}`);
  }

  function escapeXPath(value: unknown): string {
    return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  function nodeRoot(element: Element): Document | ShadowRoot {
    try {
      return (element.getRootNode() as Document | ShadowRoot) ?? document;
    } catch {
      return document;
    }
  }

  function isUnique(root: Document | ShadowRoot, selector: string, element: Element): boolean {
    try {
      const matches = root.querySelectorAll(selector);
      return matches.length === 1 && matches[0] === element;
    } catch {
      return false;
    }
  }

  function parentAcrossShadow(element: Element): Element | null {
    if (element.parentElement) return element.parentElement;
    const root = element.getRootNode();
    return root instanceof ShadowRoot ? root.host : null;
  }

  function isVisible(element: Element): boolean {
    if (!element || element.nodeType !== 1) return false;
    if (SKIP_TAGS.has(element.tagName)) return false;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    let node: Element | null = element;
    while (node && node.nodeType === 1) {
      if (node.hasAttribute('hidden') || node.getAttribute('aria-hidden') === 'true') return false;
      if (OWN_ROOT_IDS.has(node.id)) return false;
      const style = getComputedStyle(node);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        Number(style.opacity) === 0
      ) {
        return false;
      }
      node = parentAcrossShadow(node);
    }
    return true;
  }

  function isKnownModalClass(element: Element): boolean {
    const classes = element.classList;
    if (!classes || classes.length === 0) return false;
    for (const name of Array.from(classes)) {
      if (MODAL_CLASS_TOKENS.has(name)) return true;
    }
    return classes.contains('modal') && (classes.contains('show') || classes.contains('in'));
  }

  function matchesModalCandidate(element: Element): boolean {
    if (element.tagName === 'DIALOG' && element.hasAttribute('open')) return true;
    if (element.getAttribute('aria-modal') === 'true') return true;
    if (isKnownModalClass(element)) return true;
    const role = element.getAttribute('role');
    return role === 'dialog' || role === 'alertdialog';
  }

  function hasOverlayAncestor(element: Element): boolean {
    let node: Element | null = element;
    while (node) {
      if (node.matches(MODAL_OVERLAY_SELECTOR)) return true;
      node = parentAcrossShadow(node);
    }
    return false;
  }

  function isModalSurface(element: Element): boolean {
    if (element.tagName === 'DIALOG' && element.hasAttribute('open')) return true;
    if (element.getAttribute('aria-modal') === 'true') return true;
    if (isKnownModalClass(element)) return true;
    const role = element.getAttribute('role');
    if (role !== 'dialog' && role !== 'alertdialog') return false;
    if (hasOverlayAncestor(element)) return true;
    let node: Element | null = element;
    while (node && node !== document.body && node !== document.documentElement) {
      const position = getComputedStyle(node).position;
      if (position === 'fixed' || position === 'absolute') return true;
      node = parentAcrossShadow(node);
    }
    return false;
  }

  function stackingZIndex(element: Element): number {
    let max = 0;
    let node: Element | null = element;
    while (node && node !== document.documentElement) {
      const parsed = Number.parseInt(getComputedStyle(node).zIndex, 10);
      if (Number.isFinite(parsed) && parsed > max) max = parsed;
      node = parentAcrossShadow(node);
    }
    return max;
  }

  function isWithinScope(element: Element, scope: Element): boolean {
    let node: Element | null = element;
    while (node) {
      if (node === scope) return true;
      node = parentAcrossShadow(node);
    }
    return false;
  }

  function collectScanElements(): FormControl[] {
    const controls: FormControl[] = [];
    const candidates: Element[] = [];
    const walk = (root: Document | ShadowRoot): void => {
      for (const element of Array.from(root.querySelectorAll('*'))) {
        if (OWN_ROOT_IDS.has(element.id)) continue;
        if (matchesModalCandidate(element)) candidates.push(element);
        if (FORM_TAGS.has(element.tagName)) controls.push(element as FormControl);
        if (element.shadowRoot) walk(element.shadowRoot);
      }
    };
    walk(document);

    let modal: Element | null = null;
    let modalZ = -1;
    for (const candidate of candidates) {
      if (!isModalSurface(candidate) || !isVisible(candidate)) continue;
      const z = stackingZIndex(candidate);
      if (z >= modalZ) {
        modal = candidate;
        modalZ = z;
      }
    }
    if (!modal) return controls;
    const scope = modal;
    return controls.filter((element) => isWithinScope(element, scope));
  }

  function detectControlType(element: Element): ControlType | null {
    if (element instanceof HTMLTextAreaElement) return 'textarea';
    if (element instanceof HTMLSelectElement) return element.multiple ? 'select-multiple' : 'select';
    if (element instanceof HTMLInputElement) {
      const type = (element.type || 'text').toLowerCase();
      if (type === 'radio' || type === 'checkbox') return type;
      if (ALLOWED_TYPES.has(type)) return 'text';
    }
    return null;
  }

  function controlContextText(element: Element): string {
    let context: Partial<FieldContext> = {};
    try {
      context = bridge?.buildContext ? bridge.buildContext(element as FormControl) : {};
    } catch {
      context = {};
    }
    return [
      context.label,
      context.ariaLabel,
      context.placeholder,
      context.name,
      context.id,
      context.nearText,
      element.getAttribute('autocomplete'),
    ]
      .filter(Boolean)
      .join(' ');
  }

  function optionText(option: HTMLOptionElement | HTMLInputElement): string {
    if (option instanceof HTMLOptionElement) return (option.textContent ?? '').trim();
    let text: string | null | undefined = option.getAttribute('aria-label');
    if (!text) text = option.labels?.[0]?.textContent?.trim();
    if (!text && option.id) {
      const root = nodeRoot(option);
      text = root.querySelector(`label[for="${escapeCss(option.id)}"]`)?.textContent?.trim();
    }
    return text || option.value || '';
  }

  function collectControlOptions(element: FormControl, controlType: ControlType): ControlOption[] {
    if (controlType === 'select') {
      return Array.from((element as HTMLSelectElement).options).map((option) => ({
        text: (option.textContent ?? '').trim(),
        value: option.value,
        element: option,
      }));
    }
    if (controlType === 'radio') {
      const input = element as HTMLInputElement;
      const root = nodeRoot(input);
      const group = input.name
        ? Array.from(root.querySelectorAll<HTMLInputElement>('input[type="radio"]')).filter(
            (node) => node.name === input.name,
          )
        : [input];
      return group.map((node) => ({
        text: optionText(node),
        value: node.value,
        element: node,
      }));
    }
    if (controlType === 'checkbox') {
      const input = element as HTMLInputElement;
      return [{ text: optionText(input), value: input.value || 'on', element: input }];
    }
    return [];
  }

  function resolveEnumeration(element: FormControl, controlType: ControlType): EnumResolution {
    const options = collectControlOptions(element, controlType);
    const plainOptions = options.map(({ text, value }) => ({ text, value }));
    if (!options.length) return { options: plainOptions, matched: false, rule: null };

    const fieldText = controlContextText(element);
    const optionTexts = options.map((option) => option.text).join(' ');
    const rule =
      ENUM_RULES.find((item) => item.field.test(fieldText)) ??
      ENUM_RULES.find((item) => item.options.test(optionTexts));
    if (!rule) return { options: plainOptions, matched: false, rule: null };

    let matched: ControlOption | null = null;
    for (const preferred of rule.preferred) {
      matched =
        options.find(
          (option) =>
            option.text.toLowerCase().includes(preferred.toLowerCase()) ||
            String(option.value).toLowerCase() === preferred.toLowerCase(),
        ) ?? null;
      if (matched) break;
    }
    if (!matched) matched = options.find((option) => rule.options.test(option.text)) ?? null;

    if (controlType === 'checkbox') {
      const positiveField =
        rule.key === 'boolean' &&
        /同意|接受|授权|确认|开通|启用|agree|accept|terms/i.test(fieldText);
      const negativeField =
        rule.key === 'boolean' &&
        /不同意|拒绝|取消|unsubscribe|reject|不接收/i.test(fieldText);
      const checked = negativeField ? false : positiveField || !!matched || rule.options.test(fieldText);
      if (!positiveField && !negativeField && !matched && !checked) {
        return {
          options: plainOptions,
          matched: false,
          rule: rule.label,
          reason: `命中${rule.label}规则，但未找到匹配选项`,
        };
      }
      return {
        options: plainOptions,
        matched: true,
        rule: rule.label,
        optionText: checked ? '勾选' : '不勾选',
        optionValue: options[0].value,
        checked,
        reason: `枚举规则：${rule.label} → ${checked ? '勾选' : '不勾选'}`,
      };
    }
    if (!matched) {
      return {
        options: plainOptions,
        matched: false,
        rule: rule.label,
        reason: `命中${rule.label}规则，但未找到匹配选项`,
      };
    }
    return {
      options: plainOptions,
      matched: true,
      rule: rule.label,
      optionText: matched.text,
      optionValue: matched.value,
      reason: `枚举规则：${rule.label} → ${matched.text}`,
    };
  }

  function dynamic(value: string): boolean {
    return typeof value === 'string' && value.length > 0 && DYNAMIC.test(value);
  }

  function stableAttributeSelector(
    element: Element,
  ): { selector: string; stability: Stability } | null {
    const tag = element.tagName.toLowerCase();
    if (element.id && !dynamic(element.id) && /^[A-Za-z][\w:-]*$/.test(element.id)) {
      return { selector: `#${escapeCss(element.id)}`, stability: 'high' };
    }
    for (const attribute of ['data-testid', 'data-test', 'data-field', 'data-id', 'name', 'aria-label']) {
      const value = element.getAttribute(attribute);
      if (value && !dynamic(value) && value.length < 80) {
        return { selector: `[${attribute}="${escapeCss(value)}"]`, stability: 'high' };
      }
    }
    const classes = Array.from(element.classList ?? []).filter(
      (name) => !dynamic(name) && name.length < 40 && !/^(is-|has-|active|disabled|hidden)$/.test(name),
    );
    if (classes.length) {
      return {
        selector: `${tag}.${classes
          .slice(0, 2)
          .map(escapeCss)
          .join('.')}`,
        stability: 'medium',
      };
    }
    return null;
  }

  function structuralSelector(element: Element): string {
    const root = nodeRoot(element);
    const rootHost = 'host' in root ? root.host : null;
    const parts: string[] = [];
    let node: Element | null = element;
    while (node) {
      const current: Element = node;
      let part = current.tagName.toLowerCase();
      if (current.id && !dynamic(current.id)) {
        part += `#${escapeCss(current.id)}`;
        parts.unshift(part);
        break;
      }
      const parent = current.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((child) => child.tagName === current.tagName);
        if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(current) + 1})`;
      }
      parts.unshift(part);
      if (isUnique(root, parts.join(' > '), element)) break;
      if (current === document.documentElement || current === rootHost) break;
      node = current.parentElement;
    }
    return parts.join(' > ');
  }

  function buildCss(element: Element): { selector: string; stability: Stability; unique?: boolean } {
    const root = nodeRoot(element);
    const stable = stableAttributeSelector(element);
    if (stable && isUnique(root, stable.selector, element)) {
      return { selector: stable.selector, stability: stable.stability };
    }
    const structural = structuralSelector(element);
    const unique = isUnique(root, structural, element);
    return { selector: structural, stability: unique && stable ? stable.stability : 'low', unique };
  }

  function buildXPath(element: Element): string {
    if (element.id && !dynamic(element.id)) return `//*[@id="${escapeXPath(element.id)}"]`;
    const parts: string[] = [];
    let node: Element | null = element;
    while (node) {
      const current: Element = node;
      let part = current.tagName.toLowerCase();
      const parent = current.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((child) => child.tagName === current.tagName);
        if (siblings.length > 1) part += `[${siblings.indexOf(current) + 1}]`;
      }
      parts.unshift(part);
      if (!parent || current === document.documentElement) break;
      node = parent;
    }
    return `/${parts.join('/')}`;
  }

  function xpathUnique(element: Element, xpath: string): boolean {
    try {
      const result = document.evaluate(
        xpath,
        nodeRoot(element),
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null,
      );
      return result.snapshotLength === 1 && result.snapshotItem(0) === element;
    } catch {
      return false;
    }
  }

  function frameLabel(): string {
    const pieces: string[] = [];
    try {
      let win: Window = window;
      while (win && win !== win.top) {
        const frame = win.frameElement as HTMLIFrameElement | null;
        if (!frame) break;
        let label = frame.tagName.toLowerCase();
        if (frame.id && !dynamic(frame.id)) label += `#${escapeCss(frame.id)}`;
        if (frame.name) label += `[name="${escapeCss(frame.name)}"]`;
        pieces.unshift(label);
        win = win.parent;
      }
    } catch {
      // Cross-origin ancestors are not readable.
    }
    return pieces.length ? pieces.join(' > ') : 'top';
  }

  function isSensitiveElement(element: FormControl): boolean {
    if (element instanceof HTMLInputElement && element.type.toLowerCase() === 'password') return true;
    const autocomplete = (element.getAttribute('autocomplete') ?? '').trim().toLowerCase();
    if (
      autocomplete === 'cc' ||
      autocomplete.startsWith('cc-') ||
      autocomplete.includes('password') ||
      autocomplete.includes('one-time-code')
    ) {
      return true;
    }
    return SENSITIVE_TEXT_PATTERN.test(controlContextText(element));
  }

  function isFillable(element: FormControl): boolean {
    const controlType = detectControlType(element);
    if (!controlType || controlType === 'select-multiple') return false;
    if (element.disabled) return false;
    if (!(element instanceof HTMLSelectElement) && element.readOnly) return false;
    if (isSensitiveElement(element)) return false;
    return true;
  }

  async function getSettings(): Promise<Settings> {
    if (settingsCache) return settingsCache;
    try {
      settingsCache = bridge?.readSettings ? await bridge.readSettings() : cloneDefaultSettings();
    } catch {
      settingsCache = cloneDefaultSettings();
    }
    return settingsCache;
  }

  function inferKind(
    element: FormControl,
    settings: Settings,
  ): { kind: string | null; value: string; score: number } {
    if (!bridge?.classify || !bridge?.generate) return { kind: null, value: '', score: 0 };
    try {
      const context = bridge.buildContext(element);
      const ranked = bridge.classify(context, settings.enabledKinds);
      const top = ranked?.[0];
      if (!top || !(top.score > 0)) return { kind: null, value: '', score: 0 };
      let value = bridge.generate(top.kind, { mode: settings.defaultMode });
      if (top.kind === 'date' || top.kind === 'birthDate') {
        value = formatDateValue(value, resolveDateFormat(element, context));
      }
      return {
        kind: top.kind,
        value,
        score: top.score,
      };
    } catch {
      return { kind: null, value: '', score: 0 };
    }
  }

  async function scanLocal(): Promise<{ entries: ScanEntry[]; error: string | null; debug: ScanDebug }> {
    const settings = await getSettings();
    if (isHostDisabled(location.hostname, settings.disabledDomains)) {
      return {
        entries: [],
        error: '当前网站已在 FormMint 设置中禁用',
        debug: { total: 0, included: 0, errors: 0 },
      };
    }

    const elements = collectScanElements();
    const visibleElements = elements.filter(isVisible);
    const label = frameLabel();
    const results: ScanEntry[] = [];
    const elementMap = new Map<number, FormControl>();
    const seenRadioGroups = new Set<string>();
    let errors = 0;

    visibleElements.forEach((element, localIndex) => {
      try {
        const controlType = detectControlType(element);
        if (!controlType) return;

        if (controlType === 'radio' && element.name) {
          const scope = element.form ? element.form.id || element.form.name || 'form' : 'doc';
          const scopeRoot = nodeRoot(element) === document ? 'top' : 'shadow';
          const groupKey = `${scopeRoot}:${scope}:${element.name}`;
          if (seenRadioGroups.has(groupKey)) return;
          seenRadioGroups.add(groupKey);
        }

        const css = buildCss(element);
        const xpath = buildXPath(element);
        const sensitive = isSensitiveElement(element);
        const fillable = isFillable(element);
        let inference: { kind: string | null; value: string; score: number } = {
          kind: null,
          value: '',
          score: 0,
        };
        let enumInfo: EnumResolution | null = null;

        if (fillable && (controlType === 'select' || controlType === 'radio' || controlType === 'checkbox')) {
          enumInfo = resolveEnumeration(element, controlType);
          if (enumInfo.matched) {
            inference = {
              kind: enumInfo.rule ?? '选项',
              value: enumInfo.optionText ?? '',
              score: 90,
            };
          }
        } else if (fillable) {
          inference = inferKind(element, settings);
        }

        const rawText =
          controlType === 'select'
            ? Array.from((element as HTMLSelectElement).options)
                .map((option) => (option.textContent ?? '').trim())
                .filter(Boolean)
                .join(' / ')
            : sensitive
              ? ''
              : (enumInfo?.options?.[0]?.text ?? String((element as HTMLInputElement).value ?? ''));

        elementMap.set(localIndex, element);
        results.push({
          localIndex,
          tag: element.tagName.toLowerCase(),
          controlType,
          text: String(rawText).replace(/\s+/g, ' ').trim().slice(0, 60),
          css: css.selector,
          xpath,
          cssUnique: css.unique !== false,
          xpathUnique: fillable || element.id ? xpathUnique(element, xpath) : true,
          stability: css.stability,
          fillable,
          matchable: true,
          enumOptions: enumInfo?.options ?? null,
          enumReason: enumInfo?.reason ?? null,
          enumMatched: enumInfo?.matched ?? false,
          optionValue: enumInfo?.optionValue ?? null,
          checked: enumInfo?.checked ?? null,
          kind: inference.kind,
          value: inference.value,
          score: inference.score,
          frameLabel: label,
          frameUrl: location.href.slice(0, 160),
        });
      } catch {
        errors += 1;
      }
    });

    results.sort((a, b) => {
      const rank = STABILITY_RANK[a.stability] - STABILITY_RANK[b.stability];
      if (rank !== 0) return rank;
      if (a.fillable !== b.fillable) return a.fillable ? -1 : 1;
      return a.localIndex - b.localIndex;
    });

    localElements = elementMap;
    return {
      entries: results.slice(0, MAX_RESULTS),
      error: null,
      debug: { total: elements.length, included: results.length, errors },
    };
  }

  function sendToBackground(message: unknown): void {
    try {
      const result = api.runtime.sendMessage(message) as unknown as Promise<unknown> | undefined;
      if (result && typeof result.catch === 'function') {
        void result.catch(() => undefined);
      }
    } catch {
      // Background may be temporarily unavailable.
    }
  }

  function sendAction(action: ScanAction): void {
    sendToBackground({ type: 'FORM_MINT_SCAN_ACTION', action });
  }

  function keyOf(entry: ScanEntry): string {
    return `${entry.scanId ?? ''}:${entry.localIndex}`;
  }

  function ensureRoot(): ShadowRoot {
    if (shadowRoot) return shadowRoot;
    const host = document.createElement('div');
    host.id = 'formmint-scanner-root';
    host.style.cssText =
      'all:initial;position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;';
    shadowRoot = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = scannerCss;
    overlayHost = document.createElement('div');
    overlayHost.className = 'fm-scan-overlay';
    panelHost = document.createElement('div');
    panelHost.className = 'fm-scan-panel-host';
    toastHost = document.createElement('div');
    toastHost.className = 'fm-scan-toast-host';
    shadowRoot.append(style, overlayHost, panelHost, toastHost);
    (document.fullscreenElement ?? document.documentElement).append(host);

    window.addEventListener('scroll', positionOverlays, { passive: true, capture: true });
    window.addEventListener('resize', positionOverlays, { passive: true });
    window.addEventListener('resize', clampPanelOnResize, { passive: true });
    return shadowRoot;
  }

  function clearOverlays(): void {
    if (overlayHost) overlayHost.replaceChildren();
  }

  function positionOverlays(): void {
    if (!overlayHost) return;
    const badges = overlayHost.querySelectorAll<HTMLElement>('[data-local]');
    badges.forEach((badge) => {
      const element = localElements.get(Number(badge.dataset.local));
      if (!element || !element.isConnected) {
        badge.style.display = 'none';
        return;
      }
      const rect = element.getBoundingClientRect();
      if (
        rect.bottom < 0 ||
        rect.top > window.innerHeight ||
        rect.right < 0 ||
        rect.left > window.innerWidth
      ) {
        badge.style.display = 'none';
        if (badge.dataset.outline) {
          const outline = overlayHost?.querySelector<HTMLElement>(
            `[data-outline="${badge.dataset.outline}"]`,
          );
          if (outline) outline.style.display = 'none';
        }
        return;
      }
      badge.style.display = '';
      badge.style.left = `${rect.left}px`;
      badge.style.top = `${rect.top}px`;
      if (badge.dataset.outline) {
        const outline = overlayHost?.querySelector<HTMLElement>(
          `[data-outline="${badge.dataset.outline}"]`,
        );
        if (outline) {
          outline.style.display = '';
          outline.style.left = `${rect.left}px`;
          outline.style.top = `${rect.top}px`;
          outline.style.width = `${rect.width}px`;
          outline.style.height = `${rect.height}px`;
        }
      }
    });
  }

  function renderOverlays(): void {
    ensureRoot();
    clearOverlays();
    if (overlayHidden || !myScanId) return;

    const mine = allEntries.filter((entry) => entry.scanId === myScanId);
    mine.forEach((entry) => {
      const element = localElements.get(entry.localIndex);
      if (!element || !element.isConnected) return;

      const outline = document.createElement('div');
      outline.className = 'fm-scan-outline';
      outline.dataset.outline = String(entry.localIndex);
      if (entry.stability === 'low') outline.classList.add('is-low');
      overlayHost?.append(outline);

      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'fm-scan-badge';
      if (entry.stability === 'low') badge.classList.add('is-low');
      else if (entry.fillable) badge.classList.add('is-fillable');
      badge.textContent = String(entry.globalIndex ?? entry.localIndex + 1);
      badge.dataset.local = String(entry.localIndex);
      badge.dataset.outline = String(entry.localIndex);
      badge.title = `${entry.tag} · ${entry.fillable ? '可填入' : '可匹配'} · ${entry.css}`;
      badge.addEventListener('pointerdown', (event) => event.preventDefault());
      badge.addEventListener('click', () =>
        sendAction({
          type: 'FORM_MINT_SCAN_FOCUS',
          globalIndex: entry.globalIndex,
          scanId: entry.scanId,
        }),
      );
      badge.addEventListener('pointerenter', () =>
        sendAction({ type: 'FORM_MINT_SCAN_HOVER', globalIndex: entry.globalIndex }),
      );
      badge.addEventListener('pointerleave', () =>
        sendAction({ type: 'FORM_MINT_SCAN_HOVER', globalIndex: null }),
      );
      overlayHost?.append(badge);
    });

    positionOverlays();
  }

  function make<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string,
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function clampPanelOffset(x: number, y: number, panel: HTMLElement): { x: number; y: number } {
    const edge = 8;
    const maxX = Math.max(edge, window.innerWidth - panel.offsetWidth - edge);
    const maxY = Math.max(edge, window.innerHeight - panel.offsetHeight - edge);
    return {
      x: Math.min(Math.max(edge, x), maxX),
      y: Math.min(Math.max(edge, y), maxY),
    };
  }

  function applyPanelPosition(panel: HTMLElement): void {
    if (!panelOffset) return;
    const next = clampPanelOffset(panelOffset.x, panelOffset.y, panel);
    panelOffset = next;
    panel.style.right = 'auto';
    panel.style.left = `${Math.round(next.x)}px`;
    panel.style.top = `${Math.round(next.y)}px`;
  }

  function makePanelDraggable(panel: HTMLElement, handle: HTMLElement): void {
    handle.addEventListener('pointerdown', (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if ((event.target as HTMLElement | null)?.closest('.fm-scan-icon-btn')) return;

      const rect = panel.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const originX = rect.left;
      const originY = rect.top;
      const pointerId = event.pointerId;

      try {
        handle.setPointerCapture(pointerId);
      } catch {
        // Pointer capture may be unavailable.
      }
      panel.classList.add('is-dragging');
      event.preventDefault();

      const onMove = (moveEvent: PointerEvent): void => {
        if (moveEvent.pointerId !== pointerId) return;
        panelOffset = clampPanelOffset(
          originX + moveEvent.clientX - startX,
          originY + moveEvent.clientY - startY,
          panel,
        );
        panel.style.right = 'auto';
        panel.style.left = `${Math.round(panelOffset.x)}px`;
        panel.style.top = `${Math.round(panelOffset.y)}px`;
      };
      const onEnd = (endEvent: PointerEvent): void => {
        if (endEvent.pointerId !== pointerId) return;
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onEnd);
        handle.removeEventListener('pointercancel', onEnd);
        panel.classList.remove('is-dragging');
        try {
          if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
        } catch {
          // Ignore capture release failures.
        }
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onEnd);
      handle.addEventListener('pointercancel', onEnd);
    });
  }

  function clampPanelOnResize(): void {
    if (!panelOffset || !panelHost) return;
    const panel = panelHost.querySelector<HTMLElement>('.fm-scan-panel');
    if (!panel) return;
    applyPanelPosition(panel);
  }

  function closePanel(): void {
    panelClosed = true;
    observer?.disconnect();
    observer = null;
    if (rescanTimer !== null) {
      window.clearTimeout(rescanTimer);
      rescanTimer = null;
    }
    myScanId = null;
    allEntries = [];
    selectedKeys.clear();
    panelHost?.replaceChildren();
    clearOverlays();
    toastHost?.replaceChildren();
  }

  function renderLoading(): void {
    if (!IS_TOP || panelClosed) return;
    ensureRoot();
    panelHost?.replaceChildren();
    const panel = make('div', 'fm-scan-panel');
    const header = make('div', 'fm-scan-header');
    header.append(make('div', 'fm-scan-title', 'FormMint · 页面元素识别'));
    const body = make('div', 'fm-scan-loading', '正在扫描整页元素…');
    panel.append(header, body);
    panelHost?.append(panel);
    applyPanelPosition(panel);
    makePanelDraggable(panel, header);
  }

  function matchesSearch(entry: ScanEntry, query: string): boolean {
    if (!query) return true;
    const kind = entry.kind;
    if (!kind) return false;
    const label = bridge?.labels?.[kind]?.label ?? kind;
    return String(label).toLowerCase().includes(query);
  }

  function renderPanel(): void {
    if (!IS_TOP || panelClosed) return;
    ensureRoot();
    panelHost?.replaceChildren();

    const panel = make('div', 'fm-scan-panel');
    const header = make('div', 'fm-scan-header');
    const title = make('div', 'fm-scan-title', 'FormMint · 表单控件识别');
    const close = make('button', 'fm-scan-icon-btn', '×');
    close.type = 'button';
    close.title = '关闭';
    const requestClose = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      closePanel();
      sendAction({ type: 'FORM_MINT_SCAN_CLOSE' });
    };
    close.addEventListener('pointerdown', requestClose);
    close.addEventListener('click', requestClose);
    header.append(title, close);

    const stats = make('div', 'fm-scan-stats');
    const fillableCount = allEntries.filter((entry) => entry.fillable && entry.value).length;
    stats.append(
      make('span', 'fm-scan-stat', `共 ${allEntries.length} 项`),
      make('span', 'fm-scan-stat is-fill', `可填入 ${fillableCount}`),
      make('span', 'fm-scan-stat', `控件 ${allEntries.length}`),
      make('span', 'fm-scan-stat', `来源 ${frameSummaries.length} 个`),
    );

    const searchRow = make('div', 'fm-scan-search-row');
    const searchInput = make('input', 'fm-scan-search');
    searchInput.type = 'search';
    searchInput.placeholder = '搜索类型中文名（如：学号 / 学院 / 项目简介）';
    searchInput.setAttribute('aria-label', '按类型中文名搜索');
    searchInput.value = searchText;
    const clearSearch = make('button', 'fm-scan-search-clear', '清除');
    clearSearch.type = 'button';
    clearSearch.addEventListener('click', () => {
      searchInput.value = '';
      searchText = '';
      drawList();
      searchInput.focus();
    });
    searchInput.addEventListener('input', () => {
      searchText = searchInput.value.trim().toLowerCase();
      drawList();
    });
    searchRow.append(searchInput, clearSearch);

    const toolbar = make('div', 'fm-scan-toolbar');

    // 类别：全部 / 仅可填入 / 仅未识别
    const categoryFilter = make('select', 'fm-scan-select');
    categoryFilter.setAttribute('aria-label', '按填入状态筛选');
    categoryFilter.title = '按填入状态筛选';
    const categoryOptions: Array<[string, string]> = [
      ['all', '全部字段'],
      ['fillable', '仅可填入'],
      ['unfilled', '仅未识别'],
    ];
    categoryOptions.forEach(([value, label]) => {
      const option = make('option', '', label);
      option.value = value;
      categoryFilter.append(option);
    });
    categoryFilter.value = categoryFilterValue;

    // 来源：仅在实际存在多个来源时显示，单帧场景隐藏
    const sources: Array<{ id: string; label: string }> = [];
    const seenSources = new Set<string>();
    allEntries.forEach((entry) => {
      const key = entry.scanId ?? '';
      if (seenSources.has(key)) return;
      seenSources.add(key);
      const name =
        entry.frameLabel === 'top' ? '主页面' : `子页面 ${entry.frameLabel}`;
      sources.push({ id: key, label: name });
    });
    const showSourceFilter = sources.length > 1;
    const sourceFilter = make('select', 'fm-scan-select');
    sourceFilter.setAttribute('aria-label', '按来源页面筛选');
    sourceFilter.title = '按来源页面筛选';
    if (showSourceFilter) {
      const sourceOptions: Array<[string, string]> = [['all', '全部来源']];
      sources.forEach((source) => sourceOptions.push([source.id, source.label]));
      sourceOptions.forEach(([value, label]) => {
        const option = make('option', '', label);
        option.value = value;
        sourceFilter.append(option);
      });
      sourceFilter.value = sources.some((item) => item.id === sourceFilterValue)
        ? sourceFilterValue
        : 'all';
      sourceFilterValue = sourceFilter.value;
    } else {
      sourceFilterValue = 'all';
    }

    // 控件类型：从实际结果中提取，替代技术性的"稳定性"筛选
    const presentTypes = Array.from(
      new Set(allEntries.map((entry) => entry.controlType).filter(Boolean)),
    );
    const controlTypeFilter = make('select', 'fm-scan-select');
    controlTypeFilter.setAttribute('aria-label', '按控件类型筛选');
    controlTypeFilter.title = '按控件类型筛选';
    const controlTypeOptions: Array<[string, string]> = [['all', '全部控件']];
    presentTypes.forEach((type) =>
      controlTypeOptions.push([type, CONTROL_LABELS[type] ?? type]),
    );
    controlTypeOptions.forEach(([value, label]) => {
      const option = make('option', '', label);
      option.value = value;
      controlTypeFilter.append(option);
    });
    controlTypeFilter.value = presentTypes.some((type) => type === controlTypeFilterValue)
      ? controlTypeFilterValue
      : 'all';
    controlTypeFilterValue = controlTypeFilter.value;

    const visibleFilters = showSourceFilter ? 3 : 2;
    toolbar.style.gridTemplateColumns = `repeat(${visibleFilters}, minmax(0, 1fr))`;
    toolbar.append(categoryFilter, controlTypeFilter);
    if (showSourceFilter) toolbar.append(sourceFilter);

    const actions = make('div', 'fm-scan-actions');
    const fillSelected = make('button', 'fm-scan-btn is-primary', '填入勾选');
    fillSelected.type = 'button';
    fillSelected.addEventListener('click', fillChecked);
    const fillAll = make('button', 'fm-scan-btn', '一键填入全部');
    fillAll.type = 'button';
    fillAll.addEventListener('click', fillEverything);
    const rescan = make('button', 'fm-scan-btn', '重新扫描');
    rescan.type = 'button';
    rescan.addEventListener('click', () =>
      sendToBackground({ type: 'FORM_MINT_SCAN_REQUEST' }),
    );
    const toggle = make('button', 'fm-scan-btn', overlayHidden ? '显示高亮' : '隐藏高亮');
    toggle.type = 'button';
    toggle.addEventListener('click', () =>
      sendAction({ type: 'FORM_MINT_SCAN_TOGGLE_OVERLAY' }),
    );
    actions.append(fillSelected, fillAll, rescan, toggle);

    const list = make('div', 'fm-scan-list');
    const hint = make(
      'div',
      'fm-scan-hint',
      '已收窄为表单控件（输入框/下拉/单选/复选）；检测到弹窗时仅扫描弹窗内控件。勾选后填入；点击条目可定位。选择器和 XPath 仅在所属帧内有效。',
    );

    function drawList(): void {
      list.replaceChildren();
      const visible = allEntries.filter((entry) => {
        const canFill = entry.fillable && Boolean(entry.value);
        if (categoryFilterValue === 'fillable' && !canFill) return false;
        if (categoryFilterValue === 'unfilled' && canFill) return false;
        if (
          showSourceFilter &&
          sourceFilterValue !== 'all' &&
          (entry.scanId ?? '') !== sourceFilterValue
        ) {
          return false;
        }
        if (
          controlTypeFilterValue !== 'all' &&
          entry.controlType !== controlTypeFilterValue
        ) {
          return false;
        }
        if (!matchesSearch(entry, searchText)) return false;
        return true;
      });

      if (visible.length === 0) {
        const frameError = frameSummaries.find((item) => item.error)?.error ?? null;
        list.append(make('div', 'fm-scan-empty', frameError ?? '没有符合筛选条件的元素'));
        return;
      }

      visible.forEach((entry) => {
        const row = make('div', 'fm-scan-row');
        row.dataset.global = String(entry.globalIndex);
        if (hoveredIndex === entry.globalIndex) row.classList.add('is-hovered');

        const checkbox = make('input', 'fm-scan-check');
        checkbox.type = 'checkbox';
        checkbox.checked = selectedKeys.has(keyOf(entry));
        checkbox.disabled = !entry.fillable || !entry.value;
        checkbox.addEventListener('change', () => {
          if (checkbox.checked) selectedKeys.add(keyOf(entry));
          else selectedKeys.delete(keyOf(entry));
        });

        const index = make('span', 'fm-scan-index', String(entry.globalIndex));
        if (entry.stability === 'low') index.classList.add('is-low');
        else if (entry.fillable && entry.value) index.classList.add('is-fill');

        const main = make('div', 'fm-scan-row-main');
        const top = make('div', 'fm-scan-row-top');
        top.append(make('span', 'fm-scan-tag', entry.tag));
        const controlLabels: Record<string, string> = {
          text: '输入框',
          textarea: '文本域',
          select: '下拉',
          radio: '单选',
          checkbox: '复选',
        };
        if (entry.controlType) {
          top.append(
            make(
              'span',
              'fm-scan-badge-inline is-kind',
              controlLabels[entry.controlType] ?? entry.controlType,
            ),
          );
        }
        if (entry.fillable && entry.value) {
          top.append(make('span', 'fm-scan-badge-inline is-fill', '可填入'));
        }
        if (entry.enumMatched) top.append(make('span', 'fm-scan-badge-inline', '辅助选择'));
        if (entry.kind) top.append(make('span', 'fm-scan-badge-inline is-kind', entry.kind));
        main.append(top);

        if (entry.text) main.append(make('div', 'fm-scan-selector', entry.text));
        if (Array.isArray(entry.enumOptions) && entry.enumOptions.length) {
          const options = entry.enumOptions
            .slice(0, 8)
            .map((option) => option.text || option.value)
            .filter(Boolean)
            .join(' / ');
          main.append(
            make(
              'div',
              'fm-scan-selector',
              `选项: ${options}${entry.enumOptions.length > 8 ? ' …' : ''}`,
            ),
          );
        }
        if (entry.value) main.append(make('div', 'fm-scan-value', `推荐: ${entry.value}`));
        if (entry.enumReason) {
          main.append(
            make('div', entry.enumMatched ? 'fm-scan-value' : 'fm-scan-warn', entry.enumReason),
          );
        }
        main.append(make('div', 'fm-scan-selector', `CSS: ${entry.css}`));
        main.append(make('div', 'fm-scan-selector', `XPath: ${entry.xpath}`));
        if (!entry.cssUnique || !entry.xpathUnique) {
          main.append(make('div', 'fm-scan-warn', '选择器可能匹配多个元素'));
        }
        main.append(make('div', 'fm-scan-frame', `${entry.frameLabel} · ${entry.frameUrl}`));

        row.append(checkbox, index, main);
        row.addEventListener('pointerenter', () =>
          sendAction({ type: 'FORM_MINT_SCAN_HOVER', globalIndex: entry.globalIndex }),
        );
        row.addEventListener('pointerleave', () =>
          sendAction({ type: 'FORM_MINT_SCAN_HOVER', globalIndex: null }),
        );
        row.addEventListener('click', (event) => {
          if (event.target === checkbox) return;
          sendAction({
            type: 'FORM_MINT_SCAN_FOCUS',
            globalIndex: entry.globalIndex,
            scanId: entry.scanId,
          });
        });
        list.append(row);
      });
    }

    categoryFilter.addEventListener('change', () => {
      categoryFilterValue = categoryFilter.value as typeof categoryFilterValue;
      drawList();
    });
    controlTypeFilter.addEventListener('change', () => {
      controlTypeFilterValue = controlTypeFilter.value;
      drawList();
    });
    if (showSourceFilter) {
      sourceFilter.addEventListener('change', () => {
        sourceFilterValue = sourceFilter.value;
        drawList();
      });
    }
    drawList();

    panel.append(header, stats, searchRow, toolbar, actions, list, hint);
    panelHost?.append(panel);
    applyPanelPosition(panel);
    makePanelDraggable(panel, header);
  }

  function updateHovered(globalIndex: number | null): void {
    hoveredIndex = globalIndex;
    if (!IS_TOP || !panelHost) return;
    panelHost.querySelectorAll<HTMLElement>('.fm-scan-row').forEach((row) => {
      row.classList.toggle('is-hovered', Number(row.dataset.global) === globalIndex);
    });
    if (overlayHost) {
      overlayHost.querySelectorAll<HTMLElement>('.fm-scan-badge').forEach((badge) => {
        const entry = allEntries.find(
          (item) =>
            item.localIndex === Number(badge.dataset.local) && item.scanId === myScanId,
        );
        badge.classList.toggle('is-hovered', !!entry && entry.globalIndex === globalIndex);
      });
    }
  }

  function showToast(
    text: string,
    actionLabel: string | null,
    onAction: (() => void) | null,
    tone?: string,
  ): void {
    ensureRoot();
    toastHost?.replaceChildren();
    const toast = make('div', `fm-scan-toast${tone === 'warn' ? ' is-warn' : ''}`);
    toast.append(make('span', 'fm-scan-toast-dot'), make('span', 'fm-scan-toast-text', text));
    if (actionLabel && onAction) {
      const button = make('button', 'fm-scan-toast-action', actionLabel);
      button.type = 'button';
      button.addEventListener('click', () => {
        toastHost?.replaceChildren();
        onAction();
      });
      toast.append(button);
    }
    toastHost?.append(toast);
    window.setTimeout(
      () => {
        if (toastHost?.contains(toast)) toastHost.replaceChildren();
      },
      actionLabel ? 5000 : 3000,
    );
  }

  function radioGroup(element: HTMLInputElement): HTMLInputElement[] {
    if (!(element instanceof HTMLInputElement) || element.type !== 'radio') return [element];
    const root = nodeRoot(element);
    const group = element.name
      ? Array.from(root.querySelectorAll<HTMLInputElement>('input[type="radio"]')).filter(
          (node) => node.name === element.name,
        )
      : [element];
    return group.length ? group : [element];
  }

  function writeSelect(element: HTMLSelectElement, value: string | null | undefined): WriteResult {
    const before = element.value;
    const target = String(value ?? '');
    try {
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
      const tracker = (element as HTMLSelectElement & ReactTracked)._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') tracker.setValue('');
      if (setter) setter.call(element, target);
      else element.value = target;
      element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    } catch {
      // Verify below.
    }
    if (element.value !== target) {
      try {
        element.value = before;
      } catch {
        // Ignore.
      }
      return { ok: false, reason: 'format' };
    }
    return { ok: true, snapshot: { controlType: 'select', element, before, after: target } };
  }

  function writeChoice(
    element: HTMLInputElement,
    controlType: 'radio' | 'checkbox',
    meta: FillMeta,
  ): WriteResult {
    const group = controlType === 'radio' ? radioGroup(element) : [element];
    const target =
      controlType === 'radio'
        ? (group.find((node) => node.value === meta.optionValue) ?? null)
        : element;
    if (!target?.isConnected) return { ok: false, reason: 'detached' };
    const desired = controlType === 'radio' ? true : !!meta.checked;
    const states = group.map((node) => ({ element: node, checked: !!node.checked }));
    try {
      if (!!target.checked !== desired) target.click();
    } catch {
      // Verify below.
    }
    if (!!target.checked !== desired) return { ok: false, reason: 'choice' };
    return { ok: true, snapshot: { controlType, states } };
  }

  function writeValue(
    element: FormControl | undefined,
    value: string,
    meta: FillMeta = {},
  ): WriteResult {
    if (!element || !element.isConnected) return { ok: false, reason: 'detached' };
    const controlType =
      meta.controlType ??
      (element instanceof HTMLSelectElement
        ? 'select'
        : element instanceof HTMLTextAreaElement
          ? 'textarea'
          : 'text');
    if (controlType === 'select') return writeSelect(element as HTMLSelectElement, value);
    if (controlType === 'radio' || controlType === 'checkbox') {
      return writeChoice(element as HTMLInputElement, controlType, meta);
    }
    const textElement = element as HTMLInputElement | HTMLTextAreaElement;
    const before = textElement.value;
    let start: number | null = null;
    let end: number | null = null;
    try {
      start = textElement.selectionStart;
      end = textElement.selectionEnd;
    } catch {
      // Selection is not supported.
    }
    try {
      const prototype =
        textElement instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
      const tracker = (textElement as (HTMLInputElement | HTMLTextAreaElement) & ReactTracked)
        ._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') tracker.setValue('');
      if (setter) setter.call(textElement, value);
      else textElement.value = value;
      textElement.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          composed: true,
          inputType: 'insertText',
          data: value,
        }),
      );
      textElement.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    } catch {
      // Fall through to verification.
    }
    if (textElement.value !== value) {
      try {
        textElement.value = before;
      } catch {
        // Ignore.
      }
      return { ok: false, reason: 'format' };
    }
    return {
      ok: true,
      snapshot: { controlType: 'text', element: textElement, before, after: value, start, end },
    };
  }

  function restoreValue(snapshot: Snapshot): boolean {
    if (snapshot.controlType === 'select') {
      const element = snapshot.element;
      if (!element?.isConnected) return false;
      try {
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
        const tracker = (element as HTMLSelectElement & ReactTracked)._valueTracker;
        if (tracker && typeof tracker.setValue === 'function') tracker.setValue('');
        if (setter) setter.call(element, snapshot.before);
        else element.value = snapshot.before;
        element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      } catch {
        return false;
      }
      return true;
    }
    if (snapshot.controlType === 'radio' || snapshot.controlType === 'checkbox') {
      const states = Array.isArray(snapshot.states) ? snapshot.states : [];
      if (snapshot.controlType === 'checkbox') {
        const state = states[0];
        if (!state?.element?.isConnected) return false;
        if (!!state.element.checked !== !!state.checked) state.element.click();
        return true;
      }
      const originallyChecked = states.find((state) => state.checked);
      if (originallyChecked?.element?.isConnected) {
        if (!originallyChecked.element.checked) originallyChecked.element.click();
      } else {
        const current = states.find((state) => state.element?.isConnected && state.element.checked);
        if (current) {
          current.element.checked = false;
          current.element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
        }
      }
      return true;
    }
    const textSnapshot = snapshot as TextSnapshot;
    const element = textSnapshot.element;
    if (!element?.isConnected) return false;
    const prototype =
      element instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    try {
      const tracker = (element as (HTMLInputElement | HTMLTextAreaElement) & ReactTracked)
        ._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') tracker.setValue('');
      if (setter) setter.call(element, textSnapshot.before);
      else element.value = textSnapshot.before;
      element.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          composed: true,
          inputType: 'insertText',
          data: textSnapshot.before,
        }),
      );
      element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      if (textSnapshot.start !== null && textSnapshot.end !== null) {
        element.focus({ preventScroll: true });
        element.setSelectionRange(textSnapshot.start, textSnapshot.end);
      }
    } catch {
      return false;
    }
    return true;
  }

  function fillChecked(): void {
    const items = allEntries.filter(
      (entry) => selectedKeys.has(keyOf(entry)) && entry.fillable && entry.value,
    );
    if (items.length === 0) {
      showToast('请先勾选要填入的字段', null, null, 'warn');
      return;
    }
    sendFill(items);
  }

  function fillEverything(): void {
    const items = allEntries.filter((entry) => entry.fillable && entry.value);
    if (items.length === 0) {
      showToast('没有可填入的字段', null, null, 'warn');
      return;
    }
    sendFill(items);
  }

  function sendFill(items: ScanEntry[]): void {
    const actionId = uid();
    sendAction({ type: 'FORM_MINT_SCAN_FILL', actionId, items });
  }

  function handleFill(action: ScanAction): void {
    if (!myScanId || !action.actionId) return;
    const items = Array.isArray(action.items) ? action.items : [];
    const mine = items.filter((item) => item.scanId === myScanId);
    if (mine.length === 0) return;
    const actionId = action.actionId;
    let ok = 0;
    let fail = 0;
    mine.forEach((item) => {
      const element = localElements.get(item.localIndex);
      const result = writeValue(element, item.optionValue ?? item.value, {
        controlType: item.controlType,
        optionValue: item.optionValue,
        checked: item.checked,
      });
      if (result.ok) {
        snapshots.set(`${actionId}:${item.scanId ?? ''}:${item.localIndex}`, {
          ...result.snapshot,
          actionId,
        } as Snapshot);
        ok += 1;
      } else {
        fail += 1;
      }
    });
    sendToBackground({
      type: 'FORM_MINT_SCAN_FILL_RESULT',
      actionId,
      ok,
      fail,
      scanId: myScanId,
    });
  }

  function handleUndo(action: ScanAction): void {
    if (!myScanId) return;
    let restored = 0;
    for (const [key, snapshot] of Array.from(snapshots.entries())) {
      if (action.actionId && snapshot.actionId !== action.actionId) continue;
      if (!key.includes(`:${myScanId}:`)) continue;
      if (restoreValue(snapshot)) {
        snapshots.delete(key);
        restored += 1;
      }
    }
    if (restored > 0 && IS_TOP) showToast(`已撤销 ${restored} 项填入`, null, null);
  }

  function handleFocus(action: ScanAction): void {
    if (action.scanId && action.scanId !== myScanId) return;
    const entry = allEntries.find(
      (item) => item.globalIndex === action.globalIndex && item.scanId === myScanId,
    );
    if (!entry) return;
    const element = localElements.get(entry.localIndex);
    if (!element?.isConnected) return;
    element.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const outline = overlayHost?.querySelector<HTMLElement>(
      `[data-outline="${entry.localIndex}"]`,
    );
    if (outline) {
      outline.classList.add('is-flash');
      window.setTimeout(() => outline.classList.remove('is-flash'), 1200);
    }
  }

  function handleResults(message: ScanResultsMessage): void {
    if (panelClosed) return;
    allEntries = message.results ?? [];
    frameSummaries = message.frames ?? [];
    selectedKeys = new Set(
      [...selectedKeys].filter((key) => allEntries.some((entry) => keyOf(entry) === key)),
    );
    if (!myScanId) myScanId = allEntries[0]?.scanId ?? null;
    renderPanel();
    renderOverlays();
    observeChanges();
  }

  function handleUpdate(message: ScanUpdateMessage): void {
    if (panelClosed) return;
    const payload = message.payload;
    if (!payload?.scanId) return;
    const entries = Array.isArray(payload.entries) ? payload.entries : [];
    const previous = new Map(
      allEntries
        .filter((entry) => entry.scanId === payload.scanId)
        .map((entry) => [entry.localIndex, entry.globalIndex]),
    );
    allEntries = allEntries.filter((entry) => entry.scanId !== payload.scanId);
    let maxIndex = allEntries.reduce((max, entry) => Math.max(max, entry.globalIndex ?? 0), 0);
    entries.forEach((entry) => {
      const globalIndex = previous.get(entry.localIndex) ?? ++maxIndex;
      allEntries.push({ ...entry, scanId: payload.scanId, globalIndex });
    });
    renderPanel();
    renderOverlays();
  }

  function observeChanges(): void {
    observer?.disconnect();
    observer = new MutationObserver(() => {
      if (rescanTimer !== null) window.clearTimeout(rescanTimer);
      rescanTimer = window.setTimeout(async () => {
        if (!myScanId) return;
        const result = await scanLocal();
        sendToBackground({
          type: 'FORM_MINT_SCAN_FRAME_UPDATE',
          payload: { scanId: myScanId, entries: result.entries },
        });
      }, 400);
    });
    observer.observe(document, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        'id',
        'name',
        'class',
        'style',
        'value',
        'data-testid',
        'aria-label',
        'autocomplete',
      ],
    });
  }

  async function beginScan(requestId: string): Promise<void> {
    panelClosed = false;
    myScanId = uid();
    settingsCache = null;
    if (IS_TOP) {
      allEntries = [];
      selectedKeys.clear();
      renderLoading();
    }
    const result = await scanLocal();
    const payload: ScanFramePayload = {
      scanId: myScanId,
      entries: result.entries,
      error: result.error,
      debug: result.debug,
      frameLabel: frameLabel(),
      frameUrl: location.href.slice(0, 160),
      isTop: IS_TOP,
    };
    sendToBackground({ type: 'FORM_MINT_SCAN_FRAME_RESULT', requestId, payload });
    observeChanges();
  }

  api.runtime.onMessage.addListener((raw: unknown) => {
    if (!raw || typeof raw !== 'object') return;
    const message = raw as Record<string, unknown>;
    const type = message.type;

    if (type === 'FORM_MINT_SCAN_START') {
      void beginScan((message as unknown as ScanStartMessage).requestId);
      return;
    }

    if (type === 'FORM_MINT_SCAN_RESULTS') {
      handleResults(message as unknown as ScanResultsMessage);
      return;
    }

    if (type === 'FORM_MINT_SCAN_UPDATE') {
      handleUpdate(message as unknown as ScanUpdateMessage);
      return;
    }

    if (type === 'FORM_MINT_SCAN_FILL_RESULT' && IS_TOP) {
      if (panelClosed) return;
      const result = message as unknown as ScanFillResultMessage;
      const aggregate = fillAggregation.get(result.actionId) ?? { ok: 0, fail: 0 };
      aggregate.ok += result.ok ?? 0;
      aggregate.fail += result.fail ?? 0;
      if (aggregate.timer !== undefined) window.clearTimeout(aggregate.timer);
      aggregate.timer = window.setTimeout(() => {
        fillAggregation.delete(result.actionId);
        const text = `已填入 ${aggregate.ok} 项${aggregate.fail ? `，失败 ${aggregate.fail} 项` : ''}`;
        showToast(
          text,
          '撤销',
          () => sendAction({ type: 'FORM_MINT_SCAN_UNDO', actionId: result.actionId }),
          aggregate.fail ? 'warn' : '',
        );
      }, 350);
      fillAggregation.set(result.actionId, aggregate);
      return;
    }

    const isActionEnvelope = type === 'FORM_MINT_SCAN_ACTION';
    const isBareAction =
      typeof type === 'string' &&
      type.startsWith('FORM_MINT_SCAN_') &&
      !NON_ACTION_TYPES.has(type);
    if (!isActionEnvelope && !isBareAction) return;
    const action = (isActionEnvelope ? message.action : message) as ScanAction | undefined;
    if (!action?.type) return;

    switch (action.type) {
      case 'FORM_MINT_SCAN_FILL':
        handleFill(action);
        break;
      case 'FORM_MINT_SCAN_UNDO':
        handleUndo(action);
        break;
      case 'FORM_MINT_SCAN_FOCUS':
        handleFocus(action);
        break;
      case 'FORM_MINT_SCAN_HOVER':
        updateHovered(action.globalIndex ?? null);
        break;
      case 'FORM_MINT_SCAN_TOGGLE_OVERLAY':
        overlayHidden = !overlayHidden;
        renderOverlays();
        if (IS_TOP) renderPanel();
        break;
      case 'FORM_MINT_SCAN_CLOSE':
        closePanel();
        break;
      default:
        break;
    }
  });

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !IS_TOP || !myScanId) return;
      closePanel();
      sendAction({ type: 'FORM_MINT_SCAN_CLOSE' });
    },
    true,
  );
}

main();
