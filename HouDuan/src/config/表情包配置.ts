function quHuanJingWenBen(ming: string, moRen: string): string {
  const yuanZhi = process.env[ming]
  if (yuanZhi === undefined) return moRen
  const jianHua = yuanZhi.trim()
  return jianHua === '' ? moRen : jianHua
}

function quQiaDuanZhengShu(ming: string, moRen: number, zuiXiao: number, zuiDa: number): number {
  const wenBen = quHuanJingWenBen(ming, '')
  if (wenBen === '') return moRen
  const shuZhi = Number(wenBen)
  if (!Number.isFinite(shuZhi)) return moRen
  const quZheng = Math.trunc(shuZhi)
  if (quZheng < zuiXiao) return zuiXiao
  if (quZheng > zuiDa) return zuiDa
  return quZheng
}

function quQiaDuanXiaoShu(ming: string, moRen: number, zuiXiao: number, zuiDa: number): number {
  const wenBen = quHuanJingWenBen(ming, '')
  if (wenBen === '') return moRen
  const shuZhi = Number(wenBen)
  if (!Number.isFinite(shuZhi)) return moRen
  if (shuZhi < zuiXiao) return zuiXiao
  if (shuZhi > zuiDa) return zuiDa
  return shuZhi
}

function quHuanJingLieBiao(ming: string, moRen: readonly string[]): readonly string[] {
  const wenBen = quHuanJingWenBen(ming, '')
  if (wenBen === '') return moRen
  const lieBiao = wenBen
    .split(',')
    .map((xiang) => xiang.trim())
    .filter((xiang) => xiang !== '')
  return lieBiao.length > 0 ? lieBiao : moRen
}

const ZiJie = 1024

const MiaoBi = ZiJie * ZiJie

export const 表情包目录环境变量 = 'BIAO_QING_BAO_MU_LU'

export const 表情包目录名 = '表情包'

export const 表情包目录上层层数 = 6

export const 表情待打标 = '待打标'

export const 表情包标注Json后缀 = '.json'

export const 表情运行标签: readonly string[] = [
  '好笑',
  '感动',
  '无语',
  '赞同',
  '撒娇',
  '安慰',
  '庆祝',
  '破冰',
  '告别',
  '卖萌',
  '生气',
  '委屈',
]

export const 表情图片后缀: readonly string[] = ['.png', '.jpg', '.jpeg', '.gif', '.webp']

export const 表情Mime映射: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
}

export const 表情默认Mime = 'application/octet-stream'

export const 表情短名最大长 = 30

export const 表情描述最大长 = 120

export const 表情适用场景最大长 = 120

export const 表情最大文件字节 = quQiaDuanZhengShu(
  'BIAO_QING_BAO_ZUI_DA_WEN_JIAN_ZI_JIE',
  6 * MiaoBi,
  ZiJie,
  100 * MiaoBi,
)

export const YuYiJianSuoPeiZhi = {
  juLiShangXian: quQiaDuanXiaoShu('BIAO_QING_BAO_YU_YI_JU_LI_SHANG_XIAN', 0.62, 0.05, 1),
  benDiZhaoHuiShangXian: quQiaDuanZhengShu('BIAO_QING_BAO_BEN_DI_ZHAO_HUI', 600, 20, 4095),
  benDiHuanCunShangXian: quQiaDuanZhengShu('BIAO_QING_BAO_BEN_DI_HUAN_CUN', 6000, 100, 20000),
  yiTuJiaFen: quQiaDuanXiaoShu('BIAO_QING_BAO_YI_TU_JIA_FEN', 8, 0, 100),
  ciDuanJiaFen: quQiaDuanXiaoShu('BIAO_QING_BAO_CI_DUAN_JIA_FEN', 3, 0, 100),
  zhaoHuiBeiShu: quQiaDuanZhengShu('BIAO_QING_BAO_ZHAO_HUI_BEI_SHU', 4, 1, 10),
} as const

export const BiaoQingPinKong = {
  tongTuQuChongXiaoShi: quQiaDuanZhengShu('BIAO_QING_BAO_TONG_TU_QU_CHONG_XIAO_SHI', 24, 1, 168),
} as const

