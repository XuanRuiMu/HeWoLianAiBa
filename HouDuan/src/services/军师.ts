import { JunShiPeiZhi, JunShiPeiZhiMoRen } from '../config/军师配置'
import { AI配置 } from '../config/AI配置'
import { huoQuFanYi } from '../config/translations'
import { huoQuWanZhengHaoGanDu } from './好感度'
import { 取消息列表, 取角色所有者, type 消息信息 } from './消息'
import { shiTuWenHunPaiKuai, type 消息块 } from './消息内容块'
import { buQiWenJianTiQuWenBen } from './文档文本提取'
import { shengChengJunShiZhiDao } from './军师求助'
import { 数据库 } from '../数据库'
import { 整理军师输入 } from './军师输入'
import {
  jianChaJunShiChongFu,
  baoCunJunShiHaXi,
  baoCunJunShiJiLu,
  huoQuJunShiJiLuLieBiao,
  sheZhiJunShiZhiDaoZhuangTai,
  huoQuJunShiZhiDaoZhuangTai,
  shanChuJunShiZhiDaoZhuangTai,
  type 军师记录项,
  type JunShiJiLuLiaoTianXiaoXi,
  type JunShiZhiDaoZhuangTaiXinXi,
} from './军师缓存'
import { debug日志, jiLuJunShiQiuZhu } from '../utils/debug日志'
import { 构建军师可见性, type 角色可见性来源 } from './分析可见性'
import { 抹去分段的证据段编号, 抹去证据段编号 } from '../utils/证据段编号过滤'
import type { HaoGanDuXinXi, JunShiZhiDaoFenDuan } from '../types'

export interface JunShiLieBiaoXiangYing {
  junShiLieBiao: {
    id: string
    mingCheng: string
    fuBiaoTi: string
    biaoQian: string
    miaoShu: string
    touXiang: string
  }[]
}

export interface JunShiZhiDaoCanShu {
  yong_hu_id: string
  jiao_se_id: string
  jun_shi_id?: string
}

export interface JunShiZhiDaoJieGuo {
  junShi: {
    id: string
    mingCheng: string
    fuBiaoTi: string
    biaoQian: string
    miaoShu: string
    touXiang: string
  }
  zhiDaoNeiRong: string
  zhiDaoFenDuan: JunShiZhiDaoFenDuan | null
  shiJian: string
}

export interface 军师记录项Ying {
  jiLuLieBiao: 军师记录项[]
}

const CheHuiYuanWenQianZhui = huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')

interface QianDuan军师记录项 {
  jian_yi: string
  jian_yi_fen_duan: JunShiZhiDaoFenDuan | null
  shi_jian: string
  jiao_se_id: string
  jiao_se_ming_zi: string
  jun_shi_id: string
  jun_shi_ming_chen: string
  jun_shi_tou_xiang: string
  dui_hua_zhai_yao: string
  liao_tian_ji_lu: {
    jiao_se: string
    nei_rong: string
    shi_jian: string
    yi_che_hui: boolean
    che_hui_shi_jian?: string | null
  }[]
}

export interface QianDuan军师记录项Ying {
  jiLuLieBiao: QianDuan军师记录项[]
}

export async function huoQuJunShiLieBiao(): Promise<JunShiLieBiaoXiangYing> {
  return {
    junShiLieBiao: Object.values(JunShiPeiZhi).map((peiZhi) => ({
      id: peiZhi.id,
      mingCheng: peiZhi.mingCheng,
      fuBiaoTi: peiZhi.fuBiaoTi,
      biaoQian: peiZhi.biaoQian,
      miaoShu: peiZhi.miaoShu,
      touXiang: peiZhi.touXiang,
    })),
  }
}

