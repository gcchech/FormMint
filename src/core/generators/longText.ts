import type { DataMode, LongTextKind } from '../../shared/kinds';
import {
  BUILDING_NAMES,
  COMPANY_BRANDS,
  COMPANY_INDUSTRIES,
  COMPANY_SUFFIXES,
  GIVEN_NAME_PAIRS,
  GIVEN_NAME_SINGLES,
  INDUSTRIES,
  MAJORS,
  PRODUCT_BRANDS,
  PRODUCT_ITEMS,
  REGIONS,
  SCHOOL_SUFFIXES,
  SCHOOL_TYPES,
  SURNAMES,
} from './pools';
import { digits, int, pick, type Rng } from './rng';

const YEAR = 2026;

const TECH_TOPICS: readonly string[] = [
  '智能管理平台',
  '企业数据协同平台',
  '绿色低碳监测系统',
  '智慧仓储调度系统',
  '在线培训服务平台',
  '客户服务管理平台',
  '智慧社区服务平台',
];

const NEWS_FEATURES: readonly string[] = [
  '表单设计',
  '权限管理',
  '数据统计',
  '流程审批',
  '移动端适配',
  '消息提醒',
  '报表导出',
  '多角色协作',
];

const PROJECT_NAMES: readonly string[] = [
  '智慧园区综合管理平台',
  '客户服务数字化中台',
  '城市物流协同调度系统',
  '在线学习与培训平台',
  '绿色能源监测管理平台',
  '社区健康服务信息系统',
  '智能仓储与配送平台',
  '企业数据治理与分析平台',
  '校园事务一站式服务平台',
  '农产品溯源管理平台',
];

const PROJECT_SOLUTIONS: readonly string[] = [
  '综合管理平台',
  '数字化解决方案',
  '协同服务系统',
  '数据应用平台',
];

const PROJECT_FEATURES: readonly string[] = [
  '信息统一登记',
  '流程在线审批',
  '数据可视化看板',
  '移动端随时处理',
  '消息提醒与跟踪',
  '权限分级管理',
  '统计报表导出',
  '服务预约与查询',
];

const PROJECT_PROBLEMS: readonly string[] = [
  '信息分散',
  '流程繁琐',
  '服务响应慢',
  '数据难以沉淀',
];

const PROJECT_GOALS: readonly string[] = [
  '让业务流程更清晰、数据流转更高效',
  '提升跨部门协作效率与信息透明度',
  '以数据驱动日常管理和服务改进',
];

const BIO_ROLES: readonly string[] = [
  '产品经理',
  '前端开发工程师',
  '后端开发工程师',
  '数据分析师',
  '项目经理',
  'UI 设计师',
  '运营专员',
  '市场经理',
  '人事专员',
  '算法工程师',
  '运维工程师',
  '商务经理',
  '品牌策划',
  '客户成功经理',
  '供应链专员',
  '财务分析师',
];

const BIO_FIELDS: readonly string[] = [
  '产品设计',
  '软件研发',
  '数据分析',
  '市场营销',
  '人力资源',
  '项目运营',
  '内容策划',
  '客户服务',
  '品牌传播',
];

const BIO_FOCUS: readonly string[] = [
  '需求分析与方案设计',
  '组件库与工程规范建设',
  '服务性能优化与稳定性保障',
  '用户增长与内容运营',
  '数据报表与业务分析',
  '项目排期与跨团队协作',
  '品牌传播与活动执行',
  '招聘流程与员工关系维护',
];

const BIO_ACHIEVEMENTS: readonly string[] = [
  '参与的项目曾获得团队年度优秀项目奖',
  '主导编写的流程文档在团队内部推广使用',
  '通过流程优化帮助团队节省了约三成重复工作',
  '在跨部门协作中多次承担关键节点的协调与推进',
];

const BIO_SKILLS: readonly string[] = [
  '需求调研',
  '原型设计',
  '数据分析',
  '项目管理',
  '用户沟通',
  '内容策划',
  '代码评审',
  '自动化运维',
  '品牌推广',
  '活动执行',
  '招聘面试',
  '财务核算',
];

const COMPANY_BUSINESS: readonly string[] = [
  '企业管理软件研发',
  '数据处理与可视化',
  '智能硬件与物联网应用',
  '电商运营与供应链服务',
  '在线教育与培训服务',
  '环保设备与技术服务',
  '医疗健康信息化',
  '品牌策划与数字营销',
];

const COMPANY_TYPES: readonly string[] = [
  '科技型企业',
  '创新型企业',
  '综合服务企业',
  '高新技术企业',
];

const COMPANY_VALUES: readonly string[] = [
  '以客户为中心',
  '用技术创造价值',
  '专注、协作、务实',
  '让复杂的事情更简单',
];

const PRODUCT_HIGHLIGHTS: readonly string[] = [
  '做工扎实，细节处理到位',
  '设计简洁，日常使用顺手',
  '选材用心，触感舒适自然',
  '结构轻巧，收纳携带方便',
  '功能实用，操作简单易懂',
  '兼顾美观与耐用，适合长期使用',
];