export const BiaoQingLianXuFaTu = {
  gangFaGuoLunShu: quQiaDuanZhengShu('BIAO_QING_BAO_GANG_FA_GUO_LUN_SHU', 2, 1, 10),
  jinZhiLunShu: quQiaDuanZhengShu('BIAO_QING_BAO_JIN_ZHI_LIAN_XU_LUN_SHU', 1, 0, 10),
} as const

export const BiaoQingFaTuPanDing = {
  gaoYiTu: ['好笑', '庆祝', '撒娇', '破冰'] as readonly string[],
  zhongYiTu: ['安慰'] as readonly string[],
  diQiangDuXiShu: quQiaDuanXiaoShu('BIAO_QING_BAO_DI_QIANG_DU_XI_SHU', 0.35, 0, 1),
  zhongQiangDuXiShu: quQiaDuanXiaoShu('BIAO_QING_BAO_ZHONG_QIANG_DU_XI_SHU', 0.7, 0, 1),
  faTuQuanZhongShangXian: quQiaDuanXiaoShu('BIAO_QING_BAO_FA_TU_QUAN_ZHONG_SHANG_XIAN', 2, 0.1, 10),
} as const

export const 表情阶段宽松风格: readonly string[] = quHuanJingLieBiao('BIAO_QING_BAO_JIE_DUAN_KUAN_SONG', [])

export const BiaoQingZuiHouDouDi = quHuanJingWenBen('BIAO_QING_BAO_ZUI_HOU_DOU_DI', '捂脸')

export const 表情包兜底首选表情: Readonly<Record<string, string>> = {
  无语: '捂脸',
  好笑: '呲牙',
  委屈: '委屈',
  撒娇: '害羞',
  庆祝: '庆祝',
  安慰: '拥抱',
  赞同: '强',
  生气: '发怒',
  破冰: '咖啡',
  告别: '月亮',
  卖萌: '可怜',
  感动: '快哭了',
  调皮: '调皮',
  吃瓜: '惊讶',
  疲惫: '哈欠',
  难过: '流泪',
  崩溃: '抓狂',
  尴尬: '尴尬',
}

export const BiaoQingQingXuGuanJianCi: Readonly<Record<string, readonly string[]>> = {
  好笑: ['好笑', '好笑死', '笑死', '哈哈', '搞笑', '打鸣', '绷不住', '乐死'],
  无语: ['无语', '无奈', '服了', '离谱', '冷', '沉默', '尬住'],
  委屈: ['委屈', '难过', '想哭', '难受', '憋屈', '可怜'],
  撒娇: ['撒娇', '抱抱', '亲亲', '贴贴', '黏人'],
  庆祝: ['庆祝', '恭喜', '升职', '上岸', '过生日', '赢了'],
  安慰: ['安慰', '别难过', '抱一抱', '没事的'],
  赞同: ['赞同', '同感', '确实', '说得对', '握手'],
  生气: ['生气', '气死', '发火', '恼火', '抓狂'],
  卖萌: ['卖萌', '可爱', '萌', '歪头', '猫猫'],
  感动: ['感动', '破防', '哭死'],
  破冰: ['破冰', '在吗', '打扰', '冒个泡'],
  告别: ['晚安', '再见', '下线', '睡了'],
}

export const BiaoQingBaoYunXing = {
  houXuanShuLiang: quQiaDuanZhengShu('BIAO_QING_BAO_HOU_XUAN_SHU_LIANG', 5, 1, 50),
  zuiJinChuangKou: quQiaDuanZhengShu('BIAO_QING_BAO_ZUI_JIN_CHUANG_KOU', 3, 0, 20),
  daKai: quHuanJingWenBen('BIAO_QING_BAO_AI_DA_KAI', 'true').toLowerCase() !== 'false',
  biaoQingBaoHouDuanJianGe: {
    jiZhun: quQiaDuanZhengShu('BIAO_QING_BAO_HOU_JI_ZHUN_HAO_MIAO', 300, 0, 3000),
    douDong: quQiaDuanZhengShu('BIAO_QING_BAO_HOU_DOU_DONG_HAO_MIAO', 400, 0, 3000),
  } as const,
} as const

