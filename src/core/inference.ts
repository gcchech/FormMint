import { KIND_ORDER, LONG_TEXT_KINDS, isLongTextKind, type FieldKind } from '../shared/kinds';

const TEXTAREA_BOOST = 4;

export interface FieldContext {
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  name?: string;
  id?: string;
  autocomplete?: string;
  type?: string;
  inputMode?: string;
  nearText?: string;
}

export interface RankedKind {
  kind: FieldKind;
  score: number;
}

export interface InferenceResult {
  ranked: RankedKind[];
  topKind: FieldKind;
  recognized: boolean;
}

interface PatternRule {
  kind: FieldKind;
  weight: number;
  patterns: RegExp[];
}

const PATTERN_RULES: readonly PatternRule[] = [
  {
    kind: 'creditCode',
    weight: 52,
    patterns: [
      /统一社会信用代码|社会信用代码|信用代码|纳税人识别号|纳税识别号|税号/,
      /\b(uscc|social ?credit ?code|credit ?code|tax ?(?:id|no\.?|number|code))\b/,
    ],
  },
  {
    kind: 'trackingNo',
    weight: 50,
    patterns: [
      /快递单号|快递号|快递编号|运单号|运单编号|物流单号|物流订单号|物流编号|物流号/,
      /\b(tracking ?(?:no|number|code|id)|waybill ?(?:no|number)?|express ?(?:no|number))\b/,
    ],
  },
  {
    kind: 'idCard',
    weight: 48,
    patterns: [
      /身份证号码?|身份证|证件号码?|公民身份号码|驾驶证号码?|驾驶证|驾照号码?|驾照/,
      /\b(id ?card(?: ?no| ?number)?|id ?number|identity ?(?:card|no)|citizen ?id|driver'?s? ?licen[cs]e(?: ?(?:no|number))?)\b/,
    ],
  },
  {
    kind: 'passport',
    weight: 48,
    patterns: [/护照号码?|护照/, /\bpassport(?: ?(?:no|number))?\b/],
  },
  {
    kind: 'vin',
    weight: 48,
    patterns: [/车架号|车架号码?|车辆识别代号|车辆识别号码?|vin码/, /\bvin\b/],
  },
  {
    kind: 'ip',
    weight: 48,
    patterns: [/\bip\b|ip地址/, /\bipv4 ?(?:address)?\b/],
  },
  {
    kind: 'hkMacaoPermit',
    weight: 46,
    patterns: [
      /港澳通行证|往来港澳通行证|港澳居民来往内地通行证|回乡证/,
      /\b(hk ?macao ?permit|hk ?macau ?permit|home ?return ?permit)\b/,
    ],
  },
  {
    kind: 'licensePlate',
    weight: 46,
    patterns: [/车牌|号牌/, /\b(license ?plate(?: ?(?:no|number))?|plate ?number|car ?plate|vehicle ?plate)\b/],
  },
  {
    kind: 'birthDate',
    weight: 46,
    patterns: [
      /出生日期|出生年月日?|出生年月|出生日|生日|出生时间/,
      /\b(birth ?date|birthday|date ?of ?birth|dob|birth ?day)\b/,
    ],
  },
  {
    kind: 'postalCode',
    weight: 46,
    patterns: [/邮政编码|邮编|邮政编号/, /\b(postal ?code|zip ?code|zip|postcode|post ?code)\b/],
  },
  {
    kind: 'company',
    weight: 46,
    patterns: [
      /公司名称|公司全称|公司名|企业名称|企业全称|单位名称|机构名称|工作单位|任职单位|公司抬头|发票抬头|开票抬头|注册名称|营业执照名称|公司(?!电话|地址|邮箱|网站|官网|规模|类型|性质|账号|账户|开户行|行业|简介|介绍|描述|概况|背景|文化|详情)|企业(?!电话|地址|邮箱|网站|官网|规模|类型|性质|账号|账户|行业|简介|介绍|描述|概况|背景|文化|详情)/,
      /\b(company ?(?:full )?name|corporate ?name|organization ?name|organisation ?name|employer(?: ?name)?|enterprise ?name|business ?name|legal ?name|company(?! ?(?:website|web ?site|url|address|addr|phone|tel|email|e ?mail|size|type|industry|logo|profile|desc|description|intro|introduction|overview|about|background|details?|id|code|no|number))|organization(?! ?(?:address|phone|tel|email|url|website|code|id|size|type))|organisation(?! ?(?:address|phone|tel|email|url|website|code|id|size|type)))\b/,
    ],
  },
  {
    kind: 'bankName',
    weight: 46,
    patterns: [
      /开户行(?!账号|帐号|账户|帐户|户名)|开户银行(?!账号|帐号|账户|帐户|户名)|开户行名称|银行名称|所属银行|开户支行|支行名称|网点名称|收款银行|付款银行/,
      /\b(bank ?name|bank ?branch|branch ?name|opening ?bank)\b/,
    ],
  },
  {
    kind: 'examNo',
    weight: 46,
    patterns: [
      /准考证号码?|准考证|考生号|考号/,
      /\b(exam ?(?:no|number|id)|admission ?ticket ?(?:no|number)?|candidate ?(?:no|number))\b/,
    ],
  },
  {
    kind: 'studentId',
    weight: 46,
    patterns: [/学号|学生证号|学籍号|学生编号/, /\b(student ?(?:id|no|number))\b/],
  },
  {
    kind: 'employeeId',
    weight: 46,
    patterns: [/工号|员工工号|员工编号|职工号|职员编号|员工号/, /\b(employee ?(?:id|no|number)|staff ?(?:id|no|number)|work ?id)\b/],
  },
  {
    kind: 'medicalCardNo',
    weight: 46,
    patterns: [
      /就诊卡号?|就诊卡|医保卡号?|医保卡|病历号码?|病历号|门诊号码?|住院号码?|病案号/,
      /\b(medical ?card ?(?:no|number|id)?|patient ?(?:id|no|number)|medical ?record ?(?:no|number)?)\b/,
    ],
  },
  {
    kind: 'uuid',
    weight: 46,
    patterns: [/\buuid\b/],
  },
  {
    kind: 'mac',
    weight: 46,
    patterns: [/\bmac\b|mac地址/, /\bmac ?address\b/],
  },
  {
    kind: 'newsTitle',
    weight: 44,
    patterns: [
      /新闻标题|资讯标题|文章标题|稿件标题|标题/,
      /\b(?:news|article|post|story|headline) ?title\b|\bheadline\b/,
    ],
  },
  {
    kind: 'newsContent',
    weight: 46,
    patterns: [
      /新闻正文|新闻内容|新闻详情|新闻稿(?:件)?|稿件内容|文章内容|文章正文|正文(?!栏)|新闻(?!标题|来源|作者|日期|时间|链接|网址|分类|标签|图片|配图|编辑)/,
      /\b(?:news|article|story) ?(?:content|body|text|details?)\b|\barticle body\b|\bnews story\b/,
    ],
  },
  {
    kind: 'announcement',
    weight: 44,
    patterns: [
      /公告内容|公告正文|公告详情|公告信息|通知内容|通知正文|通知详情|通知公告|公告(?!栏|牌|板)|通知(?!书|方式|设置|渠道|偏好|开关|接收|邮箱|电话|地址|短信)/,
      /\b(?:announcement|notice|bulletin)(?: ?(?:content|body|text|details?))?\b/,
    ],
  },
  {
    kind: 'projectIntro',
    weight: 46,
    patterns: [
      /项目简介|项目介绍|项目描述|项目说明|项目背景|项目概述|项目概况|项目内容|项目详情|项目亮点/,
      /\bproject (?:intro|introduction|description|desc|overview|summary|background|profile|details?)\b/,
    ],
  },
  {
    kind: 'personalBio',
    weight: 46,
    patterns: [
      /个人简介|个人介绍|自我介绍|自我评价|自我描述|自我总结|个人评价|个人总结|个人陈述|个人履历|个人情况|个人特长|个人优势/,
      /\b(?:personal )?(?:bio|biography)\b|\bpersonal (?:profile|statement|summary|introduction|description)\b|\babout me\b|\bself (?:introduction|evaluation|summary|description|profile)\b/,
    ],
  },
  {
    kind: 'companyProfile',
    weight: 46,
    patterns: [
      /公司简介|公司介绍|企业简介|企业介绍|公司描述|企业描述|公司概况|企业概况|公司背景|企业背景|公司详情|企业详情|关于我们|公司文化|企业文化/,
      /\b(?:company|corporate|business|organization|organisation|enterprise) (?:profile|intro|introduction|description|desc|overview|about|background|details?)\b|\babout (?:us|company|the company)\b/,
    ],
  },
  {
    kind: 'productDescription',
    weight: 46,
    patterns: [
      /商品描述|产品描述|商品介绍|产品介绍|商品详情|产品详情|商品说明|产品说明|商品卖点|产品卖点|产品亮点|商品亮点|卖点描述|产品特色|商品特色/,
      /\b(?:product|item|goods) (?:description|desc|details?|intro|introduction|features?|highlights?|selling points?)\b|\bselling points?\b|\bproduct copy\b/,
    ],
  },
  {
    kind: 'jobDescription',
    weight: 46,
    patterns: [
      /岗位职责|工作职责|职位职责|职责描述|职位描述|岗位描述|工作描述|岗位说明|职位说明|工作说明|岗位要求|任职要求|职位要求|工作内容|职位详情|岗位详情|工作详情/,
      /\b(?:job|position|role) (?:description|desc|details?|responsibilities|requirements|duties)\b|\b(?:job )?responsibilities\b|\bjob duties\b|\bwhat you(?:'|’)ll do\b/,
    ],
  },
  {
    kind: 'eventIntro',
    weight: 46,
    patterns: [
      /活动介绍|活动简介|活动描述|活动说明|活动详情|活动内容|活动背景|活动方案|活动亮点|会议介绍|会议简介|会议描述|会议详情|会展介绍|展会介绍|沙龙介绍|讲座介绍|活动通知/,
      /\b(?:event|conference|seminar|workshop|meetup|expo) (?:intro|introduction|description|desc|details?|overview|info|information|background)\b/,
    ],
  },
  {
    kind: 'longText',
    weight: 34,
    patterns: [
      /备注|附加说明|补充说明|其他说明|详细说明|情况说明|说明(?!书)|描述|简介(?!人)|介绍(?!人|信)|留言内容|正文内容/,
      /\b(?:remarks?|notes?|comments?|memo|description|desc|details?|explanation|summary|additional (?:info|information|remarks?|notes?)|more (?:info|information|details?))\b/,
    ],
  },
  {
    kind: 'newsTitle',
    weight: 30,
    patterns: [/\btitle\b/],
  },
  {
    kind: 'orderNo',
    weight: 46,
    patterns: [/订单号码?|订单编号|订单号/, /\b(order ?(?:no|number|id|code))\b/],
  },
  {
    kind: 'policyNo',
    weight: 46,
    patterns: [
      /保单号码?|保单号|保单编号|保险单号|投保单号/,
      /\b(policy ?(?:no|number|id|code)|insurance ?policy ?(?:no|number|id))\b/,
    ],
  },
  {
    kind: 'email',
    weight: 44,
    patterns: [/电子邮箱|邮箱/, /\b(e ?mail|mail)\b/],
  },
  {
    kind: 'invoiceNo',
    weight: 44,
    patterns: [/发票号码?|发票编号|发票号/, /\b(invoice ?(?:no|number|id|code))\b/],
  },
  {
    kind: 'contractNo',
    weight: 44,
    patterns: [
      /合同号码?|合同编号|合同号|协议编号|协议号/,
      /\b(contract ?(?:no|number|id|code)|agreement ?(?:no|number))\b/,
    ],
  },
  {
    kind: 'memberNo',
    weight: 44,
    patterns: [
      /会员号码?|会员号|会员编号|会员卡号|会员账号/,
      /\b(member ?(?:no|number|id|code)|membership ?(?:no|number|id|code))\b/,
    ],
  },
  {
    kind: 'socialSecurityNo',
    weight: 44,
    patterns: [
      /社保号码?|社保号|社保卡号|社保编号|社保账号|社会保障号码?|公积金账号|公积金号|公积金编号/,
      /\b(social ?security ?(?:no|number|id)?|provident ?fund ?(?:no|number|account)?)\b/,
    ],
  },
  {
    kind: 'school',
    weight: 44,
    patterns: [
      /学校名称|毕业院校|毕业学校|就读学校|院校名称|院校|母校|所在学校|学校(?!地址|电话|邮箱|邮编|网址|官网|简介|介绍|描述|概况|背景|文化|详情|类型|性质|代码)/,
      /\b(school ?name|university|college|alma ?mater|school(?! ?(?:address|phone|tel|email|url|website|id|code|type|district|intro|introduction|description|desc|overview|profile|details?)))\b/,
    ],
  },
  {
    kind: 'website',
    weight: 44,
    patterns: [
      /网址|网站地址|网站|官网|个人主页|主页地址|url/,
      /\b(website|web ?site|homepage|home ?page|url|web ?address)\b/,
    ],
  },
  {
    kind: 'fax',
    weight: 44,
    patterns: [/传真号码?|传真/, /\bfax(?: ?(?:no|number))?\b/],
  },
  {
    kind: 'productName',
    weight: 44,
    patterns: [/商品名称|商品名|产品名称|产品名|品名|货品名称/, /\b(product ?name|item ?name|product ?title)\b/],
  },
  {
    kind: 'name',
    weight: 42,
    patterns: [
      /姓名|真实姓名|联系人(?!电话|手机|号码|邮箱|地址|方式)|法定代表人|法人代表|法人姓名|负责人姓名|收件人姓名|收货人姓名|寄件人姓名|紧急联系人(?!电话|手机|号码)|收件人(?!电话|手机|号码|地址)|收货人(?!电话|手机|号码|地址)|寄件人(?!电话|手机|号码|地址)/,
      /\b(full ?name|real ?name|contact ?name|person ?name)\b/,
    ],
  },
  {
    kind: 'address',
    weight: 42,
    patterns: [
      /详细地址|联系地址|通讯地址|收货地址|家庭住址|住址|住所|地址/,
      /\b(street ?address|address|addr|street)\b/,
    ],
  },
  {
    kind: 'mobile',
    weight: 44,
    patterns: [/手机号码?|手机|移动电话/, /\b(mobile|cell ?phone|mobile ?phone)\b/],
  },
  {
    kind: 'landline',
    weight: 42,
    patterns: [
      /座机|固定电话|固话|公司电话|企业电话|单位电话|办公电话|商务电话|工作电话|公司座机|企业座机/,
      /\b(landline|fixed ?phone|telephone|office ?phone|company ?phone|business ?phone|work ?phone)\b/,
    ],
  },
  {
    kind: 'jobTitle',
    weight: 42,
    patterns: [
      /职位|岗位|职务|职称|头衔|任职岗位|担任职务|职位名称|岗位名称/,
      /\b(job ?title|position|job ?role|occupation|work ?title)\b/,
    ],
  },
  {
    kind: 'gender',
    weight: 42,
    patterns: [/性别/, /\b(gender|sex)\b/],
  },
  {
    kind: 'age',
    weight: 42,
    patterns: [/年龄|周岁|岁数/, /\bage\b/],
  },
  {
    kind: 'ethnicity',
    weight: 42,
    patterns: [/民族|所属民族|民族成分/, /\b(ethnicity|ethnic ?group)\b/],
  },
  {
    kind: 'politicalStatus',
    weight: 42,
    patterns: [/政治面貌|党派|政治身份/, /\b(political ?status|party ?affiliation|political ?affiliation)\b/],
  },
  {
    kind: 'maritalStatus',
    weight: 42,
    patterns: [/婚姻状况|婚姻状态|婚姻|婚否/, /\b(marital ?status|marital ?condition|marriage ?status)\b/],
  },
  {
    kind: 'education',
    weight: 42,
    patterns: [
      /学历|最高学历|文化程度|教育程度|学历层次/,
      /\b(education(?: ?level)?|highest ?education|degree ?level|academic ?qualification)\b/,
    ],
  },
  {
    kind: 'username',
    weight: 42,
    patterns: [
      /用户名|用户名称|登录名|登录账号|登录帐号|账号名称|用户账号|用户帐号|账户名|昵称/,
      /\b(username|user ?name|login ?name|login ?id|nickname|account ?name)\b/,
    ],
  },
  {
    kind: 'wechatId',
    weight: 42,
    patterns: [/微信号码?|微信号|微信|wechat|weixin/, /\b(wechat(?: ?id)?|weixin(?: ?id)?)\b/],
  },
  {
    kind: 'amount',
    weight: 42,
    patterns: [
      /金额|价格|单价|总价|费用|款项/,
      /\b(amount|price|total ?amount|total ?price|unit ?price|fee|cost)\b/,
    ],
  },
  {
    kind: 'flightNo',
    weight: 42,
    patterns: [/航班号码?|航班(?!日期|时间|动态|状态)/, /\b(flight ?(?:no|number)|flight ?code)\b/],
  },
  {
    kind: 'trainNo',
    weight: 42,
    patterns: [/车次号码?|车次|列车车次/, /\btrain ?(?:no|number)\b/],
  },
  {
    kind: 'roomNo',
    weight: 42,
    patterns: [/房间号码?|房间号|房号|客房号/, /\broom ?(?:no|number)\b/],
  },
  {
    kind: 'couponCode',
    weight: 42,
    patterns: [
      /优惠码|优惠券码|优惠券代码|折扣码|兑换码/,
      /\b(coupon ?code|coupon|promo ?code|discount ?code|voucher ?code)\b/,
    ],
  },
  {
    kind: 'inviteCode',
    weight: 42,
    patterns: [/邀请码|推荐码|邀请代码/, /\b(invite ?code|invitation ?code|referral ?code|invite ?id)\b/],
  },
  {
    kind: 'industry',
    weight: 40,
    patterns: [/行业/, /\b(industry|sector)\b/],
  },
  {
    kind: 'major',
    weight: 40,
    patterns: [/所学专业|专业名称|专业|主修专业|主修/, /\b(major|field ?of ?study|specialty|speciality)\b/],
  },
  {
    kind: 'qq',
    weight: 36,
    patterns: [/qq号码?|qq号|qq/, /\bqq(?: ?(?:no|number|id))?\b/],
  },
  {
    kind: 'name',
    weight: 30,
    patterns: [/\bname\b/],
  },
  {
    kind: 'date',
    weight: 16,
    patterns: [
      /yyyy\s*年|\byyyy\s*mm\s*dd\b|\bmm\s*dd\s*yyyy\b|\bdd\s*mm\s*yyyy\b|\byyyy\s*mm\b|\byyyymmdd\b|\byy\s*mm\s*dd\b/,
      /\byyyy\.mm\.dd\b|\bmm\.dd\.yyyy\b|\bdd\.mm\.yyyy\b|\byyyy\.mm\b/,
      /\b(?:19|20)\d{2}\s*年\s*\d{1,2}\s*月|\b(?:19|20)\d{2}\s+\d{1,2}\s+\d{1,2}\b/,
    ],
  },
  {
    kind: 'date',
    weight: 30,
    patterns: [/日期|年月日/, /\bdate\b/],
  },
  {
    kind: 'sku',
    weight: 46,
    patterns: [/商品编码|商品编号|商品货号|商品sku|sku编码?/, /\b(sku|product ?sku|item ?sku|stock ?code)\b/],
  },
  {
    kind: 'mobile',
    weight: 24,
    patterns: [/联系电话|电话号码?|电话/, /\b(phone|tel)\b/],
  },
  {
    kind: 'landline',
    weight: 18,
    patterns: [/联系电话|电话号码?|电话/, /\b(phone|tel)\b/],
  },
];

export function normalizeFieldText(input: string | undefined | null): string {
  if (!input) return '';
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[_\-/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function applyPatternRules(text: string, factor: number, scores: Map<FieldKind, number>): void {
  if (!text) return;
  for (const rule of PATTERN_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) {
        scores.set(rule.kind, (scores.get(rule.kind) ?? 0) + rule.weight * factor);
        break;
      }
    }
  }
}

function resolveEnabledKinds(enabled?: readonly FieldKind[]): FieldKind[] {
  if (!enabled || enabled.length === 0) return [...KIND_ORDER];
  const set = new Set(enabled);
  const ordered = KIND_ORDER.filter((kind) => set.has(kind));
  return ordered.length > 0 ? ordered : [...KIND_ORDER];
}

export function rankKinds(ctx: FieldContext, enabledKinds?: readonly FieldKind[]): RankedKind[] {
  const scores = new Map<FieldKind, number>();
  const add = (kind: FieldKind, points: number) => {
    scores.set(kind, (scores.get(kind) ?? 0) + points);
  };

  const strong = [ctx.label, ctx.ariaLabel, ctx.nearText].map(normalizeFieldText).filter(Boolean).join(' ');
  const medium = [ctx.placeholder, ctx.name, ctx.id].map(normalizeFieldText).filter(Boolean).join(' ');
  applyPatternRules(strong, 1, scores);
  applyPatternRules(medium, 0.85, scores);

  const autocompleteTokens = (ctx.autocomplete ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  for (const token of autocompleteTokens) {
    if (token === 'tel' || token === 'tel-national') {
      add('mobile', 36);
      add('landline', 8);
    } else if (token === 'email') {
      add('email', 48);
    } else if (token === 'name') {
      add('name', 46);
    } else if (token === 'street-address' || token === 'address-line1') {
      add('address', 46);
    } else if (token === 'bday') {
      add('birthDate', 46);
    } else if (token === 'organization') {
      add('company', 46);
    } else if (token === 'organization-title') {
      add('jobTitle', 46);
    } else if (token === 'postal-code') {
      add('postalCode', 46);
    } else if (token === 'url') {
      add('website', 46);
    } else if (token === 'username') {
      add('username', 46);
    }
  }

  const type = (ctx.type ?? '').toLowerCase();
  if (type === 'email') add('email', 30);
  if (type === 'tel') {
    add('mobile', 14);
    add('landline', 10);
  }
  if (type === 'url') add('website', 36);
  if (type === 'date' || type === 'month' || type === 'datetime-local') add('date', 14);

  const inputMode = (ctx.inputMode ?? '').toLowerCase();
  if (inputMode === 'email') add('email', 20);
  if (inputMode === 'tel') {
    add('mobile', 12);
    add('landline', 6);
  }
  if (inputMode === 'url') add('website', 20);

  if (type === 'textarea') {
    for (const kind of LONG_TEXT_KINDS) add(kind, TEXTAREA_BOOST);
  }

  const allowed = resolveEnabledKinds(enabledKinds);
  const order = new Map(KIND_ORDER.map((kind, index) => [kind, index]));
  return allowed
    .map((kind) => ({ kind, score: Math.round((scores.get(kind) ?? 0) * 100) / 100 }))
    .sort((a, b) => b.score - a.score || (order.get(a.kind) ?? 0) - (order.get(b.kind) ?? 0));
}

export function inferField(ctx: FieldContext, enabledKinds?: readonly FieldKind[]): InferenceResult {
  const ranked = rankKinds(ctx, enabledKinds);
  const top = ranked[0] as RankedKind;
  const boostOnly =
    (ctx.type ?? '').toLowerCase() === 'textarea' &&
    isLongTextKind(top.kind) &&
    top.score <= TEXTAREA_BOOST;
  return { ranked, topKind: top.kind, recognized: top.score > 0 && !boostOnly };
}