const PRODUCT_SCENES: readonly string[] = [
  '日常通勤',
  '居家办公',
  '学习阅读',
  '旅行出行',
  '运动健身',
  '休闲居家',
];

const PRODUCT_LOOKS: readonly string[] = [
  '简约耐看的配色',
  '圆润流畅的线条',
  '低调百搭的风格',
  '清爽干净的造型',
];

const PRODUCT_SPACES: readonly string[] = [
  '家居环境',
  '办公桌面',
  '通勤背包',
  '学习空间',
];

const JOB_DUTIES: readonly string[] = [
  '业务需求的调研、梳理与方案设计',
  '制定项目计划并跟进关键节点，保障按期交付',
  '协调产品、设计、研发与运营等团队共同推进工作',
  '流程优化与复盘，持续提升工作质量与效率',
  '整理并维护相关文档，沉淀可复用的方法与经验',
  '跟进用户反馈，推动问题闭环与体验改进',
  '关注行业动态与工具变化，提出切实可行的优化建议',
  '日常沟通与汇报，及时同步进展与风险',
];

const EVENT_TOPICS: readonly string[] = [
  '数字化转型',
  '智能客服实践',
  '研发效能提升',
  '数据驱动的产品增长',
  '绿色低碳发展',
  '青年开发者成长',
  '品牌内容创新',
  '智慧供应链',
];

const EVENT_SUFFIXES: readonly string[] = [
  '专题沙龙',
  '实践分享会',
  '行业交流会',
  '主题论坛',
  '公开课',
];

const EVENT_AUDIENCE: readonly string[] = [
  '企业管理人员',
  '技术从业者',
  '在校学生',
  '创业者',
];

function pickDistinct<T>(rng: Rng, list: readonly T[], count: number): T[] {
  const pool = [...list];
  const result: T[] = [];
  while (result.length < count && pool.length > 0) {
    const index = Math.floor(rng() * pool.length);
    result.push(...pool.splice(index, 1));
  }
  return result;
}

function pickRegion(rng: Rng) {
  return pick(rng, REGIONS);
}

function cityName(rng: Rng): string {
  const region = pickRegion(rng);
  return (region.city || region.province).replace(/市$/, '');
}

function companyName(rng: Rng): string {
  return `${cityName(rng)}${pick(rng, COMPANY_BRANDS)}${pick(rng, COMPANY_INDUSTRIES)}${pick(rng, COMPANY_SUFFIXES)}`;
}

function schoolName(rng: Rng): string {
  return `${cityName(rng)}${pick(rng, SCHOOL_TYPES)}${pick(rng, SCHOOL_SUFFIXES)}`;
}

function productName(rng: Rng): string {
  return `${pick(rng, PRODUCT_BRANDS)}${pick(rng, PRODUCT_ITEMS)}`;
}

function personName(rng: Rng): string {
  const surname = pick(rng, SURNAMES);
  const given = rng() < 0.65 ? pick(rng, GIVEN_NAME_PAIRS) : pick(rng, GIVEN_NAME_SINGLES);
  return `${surname}${given}`;
}

function randomDate(rng: Rng) {
  const month = int(rng, 1, 12);
  const day = int(rng, 1, 28);
  return { month, day, text: `${YEAR}年${month}月${day}日` };
}

function eventDates(rng: Rng) {
  const month = int(rng, 3, 11);
  const day = int(rng, 12, 28);
  const deadlineDay = day - int(rng, 2, 7);
  return { month, day, deadlineDay };
}

const newsTitleTemplates: Array<(rng: Rng) => string> = [
  (rng) =>
    `${companyName(rng)}发布新一代${pick(rng, TECH_TOPICS)}，助力${pick(rng, INDUSTRIES)}行业数字化升级`,
  (rng) => `${cityName(rng)}举办${pick(rng, EVENT_TOPICS)}主题沙龙，共探创新发展新路径`,
  (rng) => `${schoolName(rng)}与${companyName(rng)}达成合作，共建实践教学基地`,
  (rng) => `${cityName(rng)}启动${pick(rng, TECH_TOPICS)}试点，首批覆盖${int(rng, 3, 12)}个社区`,
];

const newsContentTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const company = companyName(rng);
    const city = cityName(rng);
    const topic = pick(rng, TECH_TOPICS);
    const sector = pick(rng, INDUSTRIES);
    const [f1, f2, f3] = pickDistinct(rng, NEWS_FEATURES, 3) as [string, string, string];
    const pct = int(rng, 20, 45);
    const person = personName(rng);
    return [
      `近日，${company}在${city}发布新一代${topic}，面向${sector}场景提供从数据采集、流程管理到分析决策的一体化能力。`,
      `据介绍，该平台围绕${f1}、${f2}和${f3}等核心环节进行了优化，可将日常表单处理与信息流转的耗时降低约 ${pct}%。项目负责人${person}表示，团队在研发过程中走访了多家一线用户，重点解决了录入重复、协同困难等实际问题。`,
      `业内人士认为，随着${sector}数字化进程加快，贴近业务场景的工具将获得更多关注。${company}表示，下一步将在${city}开展小范围试用，并根据反馈持续完善产品体验。`,
    ];
  },
  (rng) => {
    const region = pickRegion(rng);
    const topic = pick(rng, TECH_TOPICS);
    const company = companyName(rng);
    const community = int(rng, 3, 15);
    const units = int(rng, 5, 20);
    const suggestions = int(rng, 50, 300);
    return [
      `日前，${region.province}${region.city}${region.district}启动${topic}试点项目，首批覆盖${community}个社区和${units}家基层服务单位。`,
      `该项目由${company}提供技术支持，通过统一的信息登记和服务预约入口，让居民可以在线提交材料、查询办理进度。试运行期间，工作人员通过专题培训熟悉了新流程，并收集了${suggestions}条改进建议。`,
      `相关负责人表示，试点结束后将结合运行数据评估效果，逐步扩大服务范围，让更多居民享受到更加便捷、透明的公共服务。`,
    ];
  },
  (rng) => {
    const school = schoolName(rng);
    const company = companyName(rng);
    const major = pick(rng, MAJORS);
    const internships = int(rng, 20, 80);
    return [
      `近日，${school}与${company}签署合作协议，双方将围绕人才培养、实习实践和课程共建开展长期合作。`,
      `根据协议，企业将每年为学校提供${internships}个实习岗位，并选派一线技术人员参与实践课程教学；学校将结合${major}等专业优势，组织学生参与真实项目研发与课题研究。`,
      `签约仪式上，双方代表共同为实践教学基地揭牌。校方表示，此次合作有助于缩短课堂学习与岗位需求之间的距离，为学生提供更加丰富的实践机会。`,
    ];
  },
];

const announcementTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const period = pick(rng, ['节假日期间', '系统升级期间', '年度结算期间', '新版本上线期间']);
    const work = pick(rng, ['服务保障', '系统维护', '业务办理', '信息登记']);
    const first = randomDate(rng);
    const second = randomDate(rng);
    const ext = int(rng, 8001, 8999);
    return [
      `为做好${period}的${work}工作，现将有关事项通知如下：`,
      `一、${first.text}期间，相关线上服务将根据实际安排进行调整，请提前做好资料备份与时间安排。二、请各部门于${second.text}前完成信息核对，如有疑问可联系综合管理部（分机 ${ext}）。`,
      '请相互转告，由此带来的不便敬请谅解。',
    ];
  },
  (rng) => {
    const topic = pick(rng, ['办公软件使用技巧', '信息安全管理', '新员工入职流程', '项目协作规范', '客户沟通与服务礼仪']);
    const date = randomDate(rng);
    const city = cityName(rng);
    const venue = `${pick(rng, BUILDING_NAMES)}${int(rng, 2, 12)}层会议室`;
    const audience = pick(rng, ['各部门业务骨干', '新入职员工', '项目管理人员', '技术与产品团队']);
    const organizer = pick(rng, ['人力资源部', '综合管理部', '信息技术部']);
    const deadline = randomDate(rng);
    return [
      `为帮助大家更好地了解${topic}，公司计划于${date.text}在${city}举办专题培训，现将具体安排通知如下。`,
      `培训时间为上午 9:00 至下午 5:00，地点为${venue}。请参会人员提前 10 分钟签到，并自带笔记本电脑和记录工具。`,
      `本次培训面向${audience}，由${organizer}统一组织。请于${deadline.text}前通过内部报名系统完成登记，名额有限，报满即止。`,
    ];
  },
  (rng) => {
    const date = randomDate(rng);
    const system = pick(rng, ['线上服务平台', '内部办公系统', '客户服务系统', '数据查询平台']);
    const time = pick(rng, ['22:00', '23:00', '0:00']);
    const hours = int(rng, 1, 4);
    return [
      `尊敬的各位用户：为提升系统运行稳定性，我们将于${date.text} ${time}对${system}进行例行维护。`,
      `维护期间，登录、查询及资料提交等功能将暂停使用，预计持续 ${hours} 小时。请提前保存正在编辑的内容，避免因维护造成信息丢失。`,
      '如维护提前完成，系统将及时恢复访问，不再另行通知。感谢您的理解与支持。',
    ];
  },
];

const projectIntroTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const name = pick(rng, PROJECT_NAMES);
    const sector = pick(rng, INDUSTRIES);
    const solution = pick(rng, PROJECT_SOLUTIONS);
    const [f1, f2] = pickDistinct(rng, PROJECT_FEATURES, 2) as [string, string];
    const goal = pick(rng, PROJECT_GOALS);
    const arch = pick(rng, ['前后端分离', '模块化设计', '云端协同']);
    const phase = pick(rng, ['需求调研', '核心功能开发', '内部试运行']);
    const next = pick(rng, ['试点验证', '推广准备', '优化迭代']);
    const pct = int(rng, 20, 50);
    return [
      `「${name}」是一套面向${sector}场景的${solution}，旨在帮助团队统一管理${f1}、${f2}等核心业务环节。`,
      `项目围绕“${goal}”的目标展开，采用${arch}架构，兼顾易用性、扩展性与数据安全。建设内容包括需求梳理、流程配置、权限体系、数据看板以及移动端适配。`,
      `目前项目已完成${phase}阶段，进入${next}阶段。预计上线后可将相关业务的平均处理时间缩短约 ${pct}%，并减少重复录入与人工核对工作。`,
    ];
  },
  (rng) => {
    const name = pick(rng, PROJECT_NAMES);
    const sector = pick(rng, INDUSTRIES);
    const problem = pick(rng, PROJECT_PROBLEMS);
    const start = pick(rng, ['信息采集', '业务受理', '进度跟踪']);
    const end = pick(rng, ['统计分析', '结果反馈', '运营决策']);
    const stages = int(rng, 2, 3);
    const first = pick(rng, ['基础功能搭建', '核心流程梳理', '数据标准统一']);
    const second = pick(rng, ['试点应用', '多角色联调', '性能优化']);
    return [
      `「${name}」聚焦${sector}领域的${problem}等问题，提供从${start}到${end}的完整能力。`,
      `项目计划分 ${stages} 个阶段推进：第一阶段完成${first}，第二阶段开展${second}，第三阶段逐步扩大覆盖范围。`,
      '团队由产品、设计、研发和运营人员组成，将根据用户反馈持续迭代功能，力争形成可复制、可推广的应用经验。',
    ];
  },
  (rng) => {
    const name = pick(rng, PROJECT_NAMES);
    const user = pick(rng, ['企业客户', '社区居民', '一线业务人员', '内部管理团队']);
    const [f1, f2] = pickDistinct(rng, PROJECT_FEATURES, 2) as [string, string];
    return [
      `本项目名为「${name}」，主要服务于${user}，围绕${f1}、${f2}等需求开展建设。`,
      '项目建设坚持实用、稳定、可扩展的原则，在满足当前业务需要的同时，为后续接入更多场景预留接口。上线后，用户可通过统一入口完成信息填报、流程查询与结果确认，大幅减少线下往返和纸质材料。',
    ];
  },
];

const personalBioTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const name = personName(rng);
    const school = schoolName(rng);
    const major = pick(rng, MAJORS);
    const years = int(rng, 2, 12);
    const field = pick(rng, BIO_FIELDS);
    const city = cityName(rng);
    const role = pick(rng, BIO_ROLES);
    const [fa, fb] = pickDistinct(rng, BIO_FOCUS, 2) as [string, string];
    const project = pick(rng, ['企业级管理平台', '客户服务系统', '数据可视化项目', '移动端应用']);
    const stage = pick(rng, ['规划与设计', '开发与上线', '运营与推广']);
    const achievement = pick(rng, BIO_ACHIEVEMENTS);
    return [
      `${name}，毕业于${school}${major}专业，拥有 ${years} 年${field}相关工作经验，目前在${city}从事${role}工作。`,
      `工作期间，主要负责${fa}、${fb}等工作，曾参与${project}的${stage}。${achievement}。`,
      `${name}注重沟通协作与持续学习，习惯用结构化方法拆解问题，希望在新的团队中承担更有挑战性的职责，与同事一起把项目做好。`,
    ];
  },
  (rng) => {
    const name = personName(rng);
    const role = pick(rng, BIO_ROLES);
    const years = int(rng, 2, 10);
    const field = pick(rng, BIO_FIELDS);
    const [s1, s2, s3] = pickDistinct(rng, BIO_SKILLS, 3) as [string, string, string];
    const city = cityName(rng);
    const employer = pick(rng, ['互联网企业', '软件服务公司', '智能制造企业', '文化传媒机构', '金融服务机构']);
    const [fa, fb] = pickDistinct(rng, BIO_FOCUS, 2) as [string, string];
    const hobby = pick(rng, ['阅读与写作', '徒步与摄影', '参与开源社区交流', '运动与烹饪']);
    return [
      `${name}，${role}，有 ${years} 年${field}经验，熟悉${s1}、${s2}、${s3}等工作内容。`,
      `曾就职于${city}一家${employer}，负责${fa}、${fb}。工作中注重目标拆解与过程复盘，能够在多任务并行的情况下保持稳定输出。`,
      `业余时间喜欢${hobby}，习惯通过持续学习更新知识结构。期待在${role}岗位上发挥所长，与团队共同成长。`,
    ];
  },
  (rng) => {
    const name = personName(rng);
    const education = pick(rng, ['本科', '硕士']);
    const role = pick(rng, BIO_ROLES);
    const years = int(rng, 3, 15);
    const field = pick(rng, BIO_FIELDS);
    const [fa, fb] = pickDistinct(rng, BIO_FOCUS, 2) as [string, string];
    const achievement = pick(rng, BIO_ACHIEVEMENTS);
    const city = cityName(rng);
    return [
      `${name}，${education}学历，${role}，有 ${years} 年${field}从业经历。`,
      `在过往项目中，长期负责${fa}、${fb}，善于从用户反馈中发现改进机会，并推动方案落地。${achievement}。`,
      `做事认真细致，重视承诺与结果，能够快速融入团队并适应变化。希望在${city}寻找${role}相关机会，持续积累行业经验。`,
    ];
  },
];

const companyProfileTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const name = companyName(rng);
    const year = int(rng, 2008, 2020);
    const region = pickRegion(rng);
    const field = pick(rng, COMPANY_INDUSTRIES);
    const type = pick(rng, COMPANY_TYPES);
    const [b1, b2] = pickDistinct(rng, COMPANY_BUSINESS, 2) as [string, string];
    const customer = pick(rng, ['中小企业', '制造企业', '零售品牌', '公共服务机构', '创业团队']);
    const service = pick(rng, ['数字化工具', '技术解决方案', '运营支持服务', '咨询与实施服务']);
    const size = int(rng, 30, 500);
    const ratio = pick(rng, ['一半', '六成', '七成']);
    const value = pick(rng, COMPANY_VALUES);
    const sector = pick(rng, INDUSTRIES);
    return [
      `${name}成立于 ${year} 年，总部位于${region.province}${region.city}，是一家专注于${field}领域的${type}。`,
      `公司围绕${b1}、${b2}开展业务，为${customer}提供${service}。目前团队规模约 ${size} 人，其中研发与专业服务人员占比超过${ratio}。`,
      `公司坚持“${value}”的理念，注重产品品质与长期服务，希望与更多合作伙伴一起推动${sector}行业的持续创新。`,
    ];
  },
  (rng) => {
    const name = companyName(rng);
    const city = cityName(rng);
    const type = pick(rng, ['数字化服务商', '行业解决方案提供商', '创新型企业', '综合型企业']);
    const [b1, b2] = pickDistinct(rng, COMPANY_BUSINESS, 2) as [string, string];
    const clients = int(rng, 100, 2000);
    const [s1, s2] = pickDistinct(rng, INDUSTRIES, 2) as [string, string];
    const sector = pick(rng, INDUSTRIES);
    return [
      `${name}是一家立足${city}、服务全国的${type}，主营业务涵盖${b1}、${b2}。`,
      `自成立以来，公司已累计服务${clients}余家客户，项目覆盖${s1}、${s2}等多个行业。团队秉持务实、开放、协作的工作方式，通过规范的项目管理和持续的研发投入保障交付质量。`,
      `未来，公司将继续深耕${sector}领域，加强与高校、科研机构和行业伙伴的合作，在人才培养、产品创新和服务升级方面持续投入。`,
    ];
  },
  (rng) => {
    const name = companyName(rng);
    const region = pickRegion(rng);
    const field = pick(rng, COMPANY_INDUSTRIES);
    const [b1, b2] = pickDistinct(rng, COMPANY_BUSINESS, 2) as [string, string];
    const staff = int(rng, 20, 300);
    const groups = int(rng, 3, 20);
    return [
      `${name}位于${region.province}${region.city}${region.district}，专注于${field}领域，业务包括${b1}、${b2}。`,
      `公司拥有约 ${staff} 名员工和${groups}个专业服务小组，建立了从需求沟通、方案设计到实施交付的完整服务流程，致力于成为客户长期信赖的合作伙伴。`,
    ];
  },
];

const productDescriptionTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const product = productName(rng);
    const scene = pick(rng, PRODUCT_SCENES);
    const kind = pick(rng, ['实用好物', '日常用品', '品质单品', '便捷工具']);
    const [h1, h2] = pickDistinct(rng, PRODUCT_HIGHLIGHTS, 2) as [string, string];
    const look = pick(rng, PRODUCT_LOOKS);
    const space = pick(rng, PRODUCT_SPACES);
    const balance = pick(rng, ['实用性', '便携性', '耐用度', '舒适度']);
    return [
      `${product}是一款面向${scene}场景设计的${kind}，${h1}；${h2}。`,
      `在外观上，产品采用${look}，能够自然融入${space}。每个细节都经过反复打磨，力求在${balance}和质感之间取得平衡。`,
      `无论是日常自用，还是作为送给朋友的小礼物，${product}都是不错的选择。具体规格、颜色与包装信息请以商品页面标注为准。`,
    ];
  },
  (rng) => {
    const product = productName(rng);
    const item = pick(rng, PRODUCT_ITEMS);
    const hook = pick(rng, ['用起来省心', '颜值与实用兼具', '适合日常随身携带', '能让生活更从容']);
    const [h1, h2] = pickDistinct(rng, PRODUCT_HIGHLIGHTS, 2) as [string, string];
    const scene = pick(rng, ['上班通勤', '居家使用', '出差旅行', '周末出游', '学习办公']);
    const extra = pick(rng, [
      '轻巧的体积不占空间，随手就能收纳。',
      '简洁的操作方式对新手也很友好，拿到手即可使用。',
      '耐看的外观让它放在哪里都不突兀，自用送人都合适。',
    ]);
    const feeling = pick(rng, ['方便', '舒适', '从容', '好心情']);
    return [
      `想要一款${hook}的${item}？${product}值得了解一下。`,
      `它${h1}，${h2}，适合${scene}等多种场景。${extra}`,
      `我们希望通过这款产品，把${feeling}带给每一位用户。更多款式与规格可结合商品详情页查看。`,
    ];
  },
  (rng) => {
    const product = productName(rng);
    const slogan = pick(rng, ['为品质生活而设计', '让日常小事更顺手', '专注实用与细节']);
    const [h1, h2, h3] = pickDistinct(rng, PRODUCT_HIGHLIGHTS, 3) as [string, string, string];
    const scene = pick(rng, ['日常通勤', '居家生活', '学习办公', '旅行出游']);
    return [
      `${product}，${slogan}。`,
      `产品亮点：${h1}；${h2}；${h3}。`,
      `适合${scene}等场景使用，具体规格、颜色与包装信息以商品页面为准。`,
    ];
  },
];

const jobDescriptionTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const role = pick(rng, BIO_ROLES);
    const [d1, d2, d3] = pickDistinct(rng, JOB_DUTIES, 3) as [string, string, string];
    const education = pick(rng, ['本科及以上学历', '大专及以上学历']);
    const preference = pick(rng, ['计算机、管理、设计等相关专业优先', '具备良好的沟通表达与团队协作能力']);
    const years = int(rng, 1, 5);
    const trait = pick(rng, [
      '主动思考，能够在变化中快速找到解决方案',
      '做事有条理，重视细节与交付质量',
      '乐于沟通，愿意与团队一起成长',
      '对行业保持好奇，愿意持续学习和分享',
    ]);
    return [
      `${role}岗位主要负责${d1}、${d2}、${d3}等工作。`,
      `任职要求：${education}，${preference}；有 ${years} 年以上相关工作经验者优先。`,
      `我们希望你${trait}。`,
    ];
  },
  (rng) => {
    const role = pick(rng, BIO_ROLES);
    const [d1, d2, d3] = pickDistinct(rng, JOB_DUTIES, 3) as [string, string, string];
    const education = pick(rng, ['本科及以上学历', '大专及以上学历']);
    const skill = pick(rng, ['较强的责任心和执行力', '良好的沟通协调能力和团队意识', '清晰的问题分析与解决能力']);
    const bonus = pick(rng, ['有相关行业经验者优先', '有大型项目参与经验者优先', '对新技术或新工具保持学习热情']);
    return [
      `${role}岗位职责：\n1. 负责${d1}；\n2. 负责${d2}；\n3. 负责${d3}。`,
      `任职要求：\n1. ${education}；\n2. 具备${skill}；\n3. ${bonus}。`,
    ];
  },
  (rng) => {
    const role = pick(rng, BIO_ROLES);
    const team = pick(rng, ['产品与研发团队', '业务运营团队', '市场与品牌团队', '客户服务团队', '职能支持团队']);
    const goal = pick(rng, ['核心业务目标', '年度重点项目', '客户体验提升', '内部效率优化']);
    const [d1, d2, d3] = pickDistinct(rng, JOB_DUTIES, 3) as [string, string, string];
    const collaborator = pick(rng, ['产品', '研发', '设计', '运营', '销售']);
    const education = pick(rng, ['本科及以上学历', '大专及以上学历']);
    return [
      `${role}将加入${team}，围绕${goal}开展工作。`,
      `主要职责包括${d1}、${d2}、${d3}。同时需要与${collaborator}等角色保持紧密协作，及时同步进展并识别潜在风险。`,
      `岗位要求：${education}，具备良好的学习能力和团队合作意识，有相关工作或项目经验者优先。`,
    ];
  },
];

const eventIntroTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const city = cityName(rng);
    const [nameTopic, theme] = pickDistinct(rng, EVENT_TOPICS, 2) as [string, string];
    const eventName = `${YEAR}${city}${nameTopic}${pick(rng, EVENT_SUFFIXES)}`;
    const { month, day, deadlineDay } = eventDates(rng);
    const venue = `${city}${pick(rng, BUILDING_NAMES)}${int(rng, 2, 12)}层多功能厅`;
    const guest = pick(rng, ['行业专家', '一线从业者', '企业管理者', '高校教师']);
    const [t1, t2] = pickDistinct(rng, EVENT_TOPICS, 2) as [string, string];
    const audience = pick(rng, EVENT_AUDIENCE);
    return [
      `本次活动「${eventName}」以“${theme}”为主题，计划于${YEAR}年${month}月${day}日在${venue}举行。`,
      `活动将邀请${guest}围绕${t1}、${t2}等话题进行分享，并设置圆桌交流与现场问答环节。`,
      `活动面向${audience}免费开放，报名通道将于${YEAR}年${month}月${deadlineDay}日关闭。欢迎对${theme}感兴趣的朋友提前报名参加。`,
    ];
  },
  (rng) => {
    const city = cityName(rng);
    const topic = pick(rng, EVENT_TOPICS);
    const eventName = `${YEAR}${city}${topic}${pick(rng, EVENT_SUFFIXES)}`;
    const month = int(rng, 3, 11);
    const day = int(rng, 10, 28);
    const venue = `${city}${pick(rng, BUILDING_NAMES)}${int(rng, 2, 12)}层报告厅`;
    const attendees = int(rng, 80, 500);
    const [t1, t2, t3] = pickDistinct(rng, EVENT_TOPICS, 3) as [string, string, string];
    const morning = pick(rng, ['主题演讲', '主旨分享', '案例发布']);
    const afternoon = pick(rng, ['分论坛', '圆桌对话', '工作坊实操']);
    return [
      `${eventName}将于${YEAR}年${month}月${day}日在${venue}举办，预计吸引约 ${attendees} 名参与者到场。`,
      `活动围绕${t1}、${t2}、${t3}等方向展开，上午为${morning}，下午为${afternoon}，帮助参与者了解实践经验、拓展同行交流。`,
      '主办方提醒，活动当天请凭报名确认信息签到入场，现场座位有限，建议提前 20 分钟到达。',
    ];
  },
  (rng) => {
    const city = cityName(rng);
    const topic = pick(rng, EVENT_TOPICS);
    const eventName = `${YEAR}${city}${topic}${pick(rng, EVENT_SUFFIXES)}`;
    const audience = pick(rng, EVENT_AUDIENCE);
    const type = pick(rng, ['公益性', '开放型', '交流型', '实践型']);
    const purpose = pick(rng, ['学习交流', '经验分享', '合作对接', '实践体验']);
    const session = pick(rng, ['主题分享', '案例展示', '互动问答', '自由交流']);
    const [t1, t2] = pickDistinct(rng, EVENT_TOPICS, 2) as [string, string];
    const { month, deadlineDay } = eventDates(rng);
    return [
      `「${eventName}」是一项面向${audience}的${type}活动，旨在搭建${purpose}的平台。`,
      `活动设置${session}等环节，参与者可以了解${t1}、${t2}方面的最新做法，并在现场与嘉宾交流。`,
      `即日起至${YEAR}年${month}月${deadlineDay}日接受报名，名额有限，先到先得。`,
    ];
  },
];

const longTextTemplates: Array<(rng: Rng) => string[]> = [
  (rng) => {
    const progress = pick(rng, ['前期资料整理与需求确认', '方案讨论与任务拆分', '试点运行与问题收集']);
    const next = pick(rng, ['关键节点跟进', '问题整改与资源协调', '阶段复盘与计划调整']);
    return [
      `关于近期工作进展的说明：目前各项任务正按照计划有序推进，已完成${progress}，正在开展后续实施与核对工作。`,
      `下一步将重点做好${next}，及时记录发现的问题并协调相关资源解决，确保整体进度符合预期。`,
    ];
  },
  () => [
    '补充说明：以上信息根据当前掌握的情况填写，如有调整将及时更新。相关材料已按要求整理归档，如需进一步核实，可结合附件内容一并查阅。',
    '后续如有新的进展或变更，将在第一时间同步并在本字段中补充记录。感谢配合与支持。',
  ],
  () => [
    '本段文字为通用长文本样例，可用于备注、说明或补充描述类字段。内容保持简洁连贯，覆盖基本信息、当前进展与后续安排，方便在表单中直接使用或按需修改。',
    '如需表达更具体的业务背景，可在此基础上补充时间、地点、参与人员与预期结果等信息，使内容更加完整清晰。',
  ],
  (rng) => {
    const team = pick(rng, ['综合管理部', '项目组', '客户服务团队', '产品与研发团队']);
    const date = randomDate(rng);
    return [
      `经与${team}沟通确认，相关事项已按计划推进，现将主要情况记录如下：一是完成基础信息核对与资料补充；二是明确后续分工与时间节点；三是对可能影响进度的因素进行了梳理。`,
      `请相关同事于${date.text}前反馈补充意见，逾期未反馈的视为无异议。如后续情况发生变化，将另行更新说明。`,
    ];
  },
  (rng) => {
    const area = pick(rng, ['页面操作', '流程衔接', '信息展示', '服务响应']);
    return [
      `整体使用体验较为顺畅，${area}方面的改进较为明显，日常处理事务所需的时间有所减少。`,
      '建议后续继续优化细节提示与异常说明，并适当增加常见问题的指引，帮助新用户更快熟悉操作流程。',
    ];
  },
];

function joinParagraphs(paragraphs: readonly string[], multiline: boolean): string {
  if (multiline) return paragraphs.join('\n\n');
  return paragraphs
    .map((paragraph) => paragraph.replace(/\s*\n+\s*/g, ' ').trim())
    .join(' ');
}

