import type { DataMode, FieldKind } from '../../shared/kinds';
import {
  BUILDING_NAMES,
  EMAIL_FIRST_NAMES,
  EMAIL_GIVEN_NAMES,
  EMAIL_REALISTIC_DOMAINS,
  GIVEN_NAME_PAIRS,
  GIVEN_NAME_SINGLES,
  LANDLINE_AREA_CODES,
  MOBILE_PREFIXES,
  REGIONS,
  STREETS,
  SURNAMES,
  TEST_NAME_POOL,
} from './pools';
import { digits, int, mulberry32, pick, randomSeed, type Rng } from './rng';

export type { Rng } from './rng';
export { mulberry32, randomSeed } from './rng';

export interface GenerateOptions {
  mode: DataMode;
  rng?: Rng;
}

export const USCC_CHARSET = '0123456789ABCDEFGHJKLMNPQRTUWXY';
const USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];
const ID_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const ID_CHECK_CHARS = '10X98765432';

export function computeIdCardCheckChar(first17: string): string {
  let sum = 0;
  for (let i = 0; i < 17; i += 1) sum += Number(first17[i]) * (ID_WEIGHTS[i] as number);
  return ID_CHECK_CHARS[sum % 11] as string;
}

export function isValidIdCard(value: string): boolean {
  if (!/^\d{17}[\dX]$/.test(value)) return false;
  return computeIdCardCheckChar(value.slice(0, 17)) === value[17];
}

export function computeCreditCodeCheckChar(first17: string): string {
  let sum = 0;
  for (let i = 0; i < 17; i += 1) {
    const index = USCC_CHARSET.indexOf(first17[i] as string);
    if (index < 0) throw new Error(`Invalid USCC character at ${i}`);
    sum += index * (USCC_WEIGHTS[i] as number);
  }
  const check = 31 - (sum % 31);
  return USCC_CHARSET[check === 31 ? 0 : check] as string;
}

export function isValidCreditCode(value: string): boolean {
  if (!/^[0-9A-HJ-NPQRTUWXY]{18}$/.test(value)) return false;
  return computeCreditCodeCheckChar(value.slice(0, 17)) === value[17];
}

function generateName(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return pick(rng, TEST_NAME_POOL);
  const surname = pick(rng, SURNAMES);
  const given = rng() < 0.65 ? pick(rng, GIVEN_NAME_PAIRS) : pick(rng, GIVEN_NAME_SINGLES);
  return `${surname}${given}`;
}

function generateMobile(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '00000000000';
  return `${pick(rng, MOBILE_PREFIXES)}${digits(rng, 8)}`;
}

function generateLandline(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '000-00000000';
  const areaCode = pick(rng, LANDLINE_AREA_CODES);
  const local = `${int(rng, 2, 8)}${digits(rng, 7)}`;
  return `${areaCode}-${local}`;
}

function generateEmail(rng: Rng, mode: DataMode): string {
  const first = pick(rng, EMAIL_FIRST_NAMES);
  const given = pick(rng, EMAIL_GIVEN_NAMES);
  if (mode === 'test') {
    return `test.${given}.${first}${int(rng, 10, 99)}@example.test`;
  }
  const suffix = rng() < 0.45 ? '' : String(int(rng, 10, 999));
  const domain = pick(rng, EMAIL_REALISTIC_DOMAINS);
  return `${given}.${first}${suffix}@${domain}`;
}

function generateIdCard(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return `TEST-ID-${digits(rng, 6)}`;
  const region = pick(rng, REGIONS);
  const year = int(rng, 1972, 2003);
  const month = int(rng, 1, 12);
  const maxDay = new Date(year, month, 0).getDate();
  const day = int(rng, 1, maxDay);
  const sequence = String(int(rng, 1, 999)).padStart(3, '0');
  const first17 = `${region.code}${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}${sequence}`;
  return `${first17}${computeIdCardCheckChar(first17)}`;
}

function generateAddress(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '测试省测试市测试区测试路1号';
  const region = pick(rng, REGIONS);
  const street = pick(rng, STREETS);
  const number = int(rng, 1, 199);
  const floor = int(rng, 1, 28);
  const room = String(int(rng, 1, 8)).padStart(2, '0');
  const prefix = `${region.province}${region.city}${region.district}${street}${number}号`;
  if (rng() < 0.55) {
    return `${prefix}${int(rng, 2, 18)}幢${int(rng, 1, 4)}单元${floor}${room}室`;
  }
  return `${prefix}${pick(rng, BUILDING_NAMES)}${floor}${room}室`;
}

function generateCreditCode(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return `TEST-USCC-${digits(rng, 6)}`;
  const region = pick(rng, REGIONS);
  const category = pick(rng, ['1', '1', '1', '2', '3']);
  let orgCode = '';
  for (let i = 0; i < 9; i += 1) orgCode += pick(rng, [...USCC_CHARSET]);
  const first17 = `9${category}${region.code}${orgCode}`;
  return `${first17}${computeCreditCodeCheckChar(first17)}`;
}

export function generateValue(kind: FieldKind, options: GenerateOptions): string {
  const rng = options.rng ?? mulberry32(randomSeed());
  const { mode } = options;
  switch (kind) {
    case 'name':
      return generateName(rng, mode);
    case 'mobile':
      return generateMobile(rng, mode);
    case 'landline':
      return generateLandline(rng, mode);
    case 'email':
      return generateEmail(rng, mode);
    case 'idCard':
      return generateIdCard(rng, mode);
    case 'address':
      return generateAddress(rng, mode);
    case 'creditCode':
      return generateCreditCode(rng, mode);
    default: {
      const exhaustive: never = kind;
      throw new Error(`Unsupported kind: ${String(exhaustive)}`);
    }
  }
}
