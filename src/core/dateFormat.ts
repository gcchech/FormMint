export type DateOrder = 'ymd' | 'mdy' | 'dmy';
export type NativeDateInputType = 'date' | 'month' | 'datetime-local';

export interface DateFormatSpec {
  template: string;
  order: DateOrder;
  monthOnly: boolean;
  hasTime: boolean;
  nativeType: NativeDateInputType | null;
}

export interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function makeSpec(template: string, nativeType: NativeDateInputType | null = null): DateFormatSpec {
  const yearIndex = template.search(/YYYY|YY/);
  const monthIndex = template.search(/MM|M/);
  const dayIndex = template.search(/DD|D/);
  const sequence = (
    [
      ['y', yearIndex],
      ['m', monthIndex],
      ['d', dayIndex],
    ] as const
  )
    .filter(([, index]) => index >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([key]) => key)
    .join('');
  const order: DateOrder = sequence.startsWith('m') ? 'mdy' : sequence.startsWith('d') ? 'dmy' : 'ymd';
  return {
    template,
    order,
    monthOnly: dayIndex < 0,
    hasTime: /HH/.test(template),
    nativeType,
  };
}

export const DEFAULT_DATE_FORMAT: DateFormatSpec = makeSpec('YYYY-MM-DD');
export const COMPACT_DATE_FORMAT: DateFormatSpec = makeSpec('YYYYMMDD');
export const NATIVE_DATE_FORMATS: Record<NativeDateInputType, DateFormatSpec> = {
  date: makeSpec('YYYY-MM-DD', 'date'),
  month: makeSpec('YYYY-MM', 'month'),
  'datetime-local': makeSpec('YYYY-MM-DDTHH:mm', 'datetime-local'),
};

function appendTime(spec: DateFormatSpec | null, source: string): DateFormatSpec | null {
  if (!spec || spec.hasTime) return spec;
  const match = /(HH)\s*([:时])\s*(MM)(?:\s*([:分])\s*(SS))?/.exec(source);
  if (!match) return spec;
  const chinese = match[2] === '时';
  const time = chinese
    ? match[4]
      ? 'HH时mm分ss秒'
      : 'HH时mm分'
    : match[4]
      ? 'HH:mm:ss'
      : 'HH:mm';
  const connector = /(?:DD|D)\s*T\s*HH/.test(source) ? 'T' : ' ';
  return makeSpec(`${spec.template}${connector}${time}`, spec.nativeType);
}

function sampleTokens(monthRaw: string, dayRaw: string): [string, string] {
  return [monthRaw.length === 2 ? 'MM' : 'M', dayRaw.length === 2 ? 'DD' : 'D'];
}

