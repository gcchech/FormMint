export type FieldKind =
  | 'name'
  | 'mobile'
  | 'email'
  | 'idCard'
  | 'address'
  | 'creditCode'
  | 'landline'
  | 'company'
  | 'jobTitle'
  | 'industry'
  | 'gender'
  | 'birthDate'
  | 'age'
  | 'ethnicity'
  | 'politicalStatus'
  | 'maritalStatus'
  | 'education'
  | 'school'
  | 'major'
  | 'postalCode'
  | 'username'
  | 'qq'
  | 'wechatId'
  | 'website'
  | 'fax'
  | 'passport'
  | 'hkMacaoPermit'
  | 'bankName'
  | 'licensePlate'
  | 'vin'
  | 'date'
  | 'amount'
  | 'orderNo'
  | 'trackingNo'
  | 'employeeId'
  | 'studentId'
  | 'examNo'
  | 'contractNo'
  | 'invoiceNo'
  | 'policyNo'
  | 'memberNo'
  | 'productName'
  | 'sku'
  | 'couponCode'
  | 'inviteCode'
  | 'flightNo'
  | 'trainNo'
  | 'roomNo'
  | 'medicalCardNo'
  | 'socialSecurityNo'
  | 'uuid'
  | 'ip'
  | 'mac'
  | 'longText'
  | 'newsTitle'
  | 'newsContent'
  | 'announcement'
  | 'projectIntro'
  | 'personalBio'
  | 'companyProfile'
  | 'productDescription'
  | 'jobDescription'
  | 'eventIntro';

export type LongTextKind =
  | 'longText'
  | 'newsTitle'
  | 'newsContent'
  | 'announcement'
  | 'projectIntro'
  | 'personalBio'
  | 'companyProfile'
  | 'productDescription'
  | 'jobDescription'
  | 'eventIntro';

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
  'company',
  'jobTitle',
  'industry',
  'gender',
  'birthDate',
  'age',
  'ethnicity',
  'politicalStatus',
  'maritalStatus',
  'education',
  'school',
  'major',
  'postalCode',
  'username',
  'qq',
  'wechatId',
  'website',
  'fax',
  'passport',
  'hkMacaoPermit',
  'bankName',
  'licensePlate',
  'vin',
  'date',
  'amount',
  'orderNo',
  'trackingNo',
  'employeeId',
  'studentId',
  'examNo',
  'contractNo',
  'invoiceNo',
  'policyNo',
  'memberNo',
  'productName',
  'sku',
  'couponCode',
  'inviteCode',
  'flightNo',
  'trainNo',
  'roomNo',
  'medicalCardNo',
  'socialSecurityNo',
  'uuid',
  'ip',
  'mac',
  'longText',
  'newsTitle',
  'newsContent',
  'announcement',
  'projectIntro',
  'personalBio',
  'companyProfile',
  'productDescription',
  'jobDescription',
  'eventIntro',
];

export const LONG_TEXT_KINDS: readonly LongTextKind[] = [
  'longText',
  'newsTitle',
  'newsContent',
  'announcement',
  'projectIntro',
  'personalBio',
  'companyProfile',
  'productDescription',
  'jobDescription',
  'eventIntro',
];