export const 表情标记 = {
  qianZhui: '表情',
  maoHao: [':', '：'] as readonly string[],
  zuoKuoHao: ['[', '【'] as readonly string[],
  youKuoHao: [']', '】'] as readonly string[],
  laiYuan: ['微信', 'emoji'] as readonly string[],
  yuanWenZuiDaChang: 40,
} as const

const 表情包前缀表: readonly string[] = ['表情包', '贴纸', '贴图']

export const 表情包标记 = {
  qianZhuiLieBiao: 表情包前缀表,
  maoHao: [':', '：'] as readonly string[],
  zuoKuoHao: ['[', '【', '［'] as readonly string[],
  youKuoHao: [']', '】', '］'] as readonly string[],
  kuoHaoRongCuoCengShu: quQiaDuanZhengShu('BIAO_QING_BAO_KUO_HAO_CENG_SHU', 2, 1, 3),
  duanMingZuiXiaoChangDu: 1,
  duanMingZuiDaChangDu: 表情短名最大长,
  fanXiangZiChuanZuiXiaoChang: quQiaDuanZhengShu('BIAO_QING_BAO_FAN_XIANG_ZI_CHUAN_CHANG', 2, 1, 10),
  qingXiGuanJianCi: 表情包前缀表,
  qingXiKuoHao: [
    { zuo: '[', you: ']' },
    { zuo: '【', you: '】' },
    { zuo: '(', you: ')' },
    { zuo: '（', you: '）' },
    { zuo: '<', you: '>' },
    { zuo: '［', you: '］' },
  ] as readonly { zuo: string; you: string }[],
  qingXiYuanWenZuiDaChang: 60,
} as const

export const 表情包占位 = '{duan_ming}'

export const 表情包示例 = `[${表情包标记.qianZhuiLieBiao[0]}:{duan_ming}]`

export const BiaoQingFaSongYuanYin = {
  weiMingZhong: '未命中',
  kuWeiKong: '库为空',
  yiJinYong: '已禁用',
  luoKuShiBai: '落库失败',
  daKaiGuanBi: '总开关关闭',
  zhengLunKong: '整轮无内容',
  douDiBuFa: '兜底补发',
} as const

export const BiaoQingHouXuanWenAn = {
  biaoTi: '【表情包候选】',
  daiTiShuoMing: [
    '【本轮发图判定·必答】系统已经替你挑好这轮的图；不出标记这张就白挑了，所以先答发不发，给不出"不发"的理由就必须发。',
    '要发就把 `[表情包:短名]` 原样抄进正文，放在某条消息最前面，后面接着写话也行；短名只许照抄，抄错发不出去。',
    '不发只有这几种：对方严肃求助、情绪危机、深夜倾诉、强负面（真难受、生气、崩溃），或候选都刚发过；说不出哪种就必须发。',
  ] as readonly string[],
  hangMoBan: '- {biao_qing_bao_shi_li} 情绪:{qing_xu} 场景:{chang_jing} 图:{miao_shu}',
  changJingKong: '通用',
  qingXuKong: '通用',
  miaoShuKong: '无描述',
  miaoShuZuiDaChang: quQiaDuanZhengShu('BIAO_QING_BAO_HOU_XUAN_MIAO_SHU_CHANG', 30, 8, 60),
} as const

export const BiaoQingYiZhiWenAn = '【这一轮别发表情包】这一轮就说话，不发图。'

export const BiaoQingChuanSongGuiZe: readonly string[] = [
  '系统只把能发的图筛出来摆到你面前；发哪张、在哪条消息里发你自己定，但不发是例外，得先过"不发"那几条。',
  '默认发一张；上一轮刚发过的那张别再挑，想只打小表情就写 `[表情:微信微笑]`，但小表情顶不掉这张图。',
  '接到好笑的事、对方自嘲、玩梗 → 优先好笑类；对方难过要安慰 → 先认真文字，要发只挑安慰类。',
]

export const BiaoQingFaSongShiJiWenAn = BiaoQingChuanSongGuiZe.join('\n')

