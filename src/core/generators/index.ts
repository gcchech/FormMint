import type { DataMode, FieldKind } from '../../shared/kinds';
import { generateLongText } from './longText';
import {
  AIRLINE_CODES,
  BANK_BRANCHES,
  BANK_NAMES,
  BUILDING_NAMES,
  COMPANY_BRANDS,
  COMPANY_INDUSTRIES,
  COMPANY_SUFFIXES,
  EDUCATION_LEVELS,
  EMAIL_FIRST_NAMES,
  EMAIL_GIVEN_NAMES,
  EMAIL_REALISTIC_DOMAINS,
  ETHNICITY_GROUPS,
  GIVEN_NAME_PAIRS,
  GIVEN_NAME_SINGLES,
  INDUSTRIES,
  IP_DOC_PREFIXES,
  JOB_TITLES,
  LANDLINE_AREA_CODES,
  LICENSE_PLATE_PROVINCES,
  MAJORS,
  MARITAL_STATUSES,
  MOBILE_PREFIXES,
  POLITICAL_STATUSES,
  POSTAL_PREFIXES,
  PRODUCT_BRANDS,
  PRODUCT_ITEMS,
  REGIONS,
  SCHOOL_SUFFIXES,
  SCHOOL_TYPES,
  STREETS,
  SURNAMES,
  TEST_NAME_POOL,
  TRAIN_PREFIXES,
  VIN_WMI,
} from './pools';
import { digits, int, mulberry32, pick, randomSeed, type Rng } from './rng';

export type { Rng } from './rng';
export { mulberry32, randomSeed } from './rng';

export interface GenerateOptions {
  mode: DataMode;
  rng?: Rng;
  multiline?: boolean;
  regenerate?: boolean;
}

export const USCC_CHARSET = '0123456789ABCDEFGHJKLMNPQRTUWXY';
const USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];
const ID_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const ID_CHECK_CHARS = '10X98765432';

const VIN_CHARSET = '0123456789ABCDEFGHJKLMNPRSTUVWXYZ';
const VIN_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
const VIN_TRANSLITERATION: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
  J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
};

const LICENSE_PLATE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LICENSE_PLATE_CHARSET = `0123456789${LICENSE_PLATE_LETTERS}`;
const CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HEX_LOWER = '0123456789abcdef';
const HEX_UPPER = '0123456789ABCDEF';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function chars(rng: Rng, set: string, count: number): string {
  let out = '';
  for (let i = 0; i < count; i += 1) out += set[Math.floor(rng() * set.length)];
  return out;
}

function pickCity(rng: Rng): string {
  const region = pick(rng, REGIONS);
  return (region.city || region.province).replace(/市$/, '');
}

