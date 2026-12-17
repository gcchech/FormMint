export interface Region {
  province: string;
  city: string;
  district: string;
  code: string;
}

export const REGIONS: readonly Region[] = [
  { province: '北京市', city: '', district: '朝阳区', code: '110105' },
  { province: '北京市', city: '', district: '海淀区', code: '110108' },
  { province: '北京市', city: '', district: '西城区', code: '110102' },
  { province: '上海市', city: '', district: '浦东新区', code: '310115' },
  { province: '上海市', city: '', district: '徐汇区', code: '310104' },
  { province: '上海市', city: '', district: '闵行区', code: '310112' },
  { province: '广东省', city: '广州市', district: '天河区', code: '440106' },
  { province: '广东省', city: '广州市', district: '越秀区', code: '440104' },
  { province: '广东省', city: '深圳市', district: '南山区', code: '440305' },
  { province: '广东省', city: '深圳市', district: '福田区', code: '440304' },
  { province: '浙江省', city: '杭州市', district: '西湖区', code: '330106' },
  { province: '浙江省', city: '杭州市', district: '滨江区', code: '330108' },
  { province: '浙江省', city: '宁波市', district: '鄞州区', code: '330212' },
  { province: '江苏省', city: '南京市', district: '鼓楼区', code: '320106' },
  { province: '江苏省', city: '苏州市', district: '姑苏区', code: '320508' },
  { province: '四川省', city: '成都市', district: '武侯区', code: '510107' },
  { province: '四川省', city: '成都市', district: '锦江区', code: '510104' },
  { province: '湖北省', city: '武汉市', district: '洪山区', code: '420111' },
  { province: '湖北省', city: '武汉市', district: '武昌区', code: '420106' },
  { province: '陕西省', city: '西安市', district: '雁塔区', code: '610113' },
  { province: '天津市', city: '', district: '南开区', code: '120104' },
  { province: '重庆市', city: '', district: '渝中区', code: '500103' },
  { province: '重庆市', city: '', district: '江北区', code: '500105' },
  { province: '湖南省', city: '长沙市', district: '岳麓区', code: '430104' },
  { province: '河南省', city: '郑州市', district: '金水区', code: '410105' },
  { province: '山东省', city: '青岛市', district: '市南区', code: '370202' },
  { province: '山东省', city: '济南市', district: '历下区', code: '370102' },
  { province: '福建省', city: '厦门市', district: '思明区', code: '350203' },
  { province: '福建省', city: '福州市', district: '鼓楼区', code: '350102' },
  { province: '安徽省', city: '合肥市', district: '蜀山区', code: '340104' },
];

export const SURNAMES: readonly string[] = [
  '王', '李', '张', '刘', '陈', '杨', '黄', '赵', '吴', '周', '徐', '孙', '马', '朱', '胡', '郭',
  '何', '高', '林', '罗', '郑', '梁', '谢', '宋', '唐', '许', '韩', '冯', '邓', '曹', '彭', '曾',
  '肖', '田', '董', '袁', '潘', '于', '蒋', '蔡', '余', '杜', '叶', '程', '苏', '魏', '吕', '丁',
  '任', '沈', '姚', '卢', '姜', '崔', '钟', '谭', '陆', '汪', '范', '金', '石', '廖', '贾', '夏',
  '韦', '方', '白', '邹', '孟', '熊', '秦', '邱', '江', '尹', '薛', '段', '雷', '侯', '龙', '史',
  '陶', '黎', '贺', '顾', '毛', '郝', '龚', '邵', '万', '钱', '严', '武', '戴', '莫', '孔', '向',
];

export const GIVEN_NAME_PAIRS: readonly string[] = [
  '子涵', '一诺', '梓轩', '欣怡', '浩然', '雨桐', '思远', '诗涵', '宇轩', '梦琪',
  '嘉怡', '明轩', '若曦', '子墨', '语桐', '晨曦', '俊杰', '佳宁', '书瑶', '景行',
  '知夏', '星辰', '可馨', '奕辰', '芷晴', '清妍', '亦凡', '思齐', '安然', '沐阳',
  '乐瑶', '嘉树', '云舒', '若溪', '泽宇', '婉清', '逸飞', '以宁', '书航', '晚晴',
  '言蹊', '星野', '时雨', '南乔', '清和', '景明', '知遥', '予安', '初晴', '砚秋',
  '听澜', '望舒', '青禾', '木棉', '锦程', '思源', '嘉言', '博远', '文昊', '雅琪',
  '慧敏', '晓彤', '志远', '云帆', '书言', '念之', '清欢', '知微', '予辰', '望川',
];

