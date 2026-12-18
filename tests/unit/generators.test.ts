import { describe, expect, it } from 'vitest';
import {
  computeCreditCodeCheckChar,
  computeIdCardCheckChar,
  computeVinCheckChar,
  generateValue,
  isValidCreditCode,
  isValidIdCard,
  isValidVin,
  mulberry32,
  todayIsoDate,
} from '../../src/core/generators';
import { REGIONS, TEST_NAME_POOL } from '../../src/core/generators/pools';
import { KIND_ORDER, LONG_TEXT_KINDS, isLongTextKind, type FieldKind } from '../../src/shared/kinds';

const rngFor = (seed: number) => mulberry32(seed);
const LONG_TEXT_PATTERN = /^[\u4e00-\u9fff0-9A-Za-z，。、“”：；！？（）「」《》%.:\s]+$/;

const REALISTIC_PATTERNS: Record<FieldKind, RegExp> = {
  name: /^[\u4e00-\u9fff]{2,3}$/,
  mobile: /^1[3-9]\d{9}$/,
  email: /^[a-z]+\.[a-z]+\d*@example\.(?:com|net|org)$/,
  idCard: /^\d{17}[\dX]$/,
  address: /^(?:.+省|北京市|上海市|天津市|重庆市)/,
  creditCode: /^[0-9A-HJ-NPQRTUWXY]{18}$/,
  landline: /^0\d{2,3}-[2-8]\d{7}$/,
  company: /^[\u4e00-\u9fff]+(?:有限公司|有限责任公司|股份有限公司|集团有限公司)$/,
  jobTitle: /^[\u4e00-\u9fffA-Z ]+$/,
  industry: /^[\u4e00-\u9fff]+$/,
  gender: /^(?:男|女)$/,
  birthDate: /^(?:19[7-9]\d|200[0-3])-\d{2}-\d{2}$/,
  age: /^(?:1[89]|[2-5]\d|60)$/,
  ethnicity: /^[\u4e00-\u9fff]+$/,
  politicalStatus: /^(?:群众|共青团员|中共党员|中共预备党员|民主党派|无党派人士)$/,
  maritalStatus: /^(?:未婚|已婚|离异|丧偶)$/,
  education: /^(?:高中|中专|大专|本科|硕士|博士)$/,
  school: /^[\u4e00-\u9fff]+(?:学院|大学)$/,
  major: /^[\u4e00-\u9fff]+$/,
  postalCode: /^\d{6}$/,
  username: /^[a-z]+_[a-z]+\d{2}$/,
  qq: /^[1-9]\d{5,9}$/,
  wechatId: /^[a-z]+_[a-z]+\d{2}$/,
  website: /^https:\/\/(?:www\.)?example\.(?:com|net|org)(?:\/[a-z]*)?$/,
  fax: /^0\d{2,3}-[2-8]\d{7}$/,
  passport: /^E\d{8}$/,
  hkMacaoPermit: /^C\d{8}$/,
  bankName:
    /^(?:中国工商银行|中国农业银行|中国银行|中国建设银行|交通银行|招商银行|浦发银行|中信银行|中国民生银行|兴业银行|平安银行|中国邮政储蓄银行|广发银行|华夏银行|浙商银行|渤海银行)[\u4e00-\u9fff]+支行$/,
  licensePlate: /^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼][A-HJ-NP-Z](?:[A-HJ-NP-Z0-9]{5}|[DF]\d{5})$/,
  vin: /^[0-9A-HJ-NPR-Z]{17}$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  amount: /^\d+\.\d{2}$/,
  orderNo: /^SO202[4-6](?:0[1-9]|1[0-2])(?:0[1-9]|1\d|2[0-8])\d{8}$/,
  trackingNo: /^(?:SF|YT|ZT|YD|JD|ST)\d{12}$/,
  employeeId: /^EMP\d{6}$/,
  studentId: /^202[0-6]\d{6}$/,
  examNo: /^\d{12}$/,
  contractNo: /^HT-202[3-6]-\d{6}$/,
  invoiceNo: /^\d{8}$/,
  policyNo: /^POL\d{12}$/,
  memberNo: /^VIP\d{8}$/,
  productName: /^[\u4e00-\u9fff]{2,}[\u4e00-\u9fffA-Z]{1,}$/,
  sku: /^SKU-\d{8}$/,
  couponCode: /^FM[A-HJ-NP-Z2-9]{4}\d{4}$/,
  inviteCode: /^INV[A-HJ-NP-Z2-9]{5}$/,
  flightNo: /^(?:CA|MU|CZ|HU|ZH|MF|SC|3U|9C|HO|GS|JD|KN|BK|OQ|PN|UQ|EU|GJ|KY)\d{3,4}$/,
  trainNo: /^[GDCZTK]\d{1,4}$/,
  roomNo: /^(?:[1-9]|1\d|2[0-8])(?:0[1-9]|1\d|2[0-8])$/,
  medicalCardNo: /^\d{10}$/,
  socialSecurityNo: /^\d{12}$/,
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  ip: /^(?:192\.0\.2|198\.51\.100|203\.0\.113)\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4])$/,
  mac: /^(?:[0-9A-F]{2}:){5}[0-9A-F]{2}$/,
  longText: LONG_TEXT_PATTERN,
  newsTitle: LONG_TEXT_PATTERN,
  newsContent: LONG_TEXT_PATTERN,
  announcement: LONG_TEXT_PATTERN,
  projectIntro: LONG_TEXT_PATTERN,
  personalBio: LONG_TEXT_PATTERN,
  companyProfile: LONG_TEXT_PATTERN,
  productDescription: LONG_TEXT_PATTERN,
  jobDescription: LONG_TEXT_PATTERN,
  eventIntro: LONG_TEXT_PATTERN,
};