function generateDateBetween(rng: Rng, minYear: number, maxYear: number): string {
  const year = int(rng, minYear, maxYear);
  const month = int(rng, 1, 12);
  const day = int(rng, 1, new Date(year, month, 0).getDate());
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function todayIsoDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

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

export function computeVinCheckChar(first17: string): string {
  let sum = 0;
  for (let i = 0; i < 17; i += 1) {
    if (i === 8) continue;
    const ch = first17[i] as string;
    const value: number | undefined = /^[0-9]$/.test(ch) ? Number(ch) : VIN_TRANSLITERATION[ch];
    if (value === undefined) throw new Error(`Invalid VIN character at ${i}`);
    sum += value * (VIN_WEIGHTS[i] as number);
  }
  const remainder = sum % 11;
  return remainder === 10 ? 'X' : String(remainder);
}

export function isValidVin(value: string): boolean {
  if (!/^[0-9A-HJ-NPR-Z]{17}$/.test(value)) return false;
  return computeVinCheckChar(value) === value[8];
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

function generateCompany(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '测试科技有限公司';
  return `${pickCity(rng)}${pick(rng, COMPANY_BRANDS)}${pick(rng, COMPANY_INDUSTRIES)}${pick(rng, COMPANY_SUFFIXES)}`;
}

function generateJobTitle(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试岗位' : pick(rng, JOB_TITLES);
}

function generateIndustry(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试行业' : pick(rng, INDUSTRIES);
}

function generateGender(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试性别' : rng() < 0.5 ? '男' : '女';
}

function generateBirthDate(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '1900-01-01' : generateDateBetween(rng, 1972, 2003);
}

function generateAge(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '0' : String(int(rng, 18, 60));
}

function generateEthnicity(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '测试民族';
  return rng() < 0.9 ? '汉族' : pick(rng, ETHNICITY_GROUPS);
}

function generatePoliticalStatus(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试政治面貌' : pick(rng, POLITICAL_STATUSES);
}

function generateMaritalStatus(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试婚姻状况' : pick(rng, MARITAL_STATUSES);
}

function generateEducation(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试学历' : pick(rng, EDUCATION_LEVELS);
}

function generateSchool(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '测试学院';
  return `${pickCity(rng)}${pick(rng, SCHOOL_TYPES)}${pick(rng, SCHOOL_SUFFIXES)}`;
}

function generateMajor(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试专业' : pick(rng, MAJORS);
}

function generatePostalCode(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '000000';
  return `${pick(rng, POSTAL_PREFIXES)}${digits(rng, 3)}`;
}

function generateUsername(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return 'testuser_000001';
  return `${pick(rng, EMAIL_GIVEN_NAMES)}_${pick(rng, EMAIL_FIRST_NAMES)}${int(rng, 10, 99)}`;
}

function generateQq(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return 'TEST-QQ-000001';
  return `${int(rng, 1, 9)}${digits(rng, int(rng, 5, 9))}`;
}

function generateWechatId(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return 'TEST-WX-000001';
  return `${pick(rng, EMAIL_GIVEN_NAMES)}_${pick(rng, EMAIL_FIRST_NAMES)}${int(rng, 10, 99)}`;
}

function generateWebsite(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return 'https://test.example.test';
  const host = pick(rng, ['www.example.com', 'example.com', 'www.example.net', 'www.example.org', 'example.org']);
  const path = pick(rng, ['', '/', '/about', '/contact', '/docs', '/products']);
  return `https://${host}${path}`;
}

function generateFax(rng: Rng, mode: DataMode): string {
  return generateLandline(rng, mode);
}

function generatePassport(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-PASSPORT-000001' : `E${digits(rng, 8)}`;
}

function generateHkMacaoPermit(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-PERMIT-000001' : `C${digits(rng, 8)}`;
}

function generateBankName(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '测试银行测试支行';
  return `${pick(rng, BANK_NAMES)}${pickCity(rng)}${pick(rng, BANK_BRANCHES)}`;
}

function generateLicensePlate(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '测A00000';
  const province = pick(rng, LICENSE_PLATE_PROVINCES);
  const letter = chars(rng, LICENSE_PLATE_LETTERS, 1);
  if (rng() < 0.2) {
    return `${province}${letter}${pick(rng, ['D', 'F'])}${digits(rng, 5)}`;
  }
  return `${province}${letter}${chars(rng, LICENSE_PLATE_CHARSET, 5)}`;
}

function generateVin(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return 'TESTVIN0000000000';
  const raw = `${pick(rng, VIN_WMI)}${chars(rng, VIN_CHARSET, 14)}`;
  const check = computeVinCheckChar(raw);
  return `${raw.slice(0, 8)}${check}${raw.slice(9)}`;
}

function generateDate(rng: Rng, mode: DataMode, regenerate = false): string {
  if (mode === 'test') return '0000-00-00';
  const today = todayIsoDate();
  if (!regenerate) return today;
  const value = generateDateBetween(rng, 2020, 2026);
  return value === today ? generateDateBetween(rng, 2020, 2026) : value;
}

function generateAmount(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '0.00';
  return `${int(rng, 1, 99999)}.${pad2(int(rng, 0, 99))}`;
}

function generateOrderNo(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return 'TEST-ORDER-000001';
  const year = int(rng, 2024, 2026);
  const month = int(rng, 1, 12);
  const day = int(rng, 1, 28);
  return `SO${year}${pad2(month)}${pad2(day)}${digits(rng, 8)}`;
}

function generateTrackingNo(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return 'TEST-TRACK-000001';
  return `${pick(rng, ['SF', 'YT', 'ZT', 'YD', 'JD', 'ST'])}${digits(rng, 12)}`;
}

function generateEmployeeId(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-EMP-000001' : `EMP${digits(rng, 6)}`;
}

function generateStudentId(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-STU-000001' : `${int(rng, 2020, 2026)}${digits(rng, 6)}`;
}

function generateExamNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-EXAM-000001' : digits(rng, 12);
}

function generateContractNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-CONTRACT-000001' : `HT-${int(rng, 2023, 2026)}-${digits(rng, 6)}`;
}

function generateInvoiceNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-INV-000001' : digits(rng, 8);
}

function generatePolicyNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-POLICY-000001' : `POL${digits(rng, 12)}`;
}

function generateMemberNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-MEMBER-000001' : `VIP${digits(rng, 8)}`;
}

function generateProductName(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? '测试商品' : `${pick(rng, PRODUCT_BRANDS)}${pick(rng, PRODUCT_ITEMS)}`;
}

function generateSku(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-SKU-000001' : `SKU-${digits(rng, 8)}`;
}

function generateCouponCode(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-COUPON' : `FM${chars(rng, CODE_CHARSET, 4)}${digits(rng, 4)}`;
}

function generateInviteCode(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-INVITE' : `INV${chars(rng, CODE_CHARSET, 5)}`;
}

function generateFlightNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-FLIGHT' : `${pick(rng, AIRLINE_CODES)}${int(rng, 100, 9999)}`;
}

function generateTrainNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-TRAIN' : `${pick(rng, TRAIN_PREFIXES)}${int(rng, 1, 9999)}`;
}

function generateRoomNo(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '0000';
  return `${int(rng, 1, 28)}${pad2(int(rng, 1, 28))}`;
}

function generateMedicalCardNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-MED-000001' : digits(rng, 10);
}

function generateSocialSecurityNo(rng: Rng, mode: DataMode): string {
  return mode === 'test' ? 'TEST-SOCIAL-000001' : digits(rng, 12);
}

function generateUuid(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '00000000-0000-4000-8000-000000000000';
  return `${chars(rng, HEX_LOWER, 8)}-${chars(rng, HEX_LOWER, 4)}-4${chars(rng, HEX_LOWER, 3)}-${pick(rng, ['8', '9', 'a', 'b'])}${chars(rng, HEX_LOWER, 3)}-${chars(rng, HEX_LOWER, 12)}`;
}

function generateIp(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '0.0.0.0';
  return `${pick(rng, IP_DOC_PREFIXES)}.${int(rng, 1, 254)}`;
}

function generateMac(rng: Rng, mode: DataMode): string {
  if (mode === 'test') return '00:00:00:00:00:00';
  const octets: string[] = [];
  for (let i = 0; i < 6; i += 1) octets.push(chars(rng, HEX_UPPER, 2));
  return octets.join(':');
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
    case 'company':
      return generateCompany(rng, mode);
    case 'jobTitle':
      return generateJobTitle(rng, mode);
    case 'industry':
      return generateIndustry(rng, mode);
    case 'gender':
      return generateGender(rng, mode);
    case 'birthDate':
      return generateBirthDate(rng, mode);
    case 'age':
      return generateAge(rng, mode);
    case 'ethnicity':
      return generateEthnicity(rng, mode);
    case 'politicalStatus':
      return generatePoliticalStatus(rng, mode);
    case 'maritalStatus':
      return generateMaritalStatus(rng, mode);
    case 'education':
      return generateEducation(rng, mode);
    case 'school':
      return generateSchool(rng, mode);
    case 'major':
      return generateMajor(rng, mode);
    case 'postalCode':
      return generatePostalCode(rng, mode);
    case 'username':
      return generateUsername(rng, mode);
    case 'qq':
      return generateQq(rng, mode);
    case 'wechatId':
      return generateWechatId(rng, mode);
    case 'website':
      return generateWebsite(rng, mode);
    case 'fax':
      return generateFax(rng, mode);
    case 'passport':
      return generatePassport(rng, mode);
    case 'hkMacaoPermit':
      return generateHkMacaoPermit(rng, mode);
    case 'bankName':
      return generateBankName(rng, mode);
    case 'licensePlate':
      return generateLicensePlate(rng, mode);
    case 'vin':
      return generateVin(rng, mode);
    case 'date':
      return generateDate(rng, mode, options.regenerate);
    case 'amount':
      return generateAmount(rng, mode);
    case 'orderNo':
      return generateOrderNo(rng, mode);
    case 'trackingNo':
      return generateTrackingNo(rng, mode);
    case 'employeeId':
      return generateEmployeeId(rng, mode);
    case 'studentId':
      return generateStudentId(rng, mode);
    case 'examNo':
      return generateExamNo(rng, mode);
    case 'contractNo':
      return generateContractNo(rng, mode);
    case 'invoiceNo':
      return generateInvoiceNo(rng, mode);
    case 'policyNo':
      return generatePolicyNo(rng, mode);
    case 'memberNo':
      return generateMemberNo(rng, mode);
    case 'productName':
      return generateProductName(rng, mode);
    case 'sku':
      return generateSku(rng, mode);
    case 'couponCode':
      return generateCouponCode(rng, mode);
    case 'inviteCode':
      return generateInviteCode(rng, mode);
    case 'flightNo':
      return generateFlightNo(rng, mode);
    case 'trainNo':
      return generateTrainNo(rng, mode);
    case 'roomNo':
      return generateRoomNo(rng, mode);
    case 'medicalCardNo':
      return generateMedicalCardNo(rng, mode);
    case 'socialSecurityNo':
      return generateSocialSecurityNo(rng, mode);
    case 'uuid':
      return generateUuid(rng, mode);
    case 'ip':
      return generateIp(rng, mode);
    case 'mac':
      return generateMac(rng, mode);
    case 'longText':
    case 'newsTitle':
    case 'newsContent':
    case 'announcement':
    case 'projectIntro':
    case 'personalBio':
    case 'companyProfile':
    case 'productDescription':
    case 'jobDescription':
    case 'eventIntro':
      return generateLongText(kind, rng, mode, options.multiline ?? true);
    default: {
      const exhaustive: never = kind;
      throw new Error(`Unsupported kind: ${String(exhaustive)}`);
    }
  }
}