export const GIVEN_NAME_SINGLES: readonly string[] = [
  '悦', '宁', '远', '航', '晨', '曦', '然', '安', '可', '心', '语', '桐', '禾', '岚', '舟', '川',
  '知', '夏', '清', '和', '舒', '言', '溪', '朗', '月', '星', '野', '晴', '柔', '嘉', '树', '遥',
  '初', '一', '诺', '澄', '晏', '乔', '沐', '晞',
];

export const TEST_NAME_POOL: readonly string[] = ['测试用户甲', '测试用户乙', '测试用户丙', '测试用户丁', '演示联系人'];

export const MOBILE_PREFIXES: readonly string[] = [
  '130', '131', '132', '133', '135', '136', '137', '138', '139',
  '150', '151', '152', '153', '155', '156', '157', '158', '159',
  '166', '177', '180', '181', '182', '183', '185', '186', '187', '188', '189', '191', '199',
];

export const LANDLINE_AREA_CODES: readonly string[] = [
  '010', '021', '022', '023', '025', '027', '028', '029', '020', '024',
  '0571', '0574', '0512', '0510', '0755', '0769', '0532', '0531', '0592', '0551',
  '0731', '0371', '0431', '0451', '0351', '0871', '0851', '0771', '0898',
];

export const EMAIL_FIRST_NAMES: readonly string[] = [
  'lin', 'chen', 'wang', 'li', 'zhang', 'liu', 'yang', 'zhao', 'huang', 'zhou',
  'wu', 'xu', 'sun', 'hu', 'zhu', 'gao', 'he', 'guo', 'ma', 'luo',
  'liang', 'song', 'tang', 'han', 'feng', 'deng', 'cao', 'peng', 'xiao', 'tian',
  'dong', 'yuan', 'pan', 'jiang', 'cai', 'du', 'ye', 'cheng', 'su', 'wei',
];

export const EMAIL_GIVEN_NAMES: readonly string[] = [
  'zhiyuan', 'ziqi', 'yuxuan', 'haoran', 'siyuan', 'jiayi', 'chenxi', 'muyang', 'xinyi', 'yichen',
  'ruoxi', 'zihan', 'yutong', 'junhao', 'mingze', 'shuhan', 'anran', 'jingxing', 'shuhang', 'wanqing',
  'xinghe', 'qinghe', 'zhiyao', 'yuxi', 'jiahang', 'nuo', 'chenyu', 'xinyue', 'haoyu', 'tianyi',
];

export const EMAIL_REALISTIC_DOMAINS: readonly string[] = ['example.com', 'example.net', 'example.org'];

export const STREETS: readonly string[] = [
  '青禾路', '云杉路', '知行路', '星澜街', '砚池路', '松风街', '听澜路', '明德路', '嘉木路', '望舒街',
  '栖霞路', '清和街', '景明路', '文澜路', '书苑街', '春晓路', '映月街', '栖云路', '知夏路', '云舒街',
];

export const BUILDING_NAMES: readonly string[] = [
  '云帆中心', '青创大厦', '嘉木广场', '星河中心', '知行大厦', '望舒广场', '文澜中心', '清和商务楼',
];

export const COMPANY_BRANDS: readonly string[] = [
  '云帆', '星河', '青禾', '嘉木', '知行', '望舒', '文澜', '清和', '星澜', '景明',
  '远航', '启明', '博远', '晟景', '沐远', '安禾', '恒川', '睿达', '思源', '明德',
];

export const COMPANY_INDUSTRIES: readonly string[] = [
  '科技', '网络', '信息', '数据', '软件', '智能', '电子', '生物', '医药', '新能源',
  '环保', '文化', '教育', '咨询', '贸易', '物流', '实业', '制造', '金融', '医疗',
];

export const COMPANY_SUFFIXES: readonly string[] = [
  '有限公司',
  '有限责任公司',
  '股份有限公司',
  '集团有限公司',
];

export const JOB_TITLES: readonly string[] = [
  '产品经理', '前端开发工程师', '后端开发工程师', '测试工程师', '项目经理', 'UI 设计师',
  '交互设计师', '运营专员', '市场经理', '销售经理', '人事专员', '财务经理', '行政助理',
  '会计', '法务专员', '采购经理', '客服主管', '数据分析师', '算法工程师', '运维工程师',
  '销售代表', '品牌经理', '招聘专员', '商务经理',
];

export const INDUSTRIES: readonly string[] = [
  '互联网', '电子商务', '软件开发', '信息技术服务', '金融', '银行', '保险', '制造业',
  '零售', '物流运输', '教育', '医疗健康', '房地产', '建筑工程', '餐饮', '酒店旅游',
  '文化传媒', '广告营销', '新能源', '环保', '汽车', '电子半导体', '通信', '政府公共事业',
];

