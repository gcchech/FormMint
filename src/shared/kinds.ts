export type FieldKind = 'name' | 'mobile' | 'email' | 'idCard' | 'address' | 'creditCode' | 'landline';

export type DataMode = 'realistic' | 'test';

export interface KindMeta {
  kind: FieldKind;
  label: string;
  description: string;
  realisticSample: string;
  testSample: string;
}

export const KIND_ORDER: readonly FieldKind[] = [
  'name',
  'mobile',
  'email',
  'idCard',
  'address',
  'creditCode',
  'landline',
];

export const KIND_META: Record<FieldKind, KindMeta> = {
  name: {
    kind: 'name',
    label: '姓名',
    description: '合成中文姓名',
    realisticSample: '林知远',
    testSample: '测试用户甲',
  },
  mobile: {
    kind: 'mobile',
    label: '手机号',
    description: '11 位合成手机号',
    realisticSample: '138****1234',
    testSample: '00000000000',
  },
  email: {
    kind: 'email',
    label: '邮箱',
    description: '使用保留域名，不会真实投递',
    realisticSample: 'zhiyuan.lin@example.com',
    testSample: 'test.lin@example.test',
  },
  idCard: {
    kind: 'idCard',
    label: '身份证号',
    description: '18 位合成号码，校验位合法',
    realisticSample: '18 位 · 校验通过',
    testSample: 'TEST-ID-000001',
  },
  address: {
    kind: 'address',
    label: '详细地址',
    description: '行政区划 + 虚构路名门牌',
    realisticSample: '浙江省杭州市西湖区…',
    testSample: '测试省测试市测试区…',
  },
  creditCode: {
    kind: 'creditCode',
    label: '统一社会信用代码',
    description: '18 位合成代码，校验位合法',
    realisticSample: '18 位 · 校验通过',
    testSample: 'TEST-USCC-000001',
  },
  landline: {
    kind: 'landline',
    label: '座机',
    description: '区号 + 8 位号码',
    realisticSample: '0571-88881234',
    testSample: '000-00000000',
  },
};

export function isFieldKind(value: unknown): value is FieldKind {
  return typeof value === 'string' && (KIND_ORDER as readonly string[]).includes(value);
}

export function isDataMode(value: unknown): value is DataMode {
  return value === 'realistic' || value === 'test';
}

export interface OpenPickerMessage {
  type: 'FORM_MINT_OPEN_PICKER';
}

export interface FillMessage {
  type: 'FORM_MINT_FILL';
  kind: FieldKind;
}

export type ContentMessage = OpenPickerMessage | FillMessage;

export function isContentMessage(value: unknown): value is ContentMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as { type?: unknown; kind?: unknown };
  if (message.type === 'FORM_MINT_OPEN_PICKER') return true;
  return message.type === 'FORM_MINT_FILL' && isFieldKind(message.kind);
}

export interface CommandDef {
  name: string;
  label: string;
  description: string;
}

export const COMMAND_DEFS: readonly CommandDef[] = [
  { name: 'open-picker', label: '打开数据面板', description: '在当前输入框旁显示合成数据面板' },
  { name: 'fill-mobile', label: '直接填入手机号', description: '生成并填入手机号，不展示面板' },
  { name: 'fill-email', label: '直接填入邮箱', description: '生成并填入邮箱，不展示面板' },
  { name: 'fill-id-card', label: '直接填入身份证号', description: '生成并填入身份证号，不展示面板' },
  { name: 'fill-name', label: '直接填入姓名', description: '生成并填入姓名，不展示面板' },
  { name: 'fill-address', label: '直接填入详细地址', description: '生成并填入详细地址，不展示面板' },
  { name: 'fill-credit-code', label: '直接填入统一社会信用代码', description: '生成并填入统一社会信用代码，不展示面板' },
  { name: 'fill-landline', label: '直接填入座机', description: '生成并填入座机号，不展示面板' },
];

export const COMMAND_MESSAGES: Record<string, ContentMessage> = {
  'open-picker': { type: 'FORM_MINT_OPEN_PICKER' },
  'fill-name': { type: 'FORM_MINT_FILL', kind: 'name' },
  'fill-mobile': { type: 'FORM_MINT_FILL', kind: 'mobile' },
  'fill-email': { type: 'FORM_MINT_FILL', kind: 'email' },
  'fill-id-card': { type: 'FORM_MINT_FILL', kind: 'idCard' },
  'fill-address': { type: 'FORM_MINT_FILL', kind: 'address' },
  'fill-credit-code': { type: 'FORM_MINT_FILL', kind: 'creditCode' },
  'fill-landline': { type: 'FORM_MINT_FILL', kind: 'landline' },
};