export const 表情包替代规则: readonly string[] = [
  `想发图就在要发的位置写一个方括号标记，里面是「${表情包标记.qianZhuiLieBiao[0]}:短名」：放开头、放两句中间、放结尾都行，整条只发图不写字也行。`,
  '图顶掉的那层意思别再用文字说一遍，同一个地方别又写那个词又贴图；方括号里只写短名，不写动作也不写心理活动；这个标记是给系统看的，别跟人解释它，更别当文字发出去。',
]

export const 表情替代规则: readonly string[] = [
  `想打表情就在要打的位置写「${表情标记.qianZhui}:来源名称」，来源只有两种：微信、emoji。`,
  '微信表情写中文名，比如 [表情:微信微笑]、[表情:微信捂脸]、[表情:微信旺柴]（名字必须是微信自带小表情的名字）；emoji 写名字或直接写字符，比如 [表情:emoji开心]、[表情:emoji😂]。',
  '表情跟文字连在一起写，表情前后不加空格，挨着英文、数字也不加：写「OK[表情:微信OK]」「[表情:emoji👍]666」「晚安[表情:微信微笑]」，不写「OK [表情:微信OK]」「[表情:emoji👍] 666」。',
  '表情跟文字可以混在同一条里，也可以整条只发表情；连着打一串也行。表情和表情包不是一回事，别把表情包塞进文字里。',
  '什么时候会顺手打一个：说到好笑的地方、自己也没绷住的时候；对方夸你、你有点不好意思的时候；应下对方一件事的时候；想撒个娇、示个弱的时候；收尾道晚安的时候。',
  '不是每句都要带。一件事说到正经处、对方在讲难受的事、你在认真回答一个问题，这些时候就别打，光说话更像真人。',
]

export const BiaoQingMiDu = {
  jiXian: quQiaDuanZhengShu('BIAO_QING_BAO_MI_DU_JI_XIAN_X100', 12, 1, 100) / 100,
  chuangKouTiaoShu: quQiaDuanZhengShu('BIAO_QING_BAO_MI_DU_CHUANG_KOU', 12, 4, 60),
  shangCiZhuiSuZuiDuoTiao: quQiaDuanZhengShu('BIAO_QING_BAO_MI_DU_ZHUI_SU', 600, 20, 2000),
  ziLiaoBiaoQingLeiBie: 'biaoqingshu',
  manReBiaoShi: '慢热',
  moRenXiShu: 1,
  renGeXiShu: {
    neiXiang: 0.85,
    waiXiang: 1.3,
    manReGangRenShi: 0.6,
  },
  qiZhiXiShu: {
    沙雕搞怪: 1.5,
    可爱萌系: 1.35,
    热血燃系: 1.2,
    文艺清新: 1.0,
    温柔治愈: 0.95,
    通用: 1.0,
    高冷毒舌: 0.75,
    正经严肃: 0.3,
  } as Record<string, number>,
  gangFaGuoTuCheng: 0.55,
  quanZhongJiShu: 1.15,
  quanZhongBanShuaiLun: 6,
  manReGangRenShiJieDuan: ['冷淡', '疏远', '认识'] as readonly string[],
  guanXiXiShu: {
    冷淡: 0.4,
    疏远: 0.4,
    认识: 0.6,
    熟悉: 1,
    朋友: 1,
    好友: 1.2,
    暧昧: 1.5,
    心动: 1.8,
    热恋: 2,
    深爱: 2,
  },
  huHui: {
    duiFangYou: 2,
    duiFangWu: 0.5,
  },
  jianGe: {
    zuiXiao: quQiaDuanZhengShu('BIAO_QING_BAO_MI_DU_JIAN_GE_ZUI_XIAO', 3, 1, 20),
    zuiDa: quQiaDuanZhengShu('BIAO_QING_BAO_MI_DU_JIAN_GE_ZUI_DA', 500, 50, 5000),
  },
  quXiangYu: {
    偏少: 0.01,
    偏多: 0.04,
  },
} as const