export async function huoQuJunShiJiLu(
  yong_hu_id: string,
  jiao_se_id: string,
): Promise<QianDuan军师记录项Ying> {
  const jiLuLieBiao = await huoQuJunShiJiLuLieBiao(yong_hu_id, jiao_se_id)
  const qianDuanLieBiao: QianDuan军师记录项[] = jiLuLieBiao.map((ji_lu) => ({
    jian_yi: ji_lu.jian_yi,
    jian_yi_fen_duan: ji_lu.jian_yi_fen_duan ?? null,
    shi_jian: ji_lu.shi_jian,
    jiao_se_id: ji_lu.jiao_se_id,
    jiao_se_ming_zi: ji_lu.jiao_se_ming_zi,
    jun_shi_id: ji_lu.jun_shi_id,
    jun_shi_ming_chen: ji_lu.jun_shi_ming_chen,
    jun_shi_tou_xiang: ji_lu.jun_shi_tou_xiang,
    dui_hua_zhai_yao: ji_lu.dui_hua_zhai_yao,
    liao_tian_ji_lu: (ji_lu.liao_tian_ji_lu ?? []).map((xiaoXi) => ({
      jiao_se: xiaoXi.jiao_se,
      nei_rong: xiaoXi.nei_rong,
      shi_jian: xiaoXi.shi_jian,
      yi_che_hui: Boolean(xiaoXi.yi_che_hui),
      che_hui_shi_jian: xiaoXi.che_hui_shi_jian ?? null,
    })),
  }))
  return { jiLuLieBiao: qianDuanLieBiao.map(清理军师记录撤回) }
}

export function qingLiJunShiYuanWen(nei_rong: string): string {
  return nei_rong.split('\n').filter((hang) => !hang.includes(CheHuiYuanWenQianZhui)).join('\n').trim()
}

export function 清理军师记录撤回(ji_lu: QianDuan军师记录项): QianDuan军师记录项 {
  return {
    ...ji_lu,
    jian_yi: 抹去证据段编号(ji_lu.jian_yi),
    jian_yi_fen_duan: ji_lu.jian_yi_fen_duan
      ? 抹去分段的证据段编号(ji_lu.jian_yi_fen_duan)
      : null,
    dui_hua_zhai_yao: qingLiJunShiYuanWen(ji_lu.dui_hua_zhai_yao),
    liao_tian_ji_lu: ji_lu.liao_tian_ji_lu.map((xiaoXi) => ({
      ...xiaoXi,
      nei_rong: xiaoXi.yi_che_hui
        ? huoQuFanYi('liaoTian', 'duiFangCheHuiLeYiTiaoXiaoXi')
        : qingLiJunShiYuanWen(xiaoXi.nei_rong),
    })),
  }
}

