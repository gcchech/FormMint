import { describe, expect, it } from 'vitest';
import {
  computeCreditCodeCheckChar,
  computeIdCardCheckChar,
  generateValue,
  isValidCreditCode,
  isValidIdCard,
  mulberry32,
} from '../../src/core/generators';
import { REGIONS, TEST_NAME_POOL } from '../../src/core/generators/pools';
import { KIND_ORDER, type FieldKind } from '../../src/shared/kinds';

const rngFor = (seed: number) => mulberry32(seed);

describe('generators - realistic mode', () => {
  it('generates format-valid mobile numbers', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const value = generateValue('mobile', { mode: 'realistic', rng: rngFor(seed) });
      expect(value).toMatch(/^1[3-9]\d{9}$/);
    }
  });

  it('generates landline numbers with hyphen', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const value = generateValue('landline', { mode: 'realistic', rng: rngFor(seed) });
      expect(value).toMatch(/^0\d{2,3}-[2-8]\d{7}$/);
    }
  });

  it('generates emails on reserved example domains', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const value = generateValue('email', { mode: 'realistic', rng: rngFor(seed) });
      expect(value).toMatch(/^[a-z]+\.[a-z]+\d*@example\.(com|net|org)$/);
    }
  });

  it('generates synthetic Chinese names', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const value = generateValue('name', { mode: 'realistic', rng: rngFor(seed) });
      expect(value).toMatch(/^[\u4e00-\u9fff]{2,3}$/);
    }
  });

  it('generates ID cards with valid checksum, area code and birth date', () => {
    const regionCodes = new Set(REGIONS.map((region) => region.code));
    for (let seed = 1; seed <= 300; seed += 1) {
      const value = generateValue('idCard', { mode: 'realistic', rng: rngFor(seed) });
      expect(value).toMatch(/^\d{17}[\dX]$/);
      expect(isValidIdCard(value)).toBe(true);
      expect(regionCodes.has(value.slice(0, 6))).toBe(true);

      const year = Number(value.slice(6, 10));
      const month = Number(value.slice(10, 12));
      const day = Number(value.slice(12, 14));
      const date = new Date(year, month - 1, day);
      expect(year).toBeGreaterThanOrEqual(1972);
      expect(year).toBeLessThanOrEqual(2003);
      expect(date.getFullYear()).toBe(year);
      expect(date.getMonth()).toBe(month - 1);
      expect(date.getDate()).toBe(day);
    }
  });

  it('generates synthetic addresses without test markers', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const value = generateValue('address', { mode: 'realistic', rng: rngFor(seed) });
      expect(value.length).toBeGreaterThan(15);
      expect(value).not.toMatch(/测试省|TEST/i);
      expect(value).toMatch(/^.+省|^北京市|^上海市|^天津市|^重庆市/);
    }
  });

  it('generates credit codes with valid checksum', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const value = generateValue('creditCode', { mode: 'realistic', rng: rngFor(seed) });
      expect(value).toMatch(/^[0-9A-HJ-NPQRTUWXY]{18}$/);
      expect(isValidCreditCode(value)).toBe(true);
      expect(computeCreditCodeCheckChar(value.slice(0, 17))).toBe(value[17]);
    }
  });

  it('is deterministic when given the same seeded RNG', () => {
    for (const kind of KIND_ORDER) {
      const first = generateValue(kind, { mode: 'realistic', rng: rngFor(2026) });
      const second = generateValue(kind, { mode: 'realistic', rng: rngFor(2026) });
      expect(second).toBe(first);
    }
  });

  it('matches known ID check characters', () => {
    expect(computeIdCardCheckChar('11010519491231002')).toBe('X');
    expect(computeIdCardCheckChar('11010519491231001')).not.toBe('X');
  });
});

describe('generators - explicit test mode', () => {
  it('produces clearly recognizable test values', () => {
    const seeds: Record<FieldKind, number> = {
      name: 1,
      mobile: 2,
      email: 3,
      idCard: 4,
      address: 5,
      creditCode: 6,
      landline: 7,
    };

    expect(TEST_NAME_POOL).toContain(generateValue('name', { mode: 'test', rng: rngFor(seeds.name) }));
    expect(generateValue('mobile', { mode: 'test', rng: rngFor(seeds.mobile) })).toBe('00000000000');
    expect(generateValue('landline', { mode: 'test', rng: rngFor(seeds.landline) })).toBe('000-00000000');
    expect(generateValue('email', { mode: 'test', rng: rngFor(seeds.email) })).toMatch(
      /^test\.[a-z]+\.[a-z]+\d+@example\.test$/,
    );
    expect(generateValue('idCard', { mode: 'test', rng: rngFor(seeds.idCard) })).toMatch(/^TEST-ID-\d{6}$/);
    expect(generateValue('address', { mode: 'test', rng: rngFor(seeds.address) })).toContain('测试');
    expect(generateValue('creditCode', { mode: 'test', rng: rngFor(seeds.creditCode) })).toMatch(
      /^TEST-USCC-\d{6}$/,
    );
  });
});