const EXPECTED_TEST_PATTERNS: Record<FieldKind, RegExp> = {
  name: /^(?:测试用户甲|测试用户乙|测试用户丙|测试用户丁|演示联系人)$/,
  mobile: /^00000000000$/,
  email: /^test\.[a-z]+\.[a-z]+\d+@example\.test$/,
  idCard: /^TEST-ID-\d{6}$/,
  address: /^测试省测试市测试区测试路1号$/,
  creditCode: /^TEST-USCC-\d{6}$/,
  landline: /^000-00000000$/,
  company: /^测试科技有限公司$/,
  jobTitle: /^测试岗位$/,
  industry: /^测试行业$/,
  gender: /^测试性别$/,
  birthDate: /^1900-01-01$/,
  age: /^0$/,
  ethnicity: /^测试民族$/,
  politicalStatus: /^测试政治面貌$/,
  maritalStatus: /^测试婚姻状况$/,
  education: /^测试学历$/,
  school: /^测试学院$/,
  major: /^测试专业$/,
  postalCode: /^000000$/,
  username: /^testuser_000001$/,
  qq: /^TEST-QQ-000001$/,
  wechatId: /^TEST-WX-000001$/,
  website: /^https:\/\/test\.example\.test$/,
  fax: /^000-00000000$/,
  passport: /^TEST-PASSPORT-000001$/,
  hkMacaoPermit: /^TEST-PERMIT-000001$/,
  bankName: /^测试银行测试支行$/,
  licensePlate: /^测A00000$/,
  vin: /^TESTVIN0000000000$/,
  date: /^0000-00-00$/,
  amount: /^0\.00$/,
  orderNo: /^TEST-ORDER-000001$/,
  trackingNo: /^TEST-TRACK-000001$/,
  employeeId: /^TEST-EMP-000001$/,
  studentId: /^TEST-STU-000001$/,
  examNo: /^TEST-EXAM-000001$/,
  contractNo: /^TEST-CONTRACT-000001$/,
  invoiceNo: /^TEST-INV-000001$/,
  policyNo: /^TEST-POLICY-000001$/,
  memberNo: /^TEST-MEMBER-000001$/,
  productName: /^测试商品$/,
  sku: /^TEST-SKU-000001$/,
  couponCode: /^TEST-COUPON$/,
  inviteCode: /^TEST-INVITE$/,
  flightNo: /^TEST-FLIGHT$/,
  trainNo: /^TEST-TRAIN$/,
  roomNo: /^0000$/,
  medicalCardNo: /^TEST-MED-000001$/,
  socialSecurityNo: /^TEST-SOCIAL-000001$/,
  uuid: /^00000000-0000-4000-8000-000000000000$/,
  ip: /^0\.0\.0\.0$/,
  mac: /^00:00:00:00:00:00$/,
  longText: /^【测试通用长文本】TEST-TEXT-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  newsTitle: /^【测试新闻标题】TEST-NEWS-TITLE-\d{6} 合成新闻标题样例$/,
  newsContent: /^【测试新闻正文】TEST-NEWS-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  announcement: /^【测试公告】TEST-ANNOUNCEMENT-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  projectIntro: /^【测试项目简介】TEST-PROJECT-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  personalBio: /^【测试个人简介】TEST-BIO-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  companyProfile: /^【测试公司简介】TEST-COMPANY-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  productDescription: /^【测试商品描述】TEST-PRODUCT-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  jobDescription: /^【测试岗位描述】TEST-JOB-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
  eventIntro: /^【测试活动介绍】TEST-EVENT-\d{6}\n\n[\s\S]*测试[\s\S]*合成测试数据/,
};

function expectValidDate(value: string): void {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  expect(date.getFullYear()).toBe(year);
  expect(date.getMonth()).toBe(month - 1);
  expect(date.getDate()).toBe(day);
}