export async function qingQiuJunShiZhiDao(
  canShu: JunShiZhiDaoCanShu,
): Promise<{ cheng_gong: boolean; jie_guo?: JunShiZhiDaoJieGuo; cuo_wu_ma?: string; ti_shi?: string; zhuang_tai_ma?: number }> {
  const junShiPeiZhi = JunShiPeiZhi[canShu.jun_shi_id || ''] || JunShiPeiZhiMoRen

  const jiaoSeSuoYouZhe = await 取角色所有者(canShu.jiao_se_id)
  if (!jiaoSeSuoYouZhe) {
    jiLuJunShiQiuZhu(canShu.yong_hu_id, canShu.jiao_se_id, false, 'JIAO_SE_BU_CUN_ZAI')
    return { cheng_gong: false, cuo_wu_ma: 'JIAO_SE_BU_CUN_ZAI', ti_shi: huoQuFanYi('junShi', 'jiaoSeBuCunZai'), zhuang_tai_ma: 404 }
  }
  if (jiaoSeSuoYouZhe.yong_hu_id !== canShu.yong_hu_id) {
    jiLuJunShiQiuZhu(canShu.yong_hu_id, canShu.jiao_se_id, false, 'WU_QUAN_XIAN')
    return { cheng_gong: false, cuo_wu_ma: 'WU_QUAN_XIAN', ti_shi: huoQuFanYi('junShi', 'wuQuanXian'), zhuang_tai_ma: 403 }
  }

  const xianYouZhuangTai = await huoQuJunShiZhiDaoZhuangTai(canShu.yong_hu_id, canShu.jiao_se_id)
  if (xianYouZhuangTai && xianYouZhuangTai.zhuang_tai === 'zhi_dao_zhong') {
    jiLuJunShiQiuZhu(canShu.yong_hu_id, canShu.jiao_se_id, false, 'JUN_SHI_ZAI_ZHI_DAO_ZHONG')
    return {
      cheng_gong: false,
      cuo_wu_ma: 'JUN_SHI_ZAI_ZHI_DAO_ZHONG',
      ti_shi: huoQuFanYi('junShi', 'zhiDaoZhong'),
      zhuang_tai_ma: 409,
    }
  }

  const jiaoSeXinXiJieGuo = await 数据库.query(
    `SELECT "微信昵称", "名字", "是否渣型", "MBTI", "随机性格", "对局模式" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
    [canShu.jiao_se_id],
  )
  const jiaoSeXinXi = jiaoSeXinXiJieGuo.rows[0] as {
    微信昵称?: string
    名字?: string
    是否渣型?: boolean
    MBTI?: string
    随机性格?: boolean
    对局模式?: string
  } | undefined
  const jiaoSeMing = String(jiaoSeXinXi?.微信昵称 ?? jiaoSeXinXi?.名字 ?? '').trim()
  const 可见性来源: 角色可见性来源 = {
    是否渣型: jiaoSeXinXi?.是否渣型 === true,
    性格: jiaoSeXinXi?.MBTI ? String(jiaoSeXinXi.MBTI) : '',
    随机性格: jiaoSeXinXi?.随机性格 === true,
    对局模式: jiaoSeXinXi?.对局模式 ? String(jiaoSeXinXi.对局模式) : '',
  }

  const xiaoXiJieGuo = await 取消息列表({
    yong_hu_id: canShu.yong_hu_id,
    jiao_se_id: canShu.jiao_se_id,
    ye_ma: 1,
    mei_ye_tiao_shu: AI配置.prompt.junShiLiShiXiaoXiShuLiang,
  })

  const youXiaoXiaoXi = xiaoXiJieGuo.lie_biao
    .filter((xiaoXi) => xiaoXi.fa_song_zhe_lei_xing !== 'xitong')
    .reverse()

  const 军师输入 = 整理军师输入(youXiaoXiaoXi)

  if (!军师输入.可分析) {
    jiLuJunShiQiuZhu(canShu.yong_hu_id, canShu.jiao_se_id, false, 'WU_LIAO_TIAN_JI_LU')
    return {
      cheng_gong: false,
      cuo_wu_ma: 'WU_LIAO_TIAN_JI_LU',
      ti_shi: huoQuFanYi('junShi', 'wuLiaoTianJiLu'),
      zhuang_tai_ma: 400,
    }
  }

  const duiHuaLiShi = await buQiWenJianTiQuWenBen(
    zhuanHuanXiaoXiDaoDuiHuaLiShi(youXiaoXiaoXi, jiaoSeMing),
  )
  const haXi = 军师输入.指纹

  const shiChongFu = await jianChaJunShiChongFu(canShu.yong_hu_id, canShu.jiao_se_id, haXi)
  if (shiChongFu) {
    jiLuJunShiQiuZhu(canShu.yong_hu_id, canShu.jiao_se_id, false, 'JUN_SHI_CHONG_FU')
    return { cheng_gong: false, cuo_wu_ma: 'JUN_SHI_CHONG_FU', ti_shi: huoQuFanYi('junShi', 'junShiChongFu'), zhuang_tai_ma: 409 }
  }

  const kaiShiShiJian = new Date().toISOString()
  const chuShiZhuangTai: JunShiZhiDaoZhuangTaiXinXi = {
    zhuang_tai: 'zhi_dao_zhong',
    jun_shi_id: junShiPeiZhi.id,
    kai_shi_shi_jian: kaiShiShiJian,
    you_liao_tian_ji_lu: true,
  }
  await sheZhiJunShiZhiDaoZhuangTai(canShu.yong_hu_id, canShu.jiao_se_id, chuShiZhuangTai)

  try {
    const haoGanDu = await huoQuHaoGanDu(canShu.yong_hu_id, canShu.jiao_se_id)

    const zhiDaoJieGuo = await shengChengJunShiZhiDao(
      {
        yong_hu_id: canShu.yong_hu_id,
        jiao_se_id: canShu.jiao_se_id,
        jiao_se_ming: '',
        dui_hua_li_shi: duiHuaLiShi,
        hao_gan_du: haoGanDu,
        fu_pan_tiao_mu: [],
        ke_jian_xing: 构建军师可见性(可见性来源, haoGanDu),
        jun_shi_pei_zhi: {
          id: junShiPeiZhi.id,
          mingCheng: junShiPeiZhi.mingCheng,
          xiTongTiShi: junShiPeiZhi.xiTongTiShi,
        },
      },
    )

    const shiJian = new Date().toISOString()
    const jiLu: 军师记录项 = {
      jian_yi: zhiDaoJieGuo.zhi_dao_zheng_duan,
      jian_yi_fen_duan: zhiDaoJieGuo.zhi_dao_fen_duan,
      shi_jian: shiJian,
      jiao_se_id: canShu.jiao_se_id,
      jiao_se_ming_zi: jiaoSeMing,
      jun_shi_id: junShiPeiZhi.id,
      jun_shi_ming_chen: junShiPeiZhi.mingCheng,
      jun_shi_tou_xiang: junShiPeiZhi.touXiang,
      dui_hua_zhai_yao: shengChengDuiHuaZhaiYaoDaiCheHui(youXiaoXiaoXi),
      liao_tian_ji_lu: zhuanHuanLiaoTianJiLu(youXiaoXiaoXi, jiaoSeMing),
      hou_tai_shu_ju: {
        hao_gan_du: {
          zong_fen: haoGanDu.zong_fen,
          xin_ren_du: haoGanDu.xin_ren_du,
          qin_mi_du: haoGanDu.qin_mi_du,
          qu_wei_du: haoGanDu.qu_wei_du,
          guan_huai_du: haoGanDu.guan_huai_du,
          guan_xi_jie_duan: haoGanDu.guan_xi_jie_duan,
        },
        fu_pan_tiao_mu: [],
      },
    }

    await Promise.all([
      baoCunJunShiHaXi(canShu.yong_hu_id, canShu.jiao_se_id, haXi),
      baoCunJunShiJiLu(canShu.yong_hu_id, canShu.jiao_se_id, jiLu),
    ])

    const jieGuo: JunShiZhiDaoJieGuo = {
      junShi: {
        id: junShiPeiZhi.id,
        mingCheng: junShiPeiZhi.mingCheng,
        fuBiaoTi: junShiPeiZhi.fuBiaoTi,
        biaoQian: junShiPeiZhi.biaoQian,
        miaoShu: junShiPeiZhi.miaoShu,
        touXiang: junShiPeiZhi.touXiang,
      },
      zhiDaoNeiRong: zhiDaoJieGuo.zhi_dao_zheng_duan,
      zhiDaoFenDuan: zhiDaoJieGuo.zhi_dao_fen_duan,
      shiJian,
    }

    const wanChengZhuangTai: JunShiZhiDaoZhuangTaiXinXi = {
      zhuang_tai: 'yi_wan_cheng',
      jun_shi_id: junShiPeiZhi.id,
      kai_shi_shi_jian: kaiShiShiJian,
      jie_guo: jieGuo,
      you_liao_tian_ji_lu: true,
    }
    await sheZhiJunShiZhiDaoZhuangTai(canShu.yong_hu_id, canShu.jiao_se_id, wanChengZhuangTai)

    jiLuJunShiQiuZhu(canShu.yong_hu_id, canShu.jiao_se_id, true)

    return { cheng_gong: true, jie_guo: jieGuo }
  } catch (cuoWu) {
    await shanChuJunShiZhiDaoZhuangTai(canShu.yong_hu_id, canShu.jiao_se_id)
    jiLuJunShiQiuZhu(canShu.yong_hu_id, canShu.jiao_se_id, false, 'XI_TONG_YI_CHANG')
    debug日志.error('军师指导', '请求军师指导异常', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'XI_TONG_YI_CHANG',
      ti_shi: huoQuFanYi('junShi', 'shengChengShiBai'),
      zhuang_tai_ma: 500,
    }
  }
}

function 清洗指导快照(
  zhuangTai: JunShiZhiDaoZhuangTaiXinXi | null,
): JunShiZhiDaoZhuangTaiXinXi | null {
  if (!zhuangTai?.jie_guo) return zhuangTai
  return {
    ...zhuangTai,
    jie_guo: {
      ...zhuangTai.jie_guo,
      zhiDaoNeiRong: 抹去证据段编号(zhuangTai.jie_guo.zhiDaoNeiRong),
      zhiDaoFenDuan: zhuangTai.jie_guo.zhiDaoFenDuan
        ? 抹去分段的证据段编号(zhuangTai.jie_guo.zhiDaoFenDuan)
        : zhuangTai.jie_guo.zhiDaoFenDuan,
    },
  }
}

export async function huoQuJunShiZhiDaoZhuangTaiXinXi(
  yong_hu_id: string,
  jiao_se_id: string,
): Promise<{
  zhuang_tai: JunShiZhiDaoZhuangTaiXinXi | null
  ke_zai_ci_zhi_dao: boolean
  you_liao_tian_ji_lu: boolean
}> {
  const zhuangTai = 清洗指导快照(await huoQuJunShiZhiDaoZhuangTai(yong_hu_id, jiao_se_id))

  if (zhuangTai?.zhuang_tai === 'zhi_dao_zhong') {
    return { zhuang_tai: zhuangTai, ke_zai_ci_zhi_dao: false, you_liao_tian_ji_lu: true }
  }

  if (zhuangTai?.zhuang_tai === 'yi_wan_cheng') {
    return { zhuang_tai: zhuangTai, ke_zai_ci_zhi_dao: false, you_liao_tian_ji_lu: true }
  }

  const xiaoXiJieGuo = await 取消息列表({
    yong_hu_id,
    jiao_se_id,
    ye_ma: 1,
    mei_ye_tiao_shu: AI配置.prompt.junShiLiShiXiaoXiShuLiang,
  })
  const dangQianLieBiao = xiaoXiJieGuo.lie_biao.reverse()
  const 当前输入 = 整理军师输入(dangQianLieBiao)
  const dangQianHaXi = 当前输入.指纹
  const shiChongFu = 当前输入.可分析 ? await jianChaJunShiChongFu(yong_hu_id, jiao_se_id, dangQianHaXi) : false

  return {
    zhuang_tai: zhuangTai,
    ke_zai_ci_zhi_dao: !shiChongFu,
    you_liao_tian_ji_lu: 当前输入.可分析,
  }
}

async function huoQuHaoGanDu(
  yong_hu_id: string,
  jiao_se_id: string,
): Promise<HaoGanDuXinXi> {
  const wanZhengHaoGanDu = await huoQuWanZhengHaoGanDu(yong_hu_id, jiao_se_id)
  if (wanZhengHaoGanDu) {
    return {
      xin_ren_du: wanZhengHaoGanDu.xin_ren_du,
      qin_mi_du: wanZhengHaoGanDu.qin_mi_du,
      qu_wei_du: wanZhengHaoGanDu.qu_wei_du,
      guan_huai_du: wanZhengHaoGanDu.guan_huai_du,
      zong_fen: wanZhengHaoGanDu.zong_fen,
      guan_xi_jie_duan: wanZhengHaoGanDu.guan_xi_jie_duan,
    }
  }
  return {
    xin_ren_du: 0,
    qin_mi_du: 0,
    qu_wei_du: 0,
    guan_huai_du: 0,
    zong_fen: 0,
    guan_xi_jie_duan: '冷淡',
  }
}

function zhuanHuanXiaoXiDaoDuiHuaLiShi(
  xiaoXiLieBiao: {
    id: string
    fa_song_zhe_lei_xing: 'yonghu' | 'jiaose' | 'xitong'
    fa_song_zhe_ming?: string
    nei_rong: string
    shi_jian_chuo: number
    yi_che_hui?: boolean
    mei_ti_lei_bie?: string | null
    mei_ti_shi_chang_hao_miao?: number | null
    mei_ti_yuan_shi_wen_jian_ming?: string | null
    mei_ti_id?: string | null
    nei_rong_kuai?: 消息块[]
    bei_yong_xiao_xi_id?: string | null
    neiRongYuanWen?: string | null
  }[],
  jiaoSeWeiXinMing: string,
) {
  return xiaoXiLieBiao.map((xiaoXi) => ({
    id: xiaoXi.id,
    fa_song_zhe_lei_xing: xiaoXi.fa_song_zhe_lei_xing,
    fa_song_zhe_ming:
      xiaoXi.fa_song_zhe_lei_xing === 'jiaose'
        ? jiaoSeWeiXinMing
        : xiaoXi.fa_song_zhe_ming || '用户',
    nei_rong: xiaoXi.nei_rong,
    shi_jian: geShiHuaShiJian(xiaoXi.shi_jian_chuo),
    yi_che_hui: xiaoXi.yi_che_hui,
    meiTiLeiBie: xiaoXi.mei_ti_lei_bie || undefined,
    tuWenHunPai: shiTuWenHunPaiKuai(xiaoXi.nei_rong_kuai),
    meiTiShiChangHaoMiao: xiaoXi.mei_ti_shi_chang_hao_miao ?? null,
    yuanShiWenJianMing: xiaoXi.mei_ti_yuan_shi_wen_jian_ming || undefined,
    meiTiId: xiaoXi.mei_ti_id || undefined,
    beiYongXiaoXiId: xiaoXi.bei_yong_xiao_xi_id ?? null,
    neiRongYuanWen: xiaoXi.neiRongYuanWen ?? null,
  }))
}

function zhuanHuanLiaoTianJiLu(
  xiaoXiLieBiao: {
    fa_song_zhe_lei_xing: 'yonghu' | 'jiaose' | 'xitong'
    nei_rong: string
    shi_jian_chuo: number
    yi_che_hui?: boolean
    che_hui_shi_jian?: string | null
  }[],
  jiaoSeWeiXinMing: string,
): JunShiJiLuLiaoTianXiaoXi[] {
  return xiaoXiLieBiao.map((xiaoXi) => ({
    jiao_se: xiaoXi.fa_song_zhe_lei_xing === 'jiaose' ? jiaoSeWeiXinMing : '用户',
    nei_rong: xiaoXi.nei_rong,
    shi_jian: geShiHuaShiJian(xiaoXi.shi_jian_chuo),
    yi_che_hui: Boolean(xiaoXi.yi_che_hui),
    che_hui_shi_jian: xiaoXi.che_hui_shi_jian || null,
  }))
}

function shengChengDuiHuaZhaiYao(
  duiHuaLiShi: { fa_song_zhe_ming: string; nei_rong: string }[],
): string {
  if (duiHuaLiShi.length === 0) return ''
  const zuiJin = duiHuaLiShi.slice(-3)
  return zuiJin.map((xiaoXi) => `${xiaoXi.fa_song_zhe_ming}: ${xiaoXi.nei_rong}`).join(' | ')
}

function daiCheHuiYuanWenXiang(xiaoXi: 消息信息): string | null {
  if (xiaoXi.yi_che_hui !== true) return null
  const faSongZhe = xiaoXi.fa_song_zhe_lei_xing === 'jiaose' ? '对方' : '用户'
  return `${faSongZhe}: ${xiaoXi.nei_rong || huoQuFanYi('liaoTian', 'duiFangCheHuiLeYiTiaoXiaoXi')}`
}

function shengChengDuiHuaZhaiYaoDaiCheHui(xiaoXiLieBiao: 消息信息[]): string {
  const jiChu = shengChengDuiHuaZhaiYao(
    xiaoXiLieBiao.map((xiaoXi) => ({
      fa_song_zhe_ming: xiaoXi.fa_song_zhe_lei_xing === 'jiaose' ? '对方' : '用户',
      nei_rong: xiaoXi.nei_rong,
    })),
  )
  const cheHuiHang = xiaoXiLieBiao
    .map(daiCheHuiYuanWenXiang)
    .filter((xiang): xiang is string => xiang !== null)
  if (cheHuiHang.length === 0) return jiChu
  return [...cheHuiHang, jiChu].filter(Boolean).join(' | ')
}

function geShiHuaShiJian(shi_jian_chuo: number): string {
  const shi_jian = new Date(shi_jian_chuo)
  const xiao_shi = String(shi_jian.getHours()).padStart(2, '0')
  const fen_zhong = String(shi_jian.getMinutes()).padStart(2, '0')
  return `${xiao_shi}:${fen_zhong}`
}