export const ETHNICITY_GROUPS: readonly string[] = [
  '回族', '满族', '壮族', '苗族', '彝族', '蒙古族', '藏族', '维吾尔族', '朝鲜族', '侗族',
  '瑶族', '白族', '土家族',
];

export const POLITICAL_STATUSES: readonly string[] = [
  '群众',
  '群众',
  '共青团员',
  '共青团员',
  '中共党员',
  '中共党员',
  '中共预备党员',
  '民主党派',
  '无党派人士',
];

export const MARITAL_STATUSES: readonly string[] = [
  '未婚', '未婚', '未婚', '已婚', '已婚', '离异', '丧偶',
];

export const EDUCATION_LEVELS: readonly string[] = [
  '高中', '中专', '大专', '大专', '本科', '本科', '本科', '硕士', '硕士', '博士',
];

export const SCHOOL_TYPES: readonly string[] = [
  '理工', '师范', '财经', '科技', '工商', '外国语', '艺术', '医学', '农业', '政法', '人文', '信息',
];

export const SCHOOL_SUFFIXES: readonly string[] = ['学院', '大学'];

export const MAJORS: readonly string[] = [
  '计算机科学与技术', '软件工程', '信息安全', '人工智能', '数据科学与大数据技术',
  '电子信息工程', '通信工程', '自动化', '机械设计制造及其自动化', '会计学', '财务管理',
  '金融学', '国际经济与贸易', '市场营销', '工商管理', '人力资源管理', '汉语言文学',
  '英语', '法学', '临床医学', '护理学', '视觉传达设计', '环境设计', '土木工程', '药学',
  '教育学', '心理学',
];

export const POSTAL_PREFIXES: readonly string[] = [
  '100', '200', '300', '400', '050', '030', '110', '130', '150', '210', '310', '230',
  '350', '330', '250', '450', '430', '410', '510', '530', '570', '610', '550', '650',
  '710', '730', '810', '750', '830', '010', '020',
];

export const BANK_NAMES: readonly string[] = [
  '中国工商银行', '中国农业银行', '中国银行', '中国建设银行', '交通银行', '招商银行',
  '浦发银行', '中信银行', '中国民生银行', '兴业银行', '平安银行', '中国邮政储蓄银行',
  '广发银行', '华夏银行', '浙商银行', '渤海银行',
];

export const BANK_BRANCHES: readonly string[] = [
  '西湖支行', '高新支行', '城东支行', '城西支行', '开发区支行', '人民路支行',
  '中心支行', '滨江支行', '科技园支行', '解放路支行',
];

export const LICENSE_PLATE_PROVINCES: readonly string[] = [
  '京', '津', '沪', '渝', '冀', '豫', '云', '辽', '黑', '湘', '皖', '鲁', '新', '苏',
  '浙', '赣', '鄂', '桂', '甘', '晋', '蒙', '陕', '吉', '闽', '贵', '粤', '青', '藏',
  '川', '宁', '琼',
];

export const VIN_WMI: readonly string[] = [
  'LSV', 'LFM', 'LVS', 'LSG', 'LZW', 'LDC', 'LGB', 'LJD', 'LHG', 'LFV', 'LTV',
];

export const AIRLINE_CODES: readonly string[] = [
  'CA', 'MU', 'CZ', 'HU', 'ZH', 'MF', 'SC', '3U', '9C', 'HO', 'GS', 'JD', 'KN', 'BK',
  'OQ', 'PN', 'UQ', 'EU', 'GJ', 'KY',
];

export const TRAIN_PREFIXES: readonly string[] = ['G', 'D', 'C', 'Z', 'T', 'K'];

export const PRODUCT_BRANDS: readonly string[] = [
  '云杉', '青禾', '星澜', '望舒', '知行', '澄心', '初晴', '木棉', '南乔', '时雨', '景明', '和风',
];

export const PRODUCT_ITEMS: readonly string[] = [
  '无线蓝牙耳机', '机械键盘', '便携充电宝', '保温杯', '双肩背包', '空气炸锅', '电动牙刷',
  '瑜伽垫', '护眼台灯', '智能手环', '纯棉T恤', '陶瓷马克杯', '加湿器', '蓝牙音箱',
  '移动硬盘', '人体工学椅', '桌面收纳盒', '折叠雨伞', '运动水壶', '香薰机',
];

export const IP_DOC_PREFIXES: readonly string[] = ['192.0.2', '198.51.100', '203.0.113'];
