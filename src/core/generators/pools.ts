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
