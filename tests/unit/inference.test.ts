import { describe, expect, it } from 'vitest';
import { inferField, normalizeFieldText, rankKinds } from '../../src/core/inference';
import { KIND_ORDER, type FieldKind } from '../../src/shared/kinds';

function top(ctx: Parameters<typeof inferField>[0], enabled?: readonly FieldKind[]): FieldKind {
  return inferField(ctx, enabled).topKind;
}

describe('field inference', () => {
  it('normalizes camelCase, snake_case and kebab-case', () => {
    expect(normalizeFieldText('contactPhone')).toBe('contact phone');
    expect(normalizeFieldText('ID_Card-No')).toBe('id card no');
    expect(normalizeFieldText('creditCode')).toBe('credit code');
  });

  it('recognizes Chinese labels from Vue / Element Plus forms', () => {
    expect(top({ label: '联系人姓名' })).toBe('name');
    expect(top({ label: '联系电话' })).toBe('mobile');
    expect(top({ label: '联系电话', placeholder: '请输入手机号' })).toBe('mobile');
    expect(top({ label: '座机' })).toBe('landline');
    expect(top({ label: '联系邮箱' })).toBe('email');
    expect(top({ label: '身份证号' })).toBe('idCard');
    expect(top({ label: '详细地址' })).toBe('address');
    expect(top({ label: '统一社会信用代码' })).toBe('creditCode');
  });

  it('ranks mobile above landline for generic phone wording', () => {
    const result = inferField({ label: '联系电话' });
    const kinds = result.ranked.map((item) => item.kind);
    expect(kinds.indexOf('mobile')).toBeLessThan(kinds.indexOf('landline') || Number.MAX_SAFE_INTEGER);
  });

  it('uses placeholder, name and id attributes', () => {
    expect(top({ placeholder: '请输入邮箱' })).toBe('email');
    expect(top({ name: 'contactPhone' })).toBe('mobile');
    expect(top({ name: 'idCardNo' })).toBe('idCard');
    expect(top({ id: 'creditCode' })).toBe('creditCode');
    expect(top({ name: 'detailAddress' })).toBe('address');
    expect(top({ placeholder: '请输入座机号' })).toBe('landline');
  });

  it('recognizes native date inputs and date format hints', () => {
    expect(top({ type: 'date' })).toBe('date');
    expect(top({ type: 'month' })).toBe('date');
    expect(top({ type: 'datetime-local' })).toBe('date');
    expect(top({ placeholder: 'YYYY-MM-DD' })).toBe('date');
    expect(top({ placeholder: 'YYYY年MM月DD日' })).toBe('date');
    expect(top({ placeholder: 'MM/DD/YYYY' })).toBe('date');
    expect(top({ placeholder: 'YYYYMMDD' })).toBe('date');
    expect(top({ placeholder: '例如 2025-03-18' })).toBe('date');
    expect(top({ label: '出生日期', type: 'date' })).toBe('birthDate');
    expect(top({ label: '出生日期', placeholder: 'YYYY-MM-DD' })).toBe('birthDate');
    expect(top({ label: '出生日期', placeholder: 'YYYY/MM/DD' })).toBe('birthDate');
  });

  it('handles English labels and autocomplete hints', () => {
    expect(top({ label: 'Email Address', type: 'email' })).toBe('email');
    expect(top({ label: 'Full Name' })).toBe('name');
    expect(top({ label: 'Street Address' })).toBe('address');
    expect(top({ autocomplete: 'tel' })).toBe('mobile');
    expect(top({ autocomplete: 'name' })).toBe('name');
    expect(top({ autocomplete: 'street-address' })).toBe('address');
  });

  it('prefers email over address in "Email Address"', () => {
    const result = inferField({ label: 'Email Address' });
    expect(result.ranked[0].kind).toBe('email');
  });

  it('reports unknown fields as unrecognized with stable order', () => {
    const result = inferField({ label: '自定义字段' });
    expect(result.recognized).toBe(false);
    expect(result.ranked.map((item) => item.kind)).toEqual([...KIND_ORDER]);
    expect(result.ranked.every((item) => item.score === 0)).toBe(true);
  });

  it('only returns enabled kinds and preserves their scores', () => {
    const enabled: FieldKind[] = ['email', 'landline'];
    const result = inferField({ label: '联系电话', placeholder: '请输入电话' }, enabled);
    expect(result.ranked.map((item) => item.kind)).toEqual(['landline', 'email']);
    expect(result.recognized).toBe(true);
    expect(rankKinds({ label: '邮箱' }, ['landline', 'email'])[0]).toEqual({ kind: 'email', score: 44 });
  });

  it('combines nearby text for labels rendered outside the label element', () => {
    expect(top({ nearText: '统一社会信用代码', placeholder: '请输入' })).toBe('creditCode');
  });

  it('recognizes expanded Chinese field labels', () => {
    expect(top({ label: '公司名称' })).toBe('company');
    expect(top({ label: '职位' })).toBe('jobTitle');
    expect(top({ label: '所属行业' })).toBe('industry');
    expect(top({ label: '性别' })).toBe('gender');
    expect(top({ label: '出生日期' })).toBe('birthDate');
    expect(top({ label: '年龄' })).toBe('age');
    expect(top({ label: '民族' })).toBe('ethnicity');
    expect(top({ label: '政治面貌' })).toBe('politicalStatus');
    expect(top({ label: '婚姻状况' })).toBe('maritalStatus');
    expect(top({ label: '学历' })).toBe('education');
    expect(top({ label: '毕业院校' })).toBe('school');
    expect(top({ label: '所学专业' })).toBe('major');
    expect(top({ label: '邮政编码' })).toBe('postalCode');
    expect(top({ label: '用户名' })).toBe('username');
    expect(top({ label: 'QQ号' })).toBe('qq');
    expect(top({ label: '微信号' })).toBe('wechatId');
    expect(top({ label: '网址' })).toBe('website');
    expect(top({ label: '传真' })).toBe('fax');
    expect(top({ label: '护照号' })).toBe('passport');
    expect(top({ label: '港澳通行证号' })).toBe('hkMacaoPermit');
    expect(top({ label: '开户行' })).toBe('bankName');
    expect(top({ label: '车牌号' })).toBe('licensePlate');
    expect(top({ label: '车架号' })).toBe('vin');
    expect(top({ label: '日期' })).toBe('date');
    expect(top({ label: '退款金额' })).toBe('amount');
    expect(top({ label: '订单号' })).toBe('orderNo');
    expect(top({ label: '快递单号' })).toBe('trackingNo');
    expect(top({ label: '工号' })).toBe('employeeId');
    expect(top({ label: '学号' })).toBe('studentId');
    expect(top({ label: '准考证号' })).toBe('examNo');
    expect(top({ label: '合同编号' })).toBe('contractNo');
    expect(top({ label: '发票号码' })).toBe('invoiceNo');
    expect(top({ label: '保单号' })).toBe('policyNo');
    expect(top({ label: '会员号' })).toBe('memberNo');
    expect(top({ label: '商品名称' })).toBe('productName');
    expect(top({ label: '商品编码' })).toBe('sku');
    expect(top({ label: '优惠码' })).toBe('couponCode');
    expect(top({ label: '邀请码' })).toBe('inviteCode');
    expect(top({ label: '航班号' })).toBe('flightNo');
    expect(top({ label: '车次' })).toBe('trainNo');
    expect(top({ label: '房间号' })).toBe('roomNo');
    expect(top({ label: '就诊卡号' })).toBe('medicalCardNo');
    expect(top({ label: '社保卡号' })).toBe('socialSecurityNo');
    expect(top({ label: 'UUID' })).toBe('uuid');
    expect(top({ label: 'IP地址' })).toBe('ip');
    expect(top({ label: 'MAC地址' })).toBe('mac');
  });

  it('resolves shared keywords toward the more specific field', () => {
    expect(top({ label: '纳税人识别号' })).toBe('creditCode');
    expect(top({ label: '开票抬头' })).toBe('company');
    expect(top({ label: '法定代表人' })).toBe('name');
    expect(top({ label: '驾驶证号' })).toBe('idCard');
    expect(top({ label: '联系人电话' })).toBe('mobile');
    expect(top({ label: '公司电话' })).toBe('landline');
    expect(top({ label: '联系人邮箱' })).toBe('email');
    expect(top({ label: '联系人地址' })).toBe('address');
    expect(top({ label: '发票号码' })).toBe('invoiceNo');
    expect(top({ label: '发票金额' })).toBe('amount');
    expect(top({ label: '物流订单号' })).toBe('trackingNo');
    expect(top({ label: '航班日期' })).toBe('date');
    expect(top({ label: '公司网站' })).toBe('website');
    expect(top({ label: '公司地址' })).toBe('address');
    expect(top({ label: '学校地址' })).toBe('address');
  });

  it('recognizes expanded English labels and attribute hints', () => {
    expect(top({ label: 'Company Name' })).toBe('company');
    expect(top({ label: 'Job Title' })).toBe('jobTitle');
    expect(top({ label: 'Birthday' })).toBe('birthDate');
    expect(top({ label: 'Postal Code' })).toBe('postalCode');
    expect(top({ label: 'Username' })).toBe('username');
    expect(top({ label: 'Website' })).toBe('website');
    expect(top({ label: 'License Plate Number' })).toBe('licensePlate');
    expect(top({ label: 'VIN' })).toBe('vin');
    expect(top({ label: 'Order Number' })).toBe('orderNo');
    expect(top({ label: 'Tracking Number' })).toBe('trackingNo');
    expect(top({ label: 'Invoice Number' })).toBe('invoiceNo');
    expect(top({ label: 'Policy Number' })).toBe('policyNo');
    expect(top({ label: 'IP Address' })).toBe('ip');
    expect(top({ label: 'MAC Address' })).toBe('mac');
    expect(top({ label: 'Company Website' })).toBe('website');
    expect(top({ label: 'Company Address' })).toBe('address');
    expect(top({ autocomplete: 'bday' })).toBe('birthDate');
    expect(top({ autocomplete: 'organization' })).toBe('company');
    expect(top({ autocomplete: 'organization-title' })).toBe('jobTitle');
    expect(top({ autocomplete: 'postal-code' })).toBe('postalCode');
    expect(top({ autocomplete: 'url' })).toBe('website');
    expect(top({ autocomplete: 'username' })).toBe('username');
    expect(top({ type: 'url' })).toBe('website');
    expect(top({ inputMode: 'url' })).toBe('website');
  });

  it('recognizes long-text labels and resolves overlapping keywords', () => {
    expect(top({ label: '新闻标题' })).toBe('newsTitle');
    expect(top({ label: '新闻正文' })).toBe('newsContent');
    expect(top({ label: '新闻' })).toBe('newsContent');
    expect(top({ label: '公告' })).toBe('announcement');
    expect(top({ label: '项目简介' })).toBe('projectIntro');
    expect(top({ label: '项目背景' })).toBe('projectIntro');
    expect(top({ label: '职位描述' })).toBe('jobDescription');
    expect(top({ label: '个人简介' })).toBe('personalBio');
    expect(top({ label: '自我评价' })).toBe('personalBio');
    expect(top({ label: '公司简介' })).toBe('companyProfile');
    expect(top({ label: '企业介绍' })).toBe('companyProfile');
    expect(top({ label: '商品描述' })).toBe('productDescription');
    expect(top({ label: '产品卖点' })).toBe('productDescription');
    expect(top({ label: '岗位职责' })).toBe('jobDescription');
    expect(top({ label: '任职要求' })).toBe('jobDescription');
    expect(top({ label: '活动介绍' })).toBe('eventIntro');
    expect(top({ label: '备注' })).toBe('longText');
    expect(top({ label: '补充说明' })).toBe('longText');
    expect(top({ label: '问题描述' })).toBe('longText');
    expect(top({ label: '学校简介' })).toBe('longText');
  });

  it('keeps short fields winning over long-text variants', () => {
    expect(top({ label: '公司名称' })).toBe('company');
    expect(top({ label: '公司电话' })).toBe('landline');
    expect(top({ label: '公司地址' })).toBe('address');
    expect(top({ label: '学校名称' })).toBe('school');
    expect(top({ label: '学校地址' })).toBe('address');
    expect(top({ label: '商品名称' })).toBe('productName');
    expect(top({ label: 'Job Title' })).toBe('jobTitle');
    expect(top({ label: 'Product Title' })).toBe('productName');
    expect(top({ label: '邮箱' })).toBe('email');
  });

  it('recognizes long-text English labels', () => {
    expect(top({ label: 'News Title' })).toBe('newsTitle');
    expect(top({ label: 'News Content' })).toBe('newsContent');
    expect(top({ label: 'Announcement' })).toBe('announcement');
    expect(top({ label: 'Project Introduction' })).toBe('projectIntro');
    expect(top({ label: 'Personal Bio' })).toBe('personalBio');
    expect(top({ label: 'Company Profile' })).toBe('companyProfile');
    expect(top({ label: 'Product Description' })).toBe('productDescription');
    expect(top({ label: 'Job Description' })).toBe('jobDescription');
    expect(top({ label: 'Event Details' })).toBe('eventIntro');
    expect(top({ label: 'Description' })).toBe('longText');
    expect(top({ label: 'Notes' })).toBe('longText');
  });

  it('prioritizes long-text kinds on textareas without false recognition', () => {
    const empty = inferField({ type: 'textarea' });
    expect(empty.recognized).toBe(false);
    expect(empty.topKind).toBe('longText');
    expect(empty.ranked.slice(0, 10).map((item) => item.kind)).toEqual([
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
    ]);
    expect(empty.ranked.slice(0, 10).every((item) => item.score === 4)).toBe(true);

    const unknown = inferField({ type: 'textarea', label: '自定义字段' });
    expect(unknown.recognized).toBe(false);
    expect(unknown.topKind).toBe('longText');

    const email = inferField({ type: 'textarea', label: '邮箱' });
    expect(email.topKind).toBe('email');
    expect(email.recognized).toBe(true);

    const profile = inferField({ type: 'textarea', label: '公司简介' });
    expect(profile.topKind).toBe('companyProfile');
    expect(profile.recognized).toBe(true);
    expect(profile.ranked[0].score).toBe(50);
  });
});