export const BiaoQingYiTuWenAn = {
  biaoTi: '【表情包意图】',
  dingYi: `biao_qing_yi_tu 只是本轮的心情底色，用来筛表情包候选：系统按它筛出这一轮能发的图，发不发、发哪张、放在哪儿由写手自己定。取值：${表情运行标签.join('、')}，不想给就给 null。系统给了候选，写手就照抄其中的表情包标记，${表情包前缀表.join('、')}三种写法完全等价，别把表情写成表情包。`,
  shiJi:
    '时机：接到好笑的事/对方自嘲/玩梗给「好笑」；对方分享喜事给「庆祝」；对方难过先写认真文字、可给「安慰」；答应请求或表达喜欢给「撒娇」；对方刚发表情包回敬时按对方那张的情绪给；话题接不下去给「破冰」。给得准，系统才更容易放行。',
  weiJi: '对方严肃求助、情绪危机、深夜倾诉时不要给底色，系统也不会给候选，这种场景只许认真文字。',
  pingFan: '普通日常聊天大部分时候不用给底色；系统给候选时照抄就行，没给候选这一轮就不发。',
} as const

export const 表情风格标签: readonly string[] = ['黄脸', '祝福', '日常', '梗图']

export const 表情默认风格 = '日常'

export const 表情人设气质标签: readonly string[] = ['通用', '可爱萌系', '沙雕搞怪', '高冷毒舌', '温柔治愈', '正经严肃', '文艺清新', '热血燃系']

export const 表情通用气质 = '通用'
export const 表情圈层门槛标签: readonly string[] = ['大众', '亚文化', '深度梗']

export const 表情圈层门槛阶段: Readonly<Record<string, string>> = {
  大众: '冷淡',
  亚文化: '认识',
  深度梗: '熟悉',
}

export const 表情圈层仅大众气质 = '正经严肃'

export const 表情人设气质词库: Readonly<Record<string, readonly string[]>> = {
  可爱萌系: ['可爱','软萌','卖萌','元气','撒娇','黏人','甜','软妹','治愈','开朗','活泼','天真','粘人','天真活泼','老顽童'],
  沙雕搞怪: ['沙雕','搞怪','整活','玩笑','幽默','自黑','吐槽','戏精','贫','皮','搞笑','脑洞','抽象','爱玩','贫嘴','社牛','外向','entp','esfp','enfp','estp'],
  高冷毒舌: ['高冷','冷淡','疏离','清冷','寡言','淡漠','少言','毒舌','嘴硬','傲娇','不近人情','不耐烦','冷面','intj','istp'],
  温柔治愈: ['温柔','体贴','善解人意','会哄','善良','照顾','耐心','文静','安静','专注倾听','懂事','isfj','infj'],
  正经严肃: ['严肃','严谨','理性','克制','认真','老实','守规矩','正经','成熟','稳重','istj','estj'],
  文艺清新: ['文艺','诗意','文学','阅读','写作','敏感','感性','infp','intp'],
  热血燃系: ['热血','燃','冲劲','活力','精力','运动','干劲','entj'],
}

export const 表情用图倾向配置 = {
  pianWenZiRenSheCi: [
    '不爱发表情',
    '不爱发图',
    '不发表情包',
    '很少发表情',
    '几乎不发表情',
    '只发文字',
    '只用文字',
    '不用表情包',
  ] as readonly string[],
  aiYongTuRenSheCi: ['爱发表情', '爱发图', '爱斗图', '表情包很多', '斗图'] as readonly string[],
  pianWenZiQiZhi: ['正经严肃'] as readonly string[],
  aiYongTuQiZhi: ['沙雕搞怪', '可爱萌系', '热血燃系'] as readonly string[],
  pianWenZiJianGeBeiLv: 1.5,
  pianWenZiQuanZhongXiShu: 0.6,
} as const

export const 表情口味权重 = {
  zhuQiZhiJiaFen: 6,
  ciQiZhiJiaFen: 3,
  shiDuanChongTuFaFen: 50,
} as const

export const 表情口味提示 = {
  zhu: '按你自己的口味，你更吃{qi_zhi}这一路，挑图先看这类。',
  ci: '「{qi_zhi}」这类你也不排斥。',
  aiYongTu: '你平时就爱发表情，这轮顺手来一张也自然。',
  pianWenZi: '你平时不常发图，这张挑准，别连发。',
} as const

export const 表情关系阶段顺序: readonly string[] = [
  '冷淡',
  '疏远',
  '认识',
  '熟悉',
  '朋友',
  '好友',
  '暧昧',
  '心动',
  '热恋',
  '深爱',
]

