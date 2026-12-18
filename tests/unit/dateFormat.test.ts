import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DATE_FORMAT,
  NATIVE_DATE_FORMATS,
  detectDateFormatFromPattern,
  detectDateFormatFromText,
  formatDateValue,
} from '../../src/core/dateFormat';

function templateOf(text: string): string | null {
  return detectDateFormatFromText(text)?.template ?? null;
}

describe('date format detection', () => {
  it('recognizes common year-first formats', () => {
    expect(templateOf('YYYY-MM-DD')).toBe('YYYY-MM-DD');
    expect(templateOf('yyyy/mm/dd')).toBe('YYYY/MM/DD');
    expect(templateOf('YYYY.MM.DD')).toBe('YYYY.MM.DD');
    expect(templateOf('YYYYMMDD')).toBe('YYYYMMDD');
    expect(templateOf('yy-mm-dd')).toBe('YY-MM-DD');
    expect(templateOf('YYYY年MM月DD日')).toBe('YYYY年MM月DD日');
    expect(templateOf('请输入日期（YYYY年M月D日）')).toBe('YYYY年M月D日');
  });

  it('recognizes month-first and day-first formats', () => {
    const mdy = detectDateFormatFromText('MM/DD/YYYY');
    expect(mdy?.template).toBe('MM/DD/YYYY');
    expect(mdy?.order).toBe('mdy');
    const dmy = detectDateFormatFromText('DD/MM/YYYY');
    expect(dmy?.template).toBe('DD/MM/YYYY');
    expect(dmy?.order).toBe('dmy');
    expect(templateOf('MM-DD-YYYY')).toBe('MM-DD-YYYY');
    expect(templateOf('DD.MM.YYYY')).toBe('DD.MM.YYYY');
  });

  it('recognizes month-only formats', () => {
    const month = detectDateFormatFromText('YYYY-MM');
    expect(month?.template).toBe('YYYY-MM');
    expect(month?.monthOnly).toBe(true);
    expect(templateOf('YYYY年MM月')).toBe('YYYY年MM月');
    expect(templateOf('YYYY/MM')).toBe('YYYY/MM');
    expect(templateOf('YYYYMM')).toBe('YYYYMM');
  });

  it('detects format from sample dates in placeholder or label', () => {
    expect(templateOf('请选择日期，如 2025-03-18')).toBe('YYYY-MM-DD');
    expect(templateOf('例如：2025/3/8')).toBe('YYYY/M/D');
    expect(templateOf('如 2025年3月8日')).toBe('YYYY年M月D日');
    expect(templateOf('例 20250318')).toBe('YYYYMMDD');
    expect(templateOf('如 03/18/2025')).toBe('MM/DD/YYYY');
    expect(templateOf('如 18/03/2025')).toBe('DD/MM/YYYY');
    expect(templateOf('例如 18.03.2025')).toBe('DD.MM.YYYY');
    expect(templateOf('例如 2025-03')).toBe('YYYY-MM');
    expect(templateOf('例如 2025年3月')).toBe('YYYY年M月');
  });

  it('supports date-time format hints', () => {
    const spaced = detectDateFormatFromText('YYYY-MM-DD HH:mm:ss');
    expect(spaced?.template).toBe('YYYY-MM-DD HH:mm:ss');
    expect(spaced?.hasTime).toBe(true);
    const iso = detectDateFormatFromText('YYYY-MM-DDTHH:mm');
    expect(iso?.template).toBe('YYYY-MM-DDTHH:mm');
    expect(iso?.hasTime).toBe(true);
  });

  it('returns null when no format hint exists', () => {
    expect(detectDateFormatFromText('请输入日期')).toBeNull();
    expect(detectDateFormatFromText('')).toBeNull();
    expect(detectDateFormatFromText(undefined)).toBeNull();
  });

  it('recognizes format hints from pattern attributes', () => {
    expect(detectDateFormatFromPattern('\\d{4}/\\d{2}/\\d{2}')?.template).toBe('YYYY/MM/DD');
    expect(detectDateFormatFromPattern('[0-9]{4}-[0-9]{2}-[0-9]{2}')?.template).toBe(
      'YYYY-MM-DD',
    );
    expect(detectDateFormatFromPattern('\\d{8}')?.template).toBe('YYYYMMDD');
    expect(detectDateFormatFromPattern('\\d{4}-\\d{2}')?.template).toBe('YYYY-MM');
    expect(detectDateFormatFromPattern('[a-z]+')).toBeNull();
  });
});

describe('date formatting', () => {
  it('formats a generated date according to the detected template', () => {
    const scenarios: Array<[string, string]> = [
      ['YYYY-MM-DD', '2025-03-08'],
      ['YYYY/MM/DD', '2025/03/08'],
      ['YYYY.MM.DD', '2025.03.08'],
      ['YYYYMMDD', '20250308'],
      ['YY-MM-DD', '25-03-08'],
      ['YYYY年MM月DD日', '2025年03月08日'],
      ['YYYY年M月D日', '2025年3月8日'],
      ['MM/DD/YYYY', '03/08/2025'],
      ['DD/MM/YYYY', '08/03/2025'],
      ['YYYY-MM', '2025-03'],
      ['YYYY年MM月', '2025年03月'],
      ['YYYY-MM-DD HH:mm:ss', '2025-03-08 00:00:00'],
      ['YYYY-MM-DDTHH:mm', '2025-03-08T00:00'],
    ];
    for (const [hint, expected] of scenarios) {
      const spec = detectDateFormatFromText(hint);
      expect(spec, hint).not.toBeNull();
      expect(formatDateValue('2025-03-08', spec!), hint).toBe(expected);
    }
  });

  it('formats native date, month and datetime-local inputs', () => {
    expect(formatDateValue('2025-03-08', NATIVE_DATE_FORMATS.date)).toBe('2025-03-08');
    expect(formatDateValue('2025-03-08', NATIVE_DATE_FORMATS.month)).toBe('2025-03');
    expect(formatDateValue('2025-03-08', NATIVE_DATE_FORMATS['datetime-local'])).toBe(
      '2025-03-08T00:00',
    );
  });

  it('keeps test markers for text inputs but falls back to a valid date for native inputs', () => {
    const slash = detectDateFormatFromText('YYYY/MM/DD')!;
    expect(formatDateValue('0000-00-00', DEFAULT_DATE_FORMAT)).toBe('0000-00-00');
    expect(formatDateValue('0000-00-00', slash)).toBe('0000/00/00');
    expect(formatDateValue('0000-00-00', NATIVE_DATE_FORMATS.date)).toBe('1900-01-01');
    expect(formatDateValue('0000-00-00', NATIVE_DATE_FORMATS.month)).toBe('1900-01');
    expect(formatDateValue('0000-00-00', NATIVE_DATE_FORMATS['datetime-local'])).toBe(
      '1900-01-01T00:00',
    );
    expect(formatDateValue('1900-01-01', slash)).toBe('1900/01/01');
  });
});