function testNote(rng: Rng, title: string, code: string, body: string): string[] {
  const id = digits(rng, 6);
  return [
    `【${title}】${code}-${id}`,
    body,
    '以上内容均为合成测试数据，仅用于开发、测试与演示，请勿用于真实业务场景。',
  ];
}

export function generateLongText(
  kind: LongTextKind,
  rng: Rng,
  mode: DataMode,
  multiline: boolean,
): string {
  if (kind === 'newsTitle') {
    if (mode === 'test') {
      return `【测试新闻标题】TEST-NEWS-TITLE-${digits(rng, 6)} 合成新闻标题样例`;
    }
    return pick(rng, newsTitleTemplates)(rng);
  }

  let paragraphs: string[];
  if (mode === 'test') {
    switch (kind) {
      case 'longText':
        paragraphs = testNote(
          rng,
          '测试通用长文本',
          'TEST-TEXT',
          '这是一段用于开发、测试与演示的合成文本，可用于校验多行文本框、字数统计与提交交互。所有内容均为虚构占位信息，请根据实际场景替换后使用。',
        );
        break;
      case 'newsContent':
        paragraphs = testNote(
          rng,
          '测试新闻正文',
          'TEST-NEWS',
          '第一段模拟新闻导语：测试机构于测试日期在测试地点发布测试消息，内容不指向任何真实主体。第二段模拟新闻结尾：更多测试信息请以实际系统数据为准。',
        );
        break;
      case 'announcement':
        paragraphs = testNote(
          rng,
          '测试公告',
          'TEST-ANNOUNCEMENT',
          '各位测试用户：这是一条用于开发、测试与演示的合成公告，所有时间、地点与安排均为虚构，请勿作为真实业务通知发布。',
        );
        break;
      case 'projectIntro':
        paragraphs = testNote(
          rng,
          '测试项目简介',
          'TEST-PROJECT',
          '本项目为 FormMint 生成的合成测试项目，名称为“测试项目”，项目目标、建设内容与预期成果均为虚构，仅用于开发、测试与演示场景。',
        );
        break;
      case 'personalBio':
        paragraphs = testNote(
          rng,
          '测试个人简介',
          'TEST-BIO',
          '测试用户甲，测试岗位，拥有若干年测试行业经验，毕业于测试学院测试专业。以上姓名、经历与能力描述均为合成测试数据，仅用于开发、测试与演示。',
        );
        break;
      case 'companyProfile':
        paragraphs = testNote(
          rng,
          '测试公司简介',
          'TEST-COMPANY',
          '测试科技有限公司成立于测试年份，总部位于测试省测试市，是一家专注于测试行业的合成企业。公司业务、规模与理念均为虚构，仅用于开发、测试与演示。',
        );
        break;
      case 'productDescription':
        paragraphs = testNote(
          rng,
          '测试商品描述',
          'TEST-PRODUCT',
          '测试商品是一款用于开发、测试与演示的合成商品，卖点、规格与使用场景均为虚构，不构成任何真实商品宣传或购买建议。',
        );
        break;
      case 'jobDescription':
        paragraphs = testNote(
          rng,
          '测试岗位描述',
          'TEST-JOB',
          '测试岗位职责：负责测试需求梳理、测试方案整理与测试进度跟进。测试任职要求：具备良好的沟通协作能力，所有内容均为合成数据。',
        );
        break;
      case 'eventIntro':
        paragraphs = testNote(
          rng,
          '测试活动介绍',
          'TEST-EVENT',
          '测试活动将于测试日期在测试地点举行，主题为“测试主题”，活动流程与嘉宾信息均为虚构，仅用于开发、测试与演示。',
        );
        break;
      default: {
        const exhaustive: never = kind;
        throw new Error(`Unsupported long-text kind: ${String(exhaustive)}`);
      }
    }
    return joinParagraphs(paragraphs, multiline);
  }

  switch (kind) {
    case 'newsContent':
      paragraphs = pick(rng, newsContentTemplates)(rng);
      break;
    case 'announcement':
      paragraphs = pick(rng, announcementTemplates)(rng);
      break;
    case 'projectIntro':
      paragraphs = pick(rng, projectIntroTemplates)(rng);
      break;
    case 'personalBio':
      paragraphs = pick(rng, personalBioTemplates)(rng);
      break;
    case 'companyProfile':
      paragraphs = pick(rng, companyProfileTemplates)(rng);
      break;
    case 'productDescription':
      paragraphs = pick(rng, productDescriptionTemplates)(rng);
      break;
    case 'jobDescription':
      paragraphs = pick(rng, jobDescriptionTemplates)(rng);
      break;
    case 'eventIntro':
      paragraphs = pick(rng, eventIntroTemplates)(rng);
      break;
    case 'longText':
      paragraphs = pick(rng, longTextTemplates)(rng);
      break;
    default: {
      const exhaustive: never = kind;
      throw new Error(`Unsupported long-text kind: ${String(exhaustive)}`);
    }
  }
  return joinParagraphs(paragraphs, multiline);
}
