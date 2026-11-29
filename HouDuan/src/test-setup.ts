import { peiZhi } from './config'

process.env.AI_JING_SU_QI_YONG = 'false'
process.env.MAGPIE_MO_XING_CHI = ''
process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://127.0.0.1:9'
process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'

export function shiFouYunXuZhenShiWaiHu(): boolean {
  return process.env.XU_KE_ZHEN_SHI_WAI_HU === 'true'
}

if (process.env.VITEST === 'true' && !shiFouYunXuZhenShiWaiHu()) {
  const 禁用真实库 = process.env.JIN_YONG_ZHEN_SHI_KU === 'true'
  if (!禁用真实库) {
    const 测试数据库 = (process.env.TEST_DATABASE_URL ?? '').trim()
    if (测试数据库) peiZhi.shuJuKuLianJie = 测试数据库
  } else {
    peiZhi.shuJuKuLianJie = 'postgresql://test@127.0.0.1:1/test'
  }
  peiZhi.moRenMoXing.基础地址 = 'http://127.0.0.1:9'
  const 测试名额 = Number(process.env.TI_YAN_BAN_CE_SHI_MING_E || '1000000')
  const 取整名额 = Number.isFinite(测试名额) ? Math.floor(测试名额) : 1000000
  if (取整名额 > peiZhi.tiYanBan.zuiDaYongHuShu) {
    peiZhi.tiYanBan.zuiDaYongHuShu = 取整名额
  }
}
