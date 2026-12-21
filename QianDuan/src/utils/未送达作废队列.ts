import { baoCunShuJu, duQuShuJu } from './本地存储'
import { 前端日志 } from '@/utils/前端日志'
import { XiaoXiPeiZhi } from '@/config/消息配置'

export interface 待补打作废 {
  hui_hua_id: string
  mi_deng_jian: string
}

const CunChuJian = 'wei-song-da-zuo-fei'

function duQuLieBiao(): 待补打作废[] {
  const yuan = duQuShuJu<unknown>(CunChuJian, [])
  if (!Array.isArray(yuan)) return []
  const jieGuo: 待补打作废[] = []
  for (const xiang of yuan) {
    if (!xiang || typeof xiang !== 'object') continue
    const jiLu = xiang as Record<string, unknown>
    const huiHuaId = typeof jiLu.hui_hua_id === 'string' ? jiLu.hui_hua_id : ''
    const miDengJian = typeof jiLu.mi_deng_jian === 'string' ? jiLu.mi_deng_jian : ''
    if (!huiHuaId || !miDengJian) continue
    jieGuo.push({ hui_hua_id: huiHuaId, mi_deng_jian: miDengJian })
  }
  return jieGuo
}

function baoCun(lieBiao: 待补打作废[]): void {
  baoCunShuJu(CunChuJian, lieBiao.slice(-XiaoXiPeiZhi.weiSongDaZuoFeiDuiLieShangXian))
}

export function jiLuWeiSongDaZuoFei(huiHuaId: string, miDengJian: string): void {
  if (!huiHuaId || !miDengJian) return
  const lieBiao = duQuLieBiao().filter(
    (xiang) => !(xiang.hui_hua_id === huiHuaId && xiang.mi_deng_jian === miDengJian),
  )
  lieBiao.push({ hui_hua_id: huiHuaId, mi_deng_jian: miDengJian })
  baoCun(lieBiao)
}

export function yiChuWeiSongDaZuoFei(huiHuaId: string, miDengJian: string): void {
  baoCun(
    duQuLieBiao().filter(
      (xiang) => !(xiang.hui_hua_id === huiHuaId && xiang.mi_deng_jian === miDengJian),
    ),
  )
}

export function duQuWeiSongDaZuoFei(huiHuaId?: string | null): 待补打作废[] {
  const lieBiao = duQuLieBiao()
  if (!huiHuaId) return lieBiao
  return lieBiao.filter((xiang) => xiang.hui_hua_id === huiHuaId)
}

export interface ZuoFeiBuDaJieGuo {
  mingZhong: boolean
  yuanYin?: 'chao_chuang_kou' | 'wei_ming_zhong' | null
}

export interface ChongDaWeiSongDaZuoFeiJieGuo {
  chengGong: number
  guoQi: number
  weiMingZhong: number
  shiBai: number
}

export async function chongDaWeiSongDaZuoFei(
  buDa: (xiang: 待补打作废) => Promise<ZuoFeiBuDaJieGuo>,
  huiHuaId?: string | null,
): Promise<ChongDaWeiSongDaZuoFeiJieGuo> {
  const jieGuo: ChongDaWeiSongDaZuoFeiJieGuo = { chengGong: 0, guoQi: 0, weiMingZhong: 0, shiBai: 0 }
  for (const xiang of duQuWeiSongDaZuoFei(huiHuaId)) {
    try {
      const chaXun = await buDa(xiang)
      if (chaXun.mingZhong) {
        yiChuWeiSongDaZuoFei(xiang.hui_hua_id, xiang.mi_deng_jian)
        jieGuo.chengGong += 1
        continue
      }
      if (chaXun.yuanYin === 'chao_chuang_kou') {
        yiChuWeiSongDaZuoFei(xiang.hui_hua_id, xiang.mi_deng_jian)
        jieGuo.guoQi += 1
        continue
      }
      jieGuo.weiMingZhong += 1
      前端日志.warn('未送达作废', '补打未命中消息，保留在队列里等下次重试', {
        huiHuaId: xiang.hui_hua_id,
      })
    } catch (cuoWu) {
      jieGuo.shiBai += 1
      前端日志.warn('未送达作废', '补打失败，保留在队列里等下次重试', {
        huiHuaId: xiang.hui_hua_id,
        cuoWu: cuoWu instanceof Error ? cuoWu.message : String(cuoWu),
      })
    }
  }
  return jieGuo
}