export function detectDateFormatFromText(input: string | undefined | null): DateFormatSpec | null {
  if (!input) return null;
  const original = input.normalize('NFKC');
  const upper = original.toUpperCase();
  const finish = (spec: DateFormatSpec | null) => appendTime(spec, upper);

  let match = /(YYYY|YY)\s*年\s*(MM|M)\s*月\s*(DD|D)\s*(日)?/.exec(upper);
  if (match) {
    return finish(makeSpec(`${match[1]}年${match[2]}月${match[3]}${match[4] ? '日' : ''}`));
  }

  match = /(?<![A-Z])(YYYY|YY)\s*([-/.])\s*(MM|M)\s*\2\s*(DD|D)/.exec(upper);
  if (match) return finish(makeSpec(`${match[1]}${match[2]}${match[3]}${match[2]}${match[4]}`));

  match = /(?<![A-Z])(MM|M)\s*([-/.])\s*(DD|D)\s*\2\s*(YYYY|YY)/.exec(upper);
  if (match) return finish(makeSpec(`${match[1]}${match[2]}${match[3]}${match[2]}${match[4]}`));

  match = /(?<![A-Z])(DD|D)\s*([-/.])\s*(MM|M)\s*\2\s*(YYYY|YY)/.exec(upper);
  if (match) return finish(makeSpec(`${match[1]}${match[2]}${match[3]}${match[2]}${match[4]}`));

  match = /(?<![A-Z])(YYYY|YY)(MM|M)(DD|D)(?![A-Z])/.exec(upper);
  if (match) return finish(makeSpec(`${match[1]}${match[2]}${match[3]}`));

  match = /(YYYY|YY)\s*年\s*(MM|M)\s*月/.exec(upper);
  if (match) return finish(makeSpec(`${match[1]}年${match[2]}月`));

  match = /(?<![A-Z])(YYYY|YY)\s*([-/.])\s*(MM|M)(?![A-Z])/.exec(upper);
  if (match) return finish(makeSpec(`${match[1]}${match[2]}${match[3]}`));

  match = /(?<![A-Z])(YYYY|YY)(MM|M)(?![A-Z])/.exec(upper);
  if (match) return finish(makeSpec(`${match[1]}${match[2]}`));

  match = /(?:^|\D)((?:19|20)\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/.exec(original);
  if (match) {
    const [monthTok, dayTok] = sampleTokens(match[2], match[3]);
    return finish(makeSpec(`YYYY年${monthTok}月${dayTok}日`));
  }

  match = /(?:^|\D)((?:19|20)\d{2})\s*([-/.])\s*(\d{1,2})\s*\2\s*(\d{1,2})(?!\d)/.exec(original);
  if (match) {
    const [monthTok, dayTok] = sampleTokens(match[3], match[4]);
    return finish(makeSpec(`YYYY${match[2]}${monthTok}${match[2]}${dayTok}`));
  }

  match = /(?:^|\D)((?:19|20)\d{2})(\d{2})(\d{2})(?!\d)/.exec(original);
  if (match) return finish(makeSpec('YYYYMMDD'));

  match = /(?:^|\D)(\d{1,2})\s*([-/.])\s*(\d{1,2})\s*\2\s*((?:19|20)\d{2})(?!\d)/.exec(original);
  if (match) {
    const first = Number(match[1]);
    const second = Number(match[3]);
    const isDmy = first > 12 || (second <= 12 && match[2] === '.');
    const monthRaw = isDmy ? match[3] : match[1];
    const dayRaw = isDmy ? match[1] : match[3];
    const [monthTok, dayTok] = sampleTokens(monthRaw, dayRaw);
    const head = isDmy ? `${dayTok}${match[2]}${monthTok}` : `${monthTok}${match[2]}${dayTok}`;
    return finish(makeSpec(`${head}${match[2]}YYYY`));
  }

  match = /(?:^|\D)((?:19|20)\d{2})\s*年\s*(\d{1,2})\s*月/.exec(original);
  if (match) return finish(makeSpec(`YYYY年${match[2].length === 2 ? 'MM' : 'M'}月`));

  match = /(?:^|\D)((?:19|20)\d{2})\s*([-/.])\s*(\d{1,2})(?!\d|\s*[-/.]\s*\d)/.exec(original);
  if (match) {
    return finish(makeSpec(`YYYY${match[2]}${match[3].length === 2 ? 'MM' : 'M'}`));
  }

  return null;
}

function extractSeparator(raw: string): string | null {
  const cleaned = raw.replace(/\\/g, '');
  if (cleaned === '') return '';
  if (/^[-/.]$/.test(cleaned)) return cleaned;
  return null;
}

export function detectDateFormatFromPattern(
  pattern: string | undefined | null,
): DateFormatSpec | null {
  if (!pattern) return null;
  const compact = pattern.replace(/\s+/g, '');
  const tokenRe =
    /\\d\{(\d+)\}|\[0-9\]\{(\d+)\}|\[\\d\]\{(\d+)\}|\\d|\[0-9\]|\[\\d\]/g;
  const tokens: { length: number; index: number; end: number }[] = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(compact))) {
    const length = Number(match[1] ?? match[2] ?? match[3] ?? '1');
    tokens.push({ length, index: match.index, end: tokenRe.lastIndex });
  }
  if (tokens.length === 1 && tokens[0].length === 8) return makeSpec('YYYYMMDD');
  if (
    tokens.length === 3 &&
    tokens[0].length === 4 &&
    tokens[1].length <= 2 &&
    tokens[2].length <= 2
  ) {
    const sep = extractSeparator(compact.slice(tokens[0].end, tokens[1].index));
    if (sep === null) return null;
    const monthTok = tokens[1].length === 2 ? 'MM' : 'M';
    const dayTok = tokens[2].length === 2 ? 'DD' : 'D';
    return makeSpec(`YYYY${sep}${monthTok}${sep}${dayTok}`);
  }
  if (tokens.length === 2 && tokens[0].length === 4 && tokens[1].length <= 2) {
    const sep = extractSeparator(compact.slice(tokens[0].end, tokens[1].index));
    if (sep === null) return null;
    return makeSpec(`YYYY${sep}${tokens[1].length === 2 ? 'MM' : 'M'}`);
  }
  return null;
}

export function parseIsoDate(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: 0,
    minute: 0,
    second: 0,
  };
}

function isCalendarDate(parts: DateParts): boolean {
  if (parts.year < 1 || parts.year > 9999) return false;
  if (parts.month < 1 || parts.month > 12 || parts.day < 1 || parts.day > 31) return false;
  const date = new Date(parts.year, parts.month - 1, parts.day);
  return (
    date.getFullYear() === parts.year &&
    date.getMonth() === parts.month - 1 &&
    date.getDate() === parts.day
  );
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

export function formatDateParts(parts: DateParts, format: DateFormatSpec): string {
  return format.template.replace(/YYYY|YY|MM|M|DD|D|HH|H|mm|ss/g, (token) => {
    switch (token) {
      case 'YYYY':
        return pad(parts.year, 4);
      case 'YY':
        return pad(parts.year % 100, 2);
      case 'MM':
        return pad(parts.month, 2);
      case 'M':
        return String(parts.month);
      case 'DD':
        return pad(parts.day, 2);
      case 'D':
        return String(parts.day);
      case 'HH':
        return pad(parts.hour, 2);
      case 'H':
        return String(parts.hour);
      case 'mm':
        return pad(parts.minute, 2);
      case 'ss':
        return pad(parts.second, 2);
      default:
        return token;
    }
  });
}

export function formatDateValue(iso: string, format: DateFormatSpec): string {
  let parts = parseIsoDate(iso);
  if (!parts) {
    parts = { year: 2000, month: 1, day: 1, hour: 0, minute: 0, second: 0 };
  } else if (format.nativeType && !isCalendarDate(parts)) {
    // 原生日期控件只接受合法日历值，测试模式的 0000-00-00 需回退到可识别的合法日期。
    parts = { year: 1900, month: 1, day: 1, hour: 0, minute: 0, second: 0 };
  }
  return formatDateParts(parts, format);
}