export const 表情载体配置 = {
  nianLingFenDang: [
    { ming: '青年', nianLingShangXian: 44, yunXuFengGe: ['黄脸', '祝福', '日常', '梗图'], jianGeBeiLv: 1 },
    { ming: '中年', nianLingShangXian: 59, yunXuFengGe: ['黄脸', '祝福', '日常'], jianGeBeiLv: 1.2 },
    { ming: '长辈', nianLingShangXian: 99, yunXuFengGe: ['黄脸', '祝福', '日常'], jianGeBeiLv: 1.6 },
  ] as readonly {
    ming: string
    nianLingShangXian: number
    yunXuFengGe: readonly string[]
    jianGeBeiLv: number
  }[],
  geRenPianHao: {
    jianGeZuiXiaoBeiLv: 0.75,
    jianGeZuiDaBeiLv: 1.35,
  },
  moRenDangMing: '长辈',
  zuiDiYunXuJieDuan: '疏远',
  zuiDiYunXuHuDongCiShu: 3,
  jinYongXiaoShiQiShi: 23,
  jinYongXiaoShiJieShu: 5,
  weiJiGuanJianCi: [
    '求助',
    '帮帮我',
    '崩溃',
    '撑不住',
    '绷不住',
    '想哭',
    '很难受',
    '睡不着',
    '急诊',
    '住院',
    '去世',
    '遗书',
    '不想活',
    '活不下去',
    '没有活下去',
    '自杀',
    '轻生',
    '跳楼',
    '安眠药',
    '眼泪停不下来',
  ] as readonly string[],
  weiJiPaiChuCi: ['笑崩溃', '笑死', '笑到', '太好笑', '太逗了', '笑不活了'] as readonly string[],
  wenBenZuiDaChang: 300,
  fengGeZuiDaChang: 30,
  jieDuanZuiDaChang: 30,
} as const

export const 表情时段标签 = ['早晨', '上午', '中午', '下午', '晚上', '深夜'] as const

export type BiaoQingShiDuan = (typeof 表情时段标签)[number]

export const 表情时段关键词: Readonly<Record<string, readonly string[]>> = {
  早晨: ['早安', '早上', '早晨', '起床', '叫醒', '赖床', '没睡醒'],
  中午: ['中午', '午休', '午饭', '午间'],
  晚上: ['晚上', '傍晚', '晚饭'],
  深夜: ['深夜', '熬夜', '半夜', '凌晨', '通宵', '失眠'],
  睡前: ['睡前', '晚安', '睡了', '睡觉', '被窝', '好梦'],
}

export const 表情时段常识配置: {
  jinYong: Readonly<Record<BiaoQingShiDuan, readonly string[]>>
  panDuan: Readonly<Record<BiaoQingShiDuan, string>>
} = {
  jinYong: {
    早晨: ['中午', '晚上', '深夜', '睡前'],
    上午: ['中午', '晚上', '深夜', '睡前'],
    中午: ['早晨', '晚上', '深夜', '睡前'],
    下午: ['早晨', '中午', '晚上', '深夜', '睡前'],
    晚上: ['早晨', '中午', '深夜'],
    深夜: ['早晨', '中午', '晚上'],
  },
  panDuan: {
    早晨: '早安、起床这类正合适；写着晚安、睡了、深夜的图先别挑。',
    上午: '早安、起床这类还能用；写着晚安、睡了、深夜的图先别挑。',
    中午: '写着早安、晚安、睡了、深夜的图都别挑，中午发这些不像真人。',
    下午: '写着早安、晚安、睡了、深夜的图都别挑，这个点发这些不像真人。',
    晚上: '晚安、睡前这类可以用；写着早安、起床、中午好、深夜的图别挑。',
    深夜: '晚安、睡前、深夜这类正合适；写着早安、起床、中午好的图别挑。',
  },
}

export const 表情时段提示前缀 = '现在{shi_duan}（{xiao_shi}点），挑图先看时间：'

