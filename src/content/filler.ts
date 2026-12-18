import {
  COMPACT_DATE_FORMAT,
  DEFAULT_DATE_FORMAT,
  NATIVE_DATE_FORMATS,
  detectDateFormatFromPattern,
  detectDateFormatFromText,
  type DateFormatSpec,
  type NativeDateInputType,
} from '../core/dateFormat';
import type { FieldContext } from '../core/inference';

export type TextField = HTMLInputElement | HTMLTextAreaElement;
export type FieldElement = TextField | HTMLSelectElement;

const SUPPORTED_INPUT_TYPES = new Set([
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

export const SENSITIVE_TEXT_PATTERN =
  /密码|验证码|动态码|短信码|口令|信用卡|银行卡|储蓄卡|借记卡|贷记卡|支付卡|提款卡|工资卡|银联|credit[\s_-]?card|bank[\s_-]?card|debit[\s_-]?card|master[\s_-]?card|union[\s_-]?pay|\bvisa\b|(?<!会员|就诊|医保|社保|医疗|健康|门禁|积分|学生|图书|借书|公交|交通|加油|员工|住院|门诊|病历)卡号|\bcard[\s_-]?(?:no|number|num)\b|password|passcode|one[\s_-]?time|otp|sms[\s_-]?code|verification[\s_-]?code|cvv|cvc/i;

const NEARBY_CONTAINER_SELECTOR =
  '.el-form-item, .ant-form-item, .form-item, .form-group, .form-field, .field, [role="group"]';

const NEARBY_LABEL_SELECTOR =
  'label, .el-form-item__label, .ant-form-item-label, .form-label, .field-label, legend';

function cleanText(value: string | null | undefined, maxLength = 80): string {
  if (!value) return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function getDeepActiveElement(): Element | null {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

function collectNearbyText(el: FieldElement): string {
  const texts: string[] = [];
  const seen = new Set<string>();
  const push = (value: string | null | undefined) => {
    const text = cleanText(value, 60);
    if (text && !seen.has(text)) {
      seen.add(text);
      texts.push(text);
    }
  };

  const container = el.closest(NEARBY_CONTAINER_SELECTOR);
  if (container) {
    const labels = container.querySelectorAll(NEARBY_LABEL_SELECTOR);
    labels.forEach((label) => push(label.textContent));
  }

  let node: Element | null = el;
  for (let depth = 0; depth < 3 && node; depth += 1) {
    const previous = node.previousElementSibling;
    if (previous && !previous.querySelector('input, textarea, select')) {
      const text = cleanText(previous.textContent, 60);
      if (text && text.length <= 40) push(text);
    }
    node = node.parentElement;
  }

  return texts.join(' ');
}

export function getFieldContext(el: FieldElement): FieldContext {
  const labelTexts: string[] = [];
  const seen = new Set<string>();
  const pushLabel = (value: string | null | undefined) => {
    const text = cleanText(value, 60);
    if (text && !seen.has(text)) {
      seen.add(text);
      labelTexts.push(text);
    }
  };

  if (el.labels) {
    for (const label of Array.from(el.labels)) pushLabel(label.textContent);
  }

  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    for (const id of labelledBy.split(/\s+/)) {
      if (id) pushLabel(document.getElementById(id)?.textContent);
    }
  }

  const wrappingLabel = el.closest('label');
  if (wrappingLabel) pushLabel(wrappingLabel.textContent);

  return {
    label: labelTexts.join(' '),
    ariaLabel: cleanText(el.getAttribute('aria-label'), 60),
    placeholder: cleanText(el.getAttribute('placeholder'), 80),
    name: el.getAttribute('name') ?? '',
    id: el.getAttribute('id') ?? '',
    autocomplete: el.getAttribute('autocomplete') ?? '',
    type: el instanceof HTMLInputElement ? el.type : 'textarea',
    inputMode: el.getAttribute('inputmode') ?? '',
    nearText: collectNearbyText(el),
  };
}

export function getSensitiveReason(el: TextField, context: FieldContext): string | null {
  if (el instanceof HTMLInputElement && el.type.toLowerCase() === 'password') {
    return 'sensitive';
  }

  const autocomplete = (el.getAttribute('autocomplete') ?? '').trim().toLowerCase();
  if (
    autocomplete === 'cc' ||
    autocomplete.startsWith('cc-') ||
    autocomplete.includes('password') ||
    autocomplete.includes('one-time-code')
  ) {
    return 'sensitive';
  }

  const meta = [
    context.label,
    context.ariaLabel,
    context.placeholder,
    context.name,
    context.id,
    context.nearText,
  ].join(' ');
  if (SENSITIVE_TEXT_PATTERN.test(meta)) return 'sensitive';
  return null;
}

export function getNativeDateInputType(element: FieldElement): NativeDateInputType | null {
  if (!(element instanceof HTMLInputElement)) return null;
  const type = (element.type || '').toLowerCase();
  if (type === 'date' || type === 'month' || type === 'datetime-local') return type;
  return null;
}

export function resolveDateFormat(element: FieldElement, context?: FieldContext): DateFormatSpec {
  const native = getNativeDateInputType(element);
  if (native) return NATIVE_DATE_FORMATS[native];

  if (element instanceof HTMLInputElement) {
    for (const attr of ['data-format', 'data-date-format', 'data-mask', 'data-date-mask']) {
      const spec = detectDateFormatFromText(element.getAttribute(attr));
      if (spec) return spec;
    }
  }

  const ctx = context ?? getFieldContext(element);
  for (const text of [ctx.placeholder, ctx.ariaLabel, ctx.label, ctx.nearText]) {
    const spec = detectDateFormatFromText(text);
    if (spec) return spec;
  }

  if (element instanceof HTMLInputElement) {
    const patternSpec = detectDateFormatFromPattern(element.getAttribute('pattern'));
    if (patternSpec) return patternSpec;
    const valueSpec = detectDateFormatFromText(element.value);
    if (valueSpec) return valueSpec;
    const titleSpec = detectDateFormatFromText(element.getAttribute('title'));
    if (titleSpec) return titleSpec;
    if (element.maxLength === 8) return COMPACT_DATE_FORMAT;
  }

  return DEFAULT_DATE_FORMAT;
}

export type TargetResolution =
  | { ok: true; target: TextField; context: FieldContext }
  | { ok: false; message: string };

export function resolveTarget(): TargetResolution {
  const active = getDeepActiveElement();
  if (!active) {
    return { ok: false, message: '请先把光标放在输入框中' };
  }

  if (!(active instanceof HTMLInputElement) && !(active instanceof HTMLTextAreaElement)) {
    if ((active as HTMLElement).isContentEditable) {
      return { ok: false, message: '暂不支持富文本编辑器，请在普通输入框中触发' };
    }
    return { ok: false, message: '请先把光标放在输入框中' };
  }

  const target: TextField = active;
  if (target instanceof HTMLInputElement) {
    const type = (target.type || 'text').toLowerCase();
    if (type === 'password') {
      return { ok: false, message: '密码、验证码、支付等敏感字段不会被填充' };
    }
    if (!SUPPORTED_INPUT_TYPES.has(type)) {
      return { ok: false, message: '当前输入框类型暂不支持，请使用文本或日期输入框' };
    }
  }

  if (target.disabled || target.readOnly) {
    return { ok: false, message: '当前输入框不可编辑' };
  }

  const context = getFieldContext(target);
  if (getSensitiveReason(target, context)) {
    return { ok: false, message: '密码、验证码、支付等敏感字段不会被填充' };
  }

  return { ok: true, target, context };
}

export interface FillSnapshot {
  element: TextField;
  before: string;
  after: string;
  selectionStart: number | null;
  selectionEnd: number | null;
}

export type FillResult = { ok: true; snapshot: FillSnapshot } | { ok: false; reason: 'format' | 'detached' };

export function setNativeValue(element: TextField, value: string): void {
  const prototype =
    element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  if (setter) {
    setter.call(element, value);
  } else {
    element.value = value;
  }
}

export function dispatchValueEvents(element: TextField, value: string): void {
  element.dispatchEvent(
    new InputEvent('input', {
      bubbles: true,
      composed: true,
      inputType: 'insertText',
      data: value,
    }),
  );
  element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
}

function applyValue(element: TextField, value: string): void {
  setNativeValue(element, value);
  dispatchValueEvents(element, value);
}

function readSelection(element: TextField): [number | null, number | null] {
  try {
    return [element.selectionStart, element.selectionEnd];
  } catch {
    return [null, null];
  }
}

export function fillElement(element: TextField, value: string): FillResult {
  if (!element.isConnected) return { ok: false, reason: 'detached' };

  const before = element.value;
  const [selectionStart, selectionEnd] = readSelection(element);
  applyValue(element, value);

  if (element.value !== value) {
    applyValue(element, before);
    return { ok: false, reason: 'format' };
  }

  return {
    ok: true,
    snapshot: {
      element,
      before,
      after: element.value,
      selectionStart,
      selectionEnd,
    },
  };
}

export type UndoResult = { ok: true } | { ok: false; reason: 'changed' | 'detached' };

export function undoFill(snapshot: FillSnapshot): UndoResult {
  const { element } = snapshot;
  if (!element.isConnected) return { ok: false, reason: 'detached' };
  if (element.value !== snapshot.after) return { ok: false, reason: 'changed' };

  applyValue(element, snapshot.before);

  try {
    element.focus({ preventScroll: true });
    if (snapshot.selectionStart !== null && snapshot.selectionEnd !== null) {
      const max = element.value.length;
      element.setSelectionRange(
        Math.min(snapshot.selectionStart, max),
        Math.min(snapshot.selectionEnd, max),
      );
    }
  } catch {
    // Some input types (email, number) do not support selection ranges.
  }

  return { ok: true };
}