describe('generators - realistic mode', () => {
  it('generates a realistic value matching the expected format for every kind', () => {
    for (const kind of KIND_ORDER) {
      for (let seed = 1; seed <= 120; seed += 1) {
        const value = generateValue(kind, { mode: 'realistic', rng: rngFor(seed) });
        expect(value, kind).toMatch(REALISTIC_PATTERNS[kind]);
      }
    }
  });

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

  it('generates VINs with a valid ISO 3779 check digit', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const value = generateValue('vin', { mode: 'realistic', rng: rngFor(seed) });
      expect(value).toMatch(/^[0-9A-HJ-NPR-Z]{17}$/);
      expect(isValidVin(value)).toBe(true);
      expect(computeVinCheckChar(value)).toBe(value[8]);
    }
  });

  it('matches known VIN check characters', () => {
    expect(computeVinCheckChar('1M8GDM9AXKP042788')).toBe('X');
    expect(isValidVin('1M8GDM9AXKP042788')).toBe(true);
    expect(isValidVin('1M8GDM9AXKP042789')).toBe(false);
  });

  it('generates valid calendar dates for birthDate and date', () => {
    for (const kind of ['birthDate', 'date'] as const) {
      for (let seed = 1; seed <= 200; seed += 1) {
        expectValidDate(generateValue(kind, { mode: 'realistic', rng: rngFor(seed) }));
      }
    }
  });

  it('defaults date to today and regenerates a different date when requested', () => {
    const today = todayIsoDate();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(todayIsoDate(new Date(2025, 2, 8))).toBe('2025-03-08');

    for (let seed = 1; seed <= 40; seed += 1) {
      expect(generateValue('date', { mode: 'realistic', rng: rngFor(seed) })).toBe(today);
      const alternate = generateValue('date', {
        mode: 'realistic',
        rng: rngFor(seed),
        regenerate: true,
      });
      expectValidDate(alternate);
      expect(alternate).not.toBe(today);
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

describe('generators - long text', () => {
  it('produces coherent realistic copy without test markers', () => {
    for (const kind of LONG_TEXT_KINDS) {
      for (let seed = 1; seed <= 40; seed += 1) {
        const value = generateValue(kind, { mode: 'realistic', rng: rngFor(seed) });
        expect(value, kind).not.toMatch(/TEST|测试|undefined|\[object/);
        expect(value.length, kind).toBeGreaterThanOrEqual(kind === 'newsTitle' ? 12 : 80);
        if (kind === 'newsTitle') {
          expect(value, kind).not.toContain('\n');
        } else {
          expect(value, kind).toContain('\n\n');
        }
      }
    }
  });

  it('flattens paragraphs into a single line when multiline is disabled', () => {
    for (const kind of LONG_TEXT_KINDS) {
      const multiline = generateValue(kind, { mode: 'realistic', rng: rngFor(9), multiline: true });
      const single = generateValue(kind, { mode: 'realistic', rng: rngFor(9), multiline: false });
      expect(single, kind).not.toMatch(/\n/);
      expect(single, kind).toBe(multiline.replace(/\s*\n+\s*/g, ' '));
    }
  });

  it('test mode output is recognizable and flattens too', () => {
    for (const kind of LONG_TEXT_KINDS) {
      const value = generateValue(kind, { mode: 'test', rng: rngFor(7), multiline: false });
      expect(value, kind).toMatch(/【测试/);
      expect(value, kind).toMatch(/TEST-[A-Z-]+-\d{6}/);
      expect(value, kind).not.toMatch(/\n/);
      expect(isLongTextKind(kind)).toBe(true);
    }
  });

  it('generates deterministic long text with the same seed', () => {
    for (const kind of LONG_TEXT_KINDS) {
      expect(generateValue(kind, { mode: 'realistic', rng: rngFor(2026) })).toBe(
        generateValue(kind, { mode: 'realistic', rng: rngFor(2026) }),
      );
    }
  });
});

describe('generators - explicit test mode', () => {
  it('produces clearly recognizable test values for every kind', () => {
    for (const kind of KIND_ORDER) {
      for (let seed = 1; seed <= 30; seed += 1) {
        const value = generateValue(kind, { mode: 'test', rng: rngFor(seed) });
        expect(value, kind).toMatch(EXPECTED_TEST_PATTERNS[kind]);
      }
    }
    expect(TEST_NAME_POOL).toContain(generateValue('name', { mode: 'test', rng: rngFor(1) }));
  });

  it('is deterministic when given the same seeded RNG in test mode', () => {
    for (const kind of KIND_ORDER) {
      const first = generateValue(kind, { mode: 'test', rng: rngFor(77) });
      const second = generateValue(kind, { mode: 'test', rng: rngFor(77) });
      expect(second).toBe(first);
    }
  });
});