export const 表情三层闸配置 = {
  zhengJingShiGuanJianCi: [
    '面试',
    '笔试',
    '考试',
    '答辩',
    '论文',
    '述职',
    '汇报',
    '合同',
    '报销',
    '病历',
    '加班',
    'deadline',
    'ddl',
    '项目上线',
    '复盘会',
    '甲方',
    '领导找我',
    '老板找我',
  ] as readonly string[],
  zhengJingShiPaiChuCi: ['玩笑', '逗你', '说着玩', '玩梗', '开玩笑'] as readonly string[],
  qingSuGuanJianCi: [
    '想跟你说',
    '跟你说个事',
    '我最近',
    '心里',
    '难受',
    '委屈',
    '压力',
    '睡不着',
    '想哭',
    '烦',
    '害怕',
  ] as readonly string[],
  qiangFuMianGuanJianCi: [
    '很难受',
    '特别难受',
    '痛苦',
    '绝望',
    '想哭',
    '哭到',
    '撑不住',
    '崩溃',
    '委屈死',
    '抑郁',
    '失眠',
    '害怕',
    '焦虑',
    '烦死',
    '生气',
    '愤怒',
    '恶心',
    '我疼',
    '好疼',
    '好痛',
  ] as readonly string[],
  qiangFuMianPaiChuCi: [
    '笑死',
    '笑崩溃',
    '笑不活',
    '笑喷',
    '好笑',
    '太逗',
    '搞笑',
    '绷不住了哈哈哈',
  ] as readonly string[],
  fuMianFangXiangCi: ['难过', '低落', '负面', '悲伤', '沮丧', '压抑', '不安', '痛苦', '难受'] as readonly string[],
  qingQingNanGuoCi: ['有点难过', '不太开心', '有点委屈', '有点烦', '有点累', '心情不好', '低落'] as readonly string[],
  qiangFuMianQiangDuYuZhi: 55,
  shenYeQingSuZuiDuanWenBenChangDu: 12,
  shenYeQingSuQiangDuYuZhi: 45,
} as const

export const 表情度配置 = {
  quanZhong: {
    jieDuan: 0.35,
    siWei: 0.35,
    xingWei: 0.3,
  },
  siWeiShangXian: 100,
  xingWei: {
    jinQiTiaoShu: 4,
    qianQiTiaoShu: 4,
    changDuJiZhun: 10,
    duanHuiFuChangDu: 4,
    zhuDongCi: [
      '在吗',
      '在么',
      '早安',
      '晚安',
      '早',
      '睡了吗',
      '干嘛呢',
      '我回来了',
      '跟你说',
      '好久不见',
      '嗨',
      'hi',
      '你好',
    ] as readonly string[],
    huiBiCi: ['不想聊', '换个话题', '算了', '没什么', '随便', '不想说', '别问了', '再说吧'] as readonly string[],
    changDuQuanZhong: 0.22,
    zhuDongQuanZhong: 0.18,
    huiBiFaFen: 0.22,
    lengChangQuanZhong: 0.3,
    lengChangShangXian: 1,
    lengChangZengLiang: 0.36,
    lengChangHuiLuo: 0.18,
    lengChangBanShuaiHaoMiao: 6 * 60 * 60 * 1000,
  },
} as const

export const 表情抽签配置 = {
  gaoYiTuJiChu: 0.48,
  zhongYiTuJiChu: 0.46,
  diYiTuJiChu: 0.41,
  duJiaCheng: 0.025,
  quanZhongXiShu: {
    di: 0.45,
    gao: 0.35,
  },
} as const

export const 表情爱用图配置 = {
  zhongZiShuLiang: 6,
  zhongZiQuanZhong: 1.6,
  jiChuQuanZhong: 1,
  meiCiZengLiang: 0.35,
  quanZhongShangXian: 3,
  quanZhongXiaXian: 0.4,
  banShuaiHaoMiao: 72 * 60 * 60 * 1000,
  lianXuYiZhiXiShu: 0.6,
  aiYongTuJiaFen: 10,
  xinTuZhuRuBiLi: 0.15,
  xinTuQuanZhongShangXian: 1,
  pianHaoXiShu: {
    zuiDi: 0.75,
    zuiGao: 1.15,
    jiChu: 1.35,
    xiShu: 0.35,
  },
} as const