export function isLongTextKind(kind: FieldKind): kind is LongTextKind {
  return (LONG_TEXT_KINDS as readonly FieldKind[]).includes(kind);
}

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
  company: {
    kind: 'company',
    label: '公司名称',
    description: '城市 + 字号 + 行业 + 组织形式',
    realisticSample: '杭州云帆科技有限公司',
    testSample: '测试科技有限公司',
  },
  jobTitle: {
    kind: 'jobTitle',
    label: '职位',
    description: '常见岗位名称',
    realisticSample: '产品经理',
    testSample: '测试岗位',
  },
  industry: {
    kind: 'industry',
    label: '所属行业',
    description: '常见行业分类',
    realisticSample: '互联网',
    testSample: '测试行业',
  },
  gender: {
    kind: 'gender',
    label: '性别',
    description: '男 / 女',
    realisticSample: '男',
    testSample: '测试性别',
  },
  birthDate: {
    kind: 'birthDate',
    label: '出生日期',
    description: '1972–2003 年，自动适配日期格式',
    realisticSample: '1995-06-12',
    testSample: '1900-01-01',
  },
  age: {
    kind: 'age',
    label: '年龄',
    description: '18–60 的整数',
    realisticSample: '28',
    testSample: '0',
  },
  ethnicity: {
    kind: 'ethnicity',
    label: '民族',
    description: '以汉族为主，包含常见少数民族',
    realisticSample: '汉族',
    testSample: '测试民族',
  },
  politicalStatus: {
    kind: 'politicalStatus',
    label: '政治面貌',
    description: '群众 / 团员 / 党员等',
    realisticSample: '群众',
    testSample: '测试政治面貌',
  },
  maritalStatus: {
    kind: 'maritalStatus',
    label: '婚姻状况',
    description: '未婚 / 已婚 / 离异 / 丧偶',
    realisticSample: '未婚',
    testSample: '测试婚姻状况',
  },
  education: {
    kind: 'education',
    label: '学历',
    description: '高中至博士',
    realisticSample: '本科',
    testSample: '测试学历',
  },
  school: {
    kind: 'school',
    label: '学校名称',
    description: '城市 + 虚构院校名',
    realisticSample: '杭州理工学院',
    testSample: '测试学院',
  },
  major: {
    kind: 'major',
    label: '专业',
    description: '常见高校专业',
    realisticSample: '计算机科学与技术',
    testSample: '测试专业',
  },
  postalCode: {
    kind: 'postalCode',
    label: '邮政编码',
    description: '6 位数字',
    realisticSample: '310012',
    testSample: '000000',
  },
  username: {
    kind: 'username',
    label: '用户名',
    description: '拼音风格用户名',
    realisticSample: 'zhiyuan_lin88',
    testSample: 'testuser_000001',
  },
  qq: {
    kind: 'qq',
    label: 'QQ号',
    description: '6–10 位数字',
    realisticSample: '2846173920',
    testSample: 'TEST-QQ-000001',
  },
  wechatId: {
    kind: 'wechatId',
    label: '微信号',
    description: '拼音 + 数字，6–20 位',
    realisticSample: 'zhiyuan_lin88',
    testSample: 'TEST-WX-000001',
  },
  website: {
    kind: 'website',
    label: '网址',
    description: '保留域名 URL',
    realisticSample: 'https://www.example.com',
    testSample: 'https://test.example.test',
  },
  fax: {
    kind: 'fax',
    label: '传真',
    description: '区号 + 8 位号码',
    realisticSample: '0571-88881234',
    testSample: '000-00000000',
  },
  passport: {
    kind: 'passport',
    label: '护照号',
    description: 'E + 8 位数字',
    realisticSample: 'E12345678',
    testSample: 'TEST-PASSPORT-000001',
  },
  hkMacaoPermit: {
    kind: 'hkMacaoPermit',
    label: '港澳通行证',
    description: 'C + 8 位数字',
    realisticSample: 'C12345678',
    testSample: 'TEST-PERMIT-000001',
  },
  bankName: {
    kind: 'bankName',
    label: '开户行',
    description: '银行 + 城市 + 支行',
    realisticSample: '招商银行杭州西湖支行',
    testSample: '测试银行测试支行',
  },
  licensePlate: {
    kind: 'licensePlate',
    label: '车牌号',
    description: '省份简称 + 字母 + 序号，含新能源车牌',
    realisticSample: '浙A8K3M2',
    testSample: '测A00000',
  },
  vin: {
    kind: 'vin',
    label: '车架号',
    description: '17 位 VIN，校验位合法',
    realisticSample: '17 位 · 校验通过',
    testSample: 'TESTVIN0000000000',
  },
  date: {
    kind: 'date',
    label: '日期',
    description: '默认填充当天日期，自动适配常见日期格式，支持原生日期控件',
    realisticSample: '当天日期',
    testSample: '0000-00-00',
  },
  amount: {
    kind: 'amount',
    label: '金额',
    description: '两位小数金额',
    realisticSample: '128.50',
    testSample: '0.00',
  },
  orderNo: {
    kind: 'orderNo',
    label: '订单号',
    description: 'SO + 日期 + 流水号',
    realisticSample: 'SO2025061200012345',
    testSample: 'TEST-ORDER-000001',
  },
  trackingNo: {
    kind: 'trackingNo',
    label: '快递单号',
    description: '快递前缀 + 12 位数字',
    realisticSample: 'SF123456789012',
    testSample: 'TEST-TRACK-000001',
  },
  employeeId: {
    kind: 'employeeId',
    label: '工号',
    description: 'EMP + 6 位数字',
    realisticSample: 'EMP000123',
    testSample: 'TEST-EMP-000001',
  },
  studentId: {
    kind: 'studentId',
    label: '学号',
    description: '入学年份 + 6 位数字',
    realisticSample: '2024000123',
    testSample: 'TEST-STU-000001',
  },
  examNo: {
    kind: 'examNo',
    label: '准考证号',
    description: '12 位数字',
    realisticSample: '202501234567',
    testSample: 'TEST-EXAM-000001',
  },
  contractNo: {
    kind: 'contractNo',
    label: '合同编号',
    description: 'HT-年份-流水号',
    realisticSample: 'HT-2025-000123',
    testSample: 'TEST-CONTRACT-000001',
  },
  invoiceNo: {
    kind: 'invoiceNo',
    label: '发票号码',
    description: '8 位数字',
    realisticSample: '12345678',
    testSample: 'TEST-INV-000001',
  },
  policyNo: {
    kind: 'policyNo',
    label: '保单号',
    description: 'POL + 12 位数字',
    realisticSample: 'POL123456789012',
    testSample: 'TEST-POLICY-000001',
  },
  memberNo: {
    kind: 'memberNo',
    label: '会员号',
    description: 'VIP + 8 位数字',
    realisticSample: 'VIP12345678',
    testSample: 'TEST-MEMBER-000001',
  },
  productName: {
    kind: 'productName',
    label: '商品名称',
    description: '品牌 + 品类',
    realisticSample: '云杉无线蓝牙耳机',
    testSample: '测试商品',
  },
  sku: {
    kind: 'sku',
    label: '商品 SKU',
    description: 'SKU- + 8 位数字',
    realisticSample: 'SKU-12345678',
    testSample: 'TEST-SKU-000001',
  },
  couponCode: {
    kind: 'couponCode',
    label: '优惠码',
    description: 'FM 开头优惠码',
    realisticSample: 'FM7K2X4821',
    testSample: 'TEST-COUPON',
  },
  inviteCode: {
    kind: 'inviteCode',
    label: '邀请码',
    description: 'INV + 5 位字母数字',
    realisticSample: 'INV7K2X4',
    testSample: 'TEST-INVITE',
  },
  flightNo: {
    kind: 'flightNo',
    label: '航班号',
    description: '航司代码 + 3–4 位数字',
    realisticSample: 'CA1234',
    testSample: 'TEST-FLIGHT',
  },
  trainNo: {
    kind: 'trainNo',
    label: '车次',
    description: '字母 + 1–4 位数字',
    realisticSample: 'G1234',
    testSample: 'TEST-TRAIN',
  },
  roomNo: {
    kind: 'roomNo',
    label: '房间号',
    description: '楼层 + 房间序号',
    realisticSample: '1208',
    testSample: '0000',
  },
  medicalCardNo: {
    kind: 'medicalCardNo',
    label: '就诊卡号',
    description: '就诊 / 医保 / 病历号，10 位数字',
    realisticSample: '1023456789',
    testSample: 'TEST-MED-000001',
  },
  socialSecurityNo: {
    kind: 'socialSecurityNo',
    label: '社保号',
    description: '社保 / 公积金账号，12 位数字',
    realisticSample: '123456789012',
    testSample: 'TEST-SOCIAL-000001',
  },
  uuid: {
    kind: 'uuid',
    label: 'UUID',
    description: '标准 UUID v4',
    realisticSample: '550e8400-e29b-41d4-a716-446655440000',
    testSample: '00000000-0000-4000-8000-000000000000',
  },
  ip: {
    kind: 'ip',
    label: 'IP 地址',
    description: 'IPv4 地址（文档保留网段）',
    realisticSample: '203.0.113.42',
    testSample: '0.0.0.0',
  },
  mac: {
    kind: 'mac',
    label: 'MAC 地址',
    description: '冒号分隔的物理地址',
    realisticSample: 'A4:5E:60:12:34:AB',
    testSample: '00:00:00:00:00:00',
  },
  longText: {
    kind: 'longText',
    label: '通用长文本',
    description: '长文本样例 · 备注、说明、描述等多句文本',
    realisticSample: '补充说明：目前各项任务正按计划推进…',
    testSample: '【测试通用长文本】TEST-TEXT-000001',
  },
  newsTitle: {
    kind: 'newsTitle',
    label: '新闻标题',
    description: '长文本样例 · 单行新闻或资讯标题',
    realisticSample: '杭州云帆科技有限公司发布新一代智能管理平台',
    testSample: '【测试新闻标题】TEST-NEWS-TITLE-000001',
  },
  newsContent: {
    kind: 'newsContent',
    label: '新闻正文',
    description: '长文本样例 · 多段落新闻稿正文',
    realisticSample: '近日，杭州云帆科技有限公司在杭州发布…',
    testSample: '【测试新闻正文】TEST-NEWS-000001',
  },
  announcement: {
    kind: 'announcement',
    label: '通知公告',
    description: '长文本样例 · 通知、公告正文',
    realisticSample: '为做好系统升级期间的保障工作，现将…',
    testSample: '【测试公告】TEST-ANNOUNCEMENT-000001',
  },
  projectIntro: {
    kind: 'projectIntro',
    label: '项目简介',
    description: '长文本样例 · 项目背景、目标与建设内容',
    realisticSample: '「智慧园区综合管理平台」是一套面向…',
    testSample: '【测试项目简介】TEST-PROJECT-000001',
  },
  personalBio: {
    kind: 'personalBio',
    label: '个人简介',
    description: '长文本样例 · 自我介绍、总结与评价',
    realisticSample: '林知远，毕业于杭州理工学院…',
    testSample: '【测试个人简介】TEST-BIO-000001',
  },
  companyProfile: {
    kind: 'companyProfile',
    label: '公司简介',
    description: '长文本样例 · 公司或企业介绍与概况',
    realisticSample: '杭州云帆科技有限公司成立于…',
    testSample: '【测试公司简介】TEST-COMPANY-000001',
  },
  productDescription: {
    kind: 'productDescription',
    label: '商品描述',
    description: '长文本样例 · 商品或产品介绍与卖点',
    realisticSample: '云杉无线蓝牙耳机是一款面向日常通勤…',
    testSample: '【测试商品描述】TEST-PRODUCT-000001',
  },
  jobDescription: {
    kind: 'jobDescription',
    label: '岗位职责',
    description: '长文本样例 · 岗位职责、工作内容与要求',
    realisticSample: '产品经理岗位主要负责…',
    testSample: '【测试岗位描述】TEST-JOB-000001',
  },
  eventIntro: {
    kind: 'eventIntro',
    label: '活动介绍',
    description: '长文本样例 · 活动、会议或沙龙介绍',
    realisticSample: '本次活动「2026杭州数字化转型实践沙龙」…',
    testSample: '【测试活动介绍】TEST-EVENT-000001',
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
  { name: 'open-scanner', label: '一键扫描整页', description: '扫描当前标签页表单控件并生成推荐值' },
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
