import { shallowRef } from 'vue'
import { 前端日志 } from '@/utils/前端日志'
import type { RouteLocationNormalized } from 'vue-router'
import { chuFaCuoWuShangBao } from '@/utils/错误上报'
import { 免全局过渡 } from './过渡策略'

export const GuoDuPuMoHaoMiao = 520
export const GuoDuPuMoYaSuHaoMiao = 150
export const GuoDuGaiYanShangXianHaoMiao = 600
export const GuoDuDanChuHaoMiao = 320
export const GuoDuDanChuShouWeiHaoMiao = 80
export const GuoDuMoDianYanChiHaoMiao = 400
export const GuoDuMoDianZhouQiHaoMiao = 1200
export const GuoDuJiuXuYingDouDiHaoMiao = 10000
export const GuoDuZiTiShangXianHaoMiao = 1500
export const GuoDuTuPianShangXianHaoMiao = 2500
export const GuoDuXinJieDianShangXianHaoMiao = 4000
export const GuoDuYuQuShangXianHaoMiao = 2500

type YuQuRenWu = (to: RouteLocationNormalized) => unknown


export interface YuJiaZaiPeiZhi {
  renWu: YuQuRenWu[]
  zuJian?: () => Promise<unknown>
}

type GuoDuJieDuan = 'guanBi' | 'puMo' | 'yiGaiYan' | 'danChu'

export interface GuoDuZhuangTai {
  jieDuan: GuoDuJieDuan
  banBen: number
  puMoQiDian: number
  puMoJinRu: number
  puMoShiChang: number
  gaiYanQiDian: number
  danChuQiDian: number
  danChuShiChang: number
  jiuXu: boolean
  moDian: boolean
}

type 定时器 = ReturnType<typeof setTimeout>

let guoDuBanBen = 0
let luYouPiCi = 0
let 本批起点时刻 = 0
let 路由批 = 0
let 放行批 = -1

let 铺墨定时: 定时器 | null = null
let 盖严上限定时: 定时器 | null = null
let 淡出定时: 定时器 | null = null
let 墨点定时: 定时器 | null = null
let 兜底定时: 定时器 | null = null
const 预取超时定时表 = new Map<number, 定时器>()
const 盖严等待者: Array<() => void> = []
const 就绪等待者: Array<() => void> = []
const 放行等待者: Array<() => void> = []

const 夹 = (值: number): number => Math.min(1, Math.max(0, 值))

function 关闭态(): GuoDuZhuangTai {
  return {
    jieDuan: 'guanBi',
    banBen: guoDuBanBen,
    puMoQiDian: 0,
    puMoJinRu: 0,
    puMoShiChang: 0,
    gaiYanQiDian: 0,
    danChuQiDian: 0,
    danChuShiChang: 0,
    jiuXu: false,
    moDian: false,
  }
}

export const guoDuZhuangTai = shallowRef<GuoDuZhuangTai>(关闭态())

export function 取铺墨进度(状: GuoDuZhuangTai = guoDuZhuangTai.value, 现在 = Date.now()): number {
  if (状.jieDuan === 'yiGaiYan' || 状.jieDuan === 'danChu') return 1
  if (状.jieDuan !== 'puMo' || !(状.puMoShiChang > 0)) return 0
  const 段 = 夹((现在 - 状.puMoQiDian) / 状.puMoShiChang)
  return 夹(状.puMoJinRu + (1 - 状.puMoJinRu) * 段)
}

export function 取淡出进度(
  状: GuoDuZhuangTai = guoDuZhuangTai.value,
  现在 = Date.now(),
): number | null {
  if (状.jieDuan !== 'danChu' || !(状.danChuShiChang > 0)) return null
  return 夹((现在 - 状.danChuQiDian) / 状.danChuShiChang)
}

export function 取过渡批起点(): number {
  return 本批起点时刻
}

export function 取路由过渡批(): number {
  return 路由批
}

function 记过渡警告(点: string): void {
  前端日志.warn('过渡预取', '就绪点上报', 点)
}

function 上报了结(点: string, 附: Record<string, unknown> = {}): void {
  chuFaCuoWuShangBao({
    leiBie: 'ziYuan',
    cuoWu: new Error(点),
    shiJianChuo: Date.now(),
    fuJia: { laiYuan: 'guoDuJiuXu', ...附 },
  })
}

function 清定时(句柄: 定时器 | null): null {
  if (句柄 !== null) clearTimeout(句柄)
  return null
}

function 清全部定时(): void {
  铺墨定时 = 清定时(铺墨定时)
  盖严上限定时 = 清定时(盖严上限定时)
  淡出定时 = 清定时(淡出定时)
  墨点定时 = 清定时(墨点定时)
  兜底定时 = 清定时(兜底定时)
  清预取超时(0)
}

function 清预取超时(banBen: number): void {
  for (const [批, 句柄] of Array.from(预取超时定时表)) {
    if (banBen !== 0 && 批 !== banBen) continue
    clearTimeout(句柄)
    预取超时定时表.delete(批)
  }
}

function 唤醒(列: Array<() => void>): void {
  const 本列 = 列.splice(0, 列.length)
  for (const jieJue of 本列) jieJue()
}

function 安排铺墨结束(banBen: number): void {
  铺墨定时 = 清定时(铺墨定时)
  const 状 = guoDuZhuangTai.value
  const 剩余 = Math.max(0, 状.puMoQiDian + 状.puMoShiChang - Date.now())
  铺墨定时 = setTimeout(() => {
    铺墨定时 = null
    进入盖严(banBen)
  }, 剩余)
}

function 进入盖严(banBen: number): void {
  const 状 = guoDuZhuangTai.value
  if (状.banBen !== banBen || 状.jieDuan !== 'puMo') return
  铺墨定时 = 清定时(铺墨定时)
  盖严上限定时 = 清定时(盖严上限定时)
  guoDuZhuangTai.value = { ...状, jieDuan: 'yiGaiYan', gaiYanQiDian: Date.now() }
  唤醒(盖严等待者)
  const 当 = guoDuZhuangTai.value
  if (当.jiuXu) return
  墨点定时 = setTimeout(() => {
    墨点定时 = null
    const 此刻 = guoDuZhuangTai.value
    if (此刻.banBen !== banBen || 此刻.jieDuan !== 'yiGaiYan' || 此刻.jiuXu) return
    guoDuZhuangTai.value = { ...此刻, moDian: true }
  }, GuoDuMoDianYanChiHaoMiao)
  兜底定时 = setTimeout(() => {
    兜底定时 = null
    兜底就绪(banBen)
  }, GuoDuJiuXuYingDouDiHaoMiao)
}

function 兜底就绪(banBen: number): void {
  const 状 = guoDuZhuangTai.value
  if (状.banBen !== banBen || 状.jieDuan === 'guanBi' || 状.jiuXu) return
  记过渡警告('目标页就绪超过硬兜底，按了结放行')
  上报了结('guoDuJiuXuYingDouDi')
  shangBaoJiuXu(banBen)
}

function 压缩铺墨(banBen: number): void {
  const 状 = guoDuZhuangTai.value
  if (状.jieDuan !== 'puMo') return
  const 现在 = Date.now()
  const 进 = 取铺墨进度(状, 现在)
  if (进 >= 1) {
    进入盖严(banBen)
    return
  }
  const 剩余 = Math.max(0, 状.puMoQiDian + 状.puMoShiChang - 现在)
  const 新长 = Math.max(1, Math.min(剩余, GuoDuPuMoYaSuHaoMiao))
  guoDuZhuangTai.value = { ...状, puMoJinRu: 进, puMoQiDian: 现在, puMoShiChang: 新长 }
  安排铺墨结束(banBen)
}

function 等待盖严(banBen: number): Promise<void> {
  const 状 = guoDuZhuangTai.value
  if (状.banBen !== banBen || 状.jieDuan !== 'puMo') return Promise.resolve()
  return new Promise<void>((jieJue) => {
    盖严等待者.push(jieJue)
    盖严上限定时 = 清定时(盖严上限定时)
    盖严上限定时 = setTimeout(() => {
      盖严上限定时 = null
      进入盖严(banBen)
    }, Math.max(0, 状.puMoQiDian + GuoDuGaiYanShangXianHaoMiao - Date.now()))
  })
}

function 等待放行(banBen: number): Promise<void> {
  const 状 = guoDuZhuangTai.value
  if (状.jieDuan === 'guanBi' || 状.banBen !== banBen) return Promise.resolve()
  if (放行批 === banBen) return Promise.resolve()
  return new Promise<void>((jieJue) => {
    放行等待者.push(jieJue)
  })
}

function 等待就绪(banBen: number): Promise<void> {
  const 状 = guoDuZhuangTai.value
  if (状.jieDuan === 'guanBi' || 状.banBen !== banBen || 状.jiuXu) return Promise.resolve()
  return new Promise<void>((jieJue) => {
    就绪等待者.push(jieJue)
  })
}

function 放行(banBen: number): void {
  if (放行批 === banBen) return
  放行批 = banBen
  唤醒(放行等待者)
}

export function shangBaoJiuXu(banBen: number): void {
  const 状 = guoDuZhuangTai.value
  if (状.banBen !== banBen || 状.jieDuan === 'guanBi' || 状.jiuXu) return
  guoDuZhuangTai.value = { ...状, jiuXu: true }
  墨点定时 = 清定时(墨点定时)
  兜底定时 = 清定时(兜底定时)
  唤醒(就绪等待者)
  if (状.jieDuan === 'puMo') 压缩铺墨(banBen)
}

async function 等待就绪并淡出(banBen: number): Promise<void> {
  await 等待盖严(banBen)
  await 等待放行(banBen)
  await 等待就绪(banBen)
  const 状 = guoDuZhuangTai.value
  if (状.banBen !== banBen || 状.jieDuan !== 'yiGaiYan') return
  const 起点 = Date.now()
  铺墨定时 = 清定时(铺墨定时)
  墨点定时 = 清定时(墨点定时)
  兜底定时 = 清定时(兜底定时)
  guoDuZhuangTai.value = {
    ...状,
    jieDuan: 'danChu',
    danChuQiDian: 起点,
    danChuShiChang: GuoDuDanChuHaoMiao,
  }
  淡出定时 = setTimeout(() => {
    淡出定时 = null
    jieShuGuoDu(banBen)
  }, GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
}

export function 结束淡出(banBen: number): void {
  const 状 = guoDuZhuangTai.value
  if (状.banBen !== banBen || 状.jieDuan !== 'danChu') return
  淡出定时 = 清定时(淡出定时)
  jieShuGuoDu(banBen)
}

function 开启过渡(铺墨毫秒: number): number {
  const 旧 = guoDuZhuangTai.value
  if (旧.jieDuan !== 'guanBi') jieShuGuoDu(旧.banBen)
  const banBen = ++guoDuBanBen
  清全部定时()
  本批起点时刻 = Date.now()
  路由批 = 0
  放行批 = -1
  guoDuZhuangTai.value = {
    jieDuan: 'puMo',
    banBen,
    puMoQiDian: 本批起点时刻,
    puMoJinRu: 0,
    puMoShiChang: Math.max(1, 铺墨毫秒),
    gaiYanQiDian: 0,
    danChuQiDian: 0,
    danChuShiChang: 0,
    jiuXu: false,
    moDian: false,
  }
  安排铺墨结束(banBen)
  void 等待就绪并淡出(banBen)
  return banBen
}

export function jieShuGuoDu(banBen: number): void {
  if (guoDuZhuangTai.value.banBen !== banBen) return
  清全部定时()
  本批起点时刻 = 0
  路由批 = 0
  放行批 = -1
  guoDuZhuangTai.value = 关闭态()
  唤醒(盖严等待者)
  唤醒(就绪等待者)
  唤醒(放行等待者)
}

export function tuiJinLuYouPiCi(): number {
  luYouPiCi += 1
  return luYouPiCi
}

export function 取当前路由批次(): number {
  return luYouPiCi
}

export function anJingHua<T>(chengNuo: Promise<T>): Promise<T> {
  void chengNuo.catch(() => undefined)
  return chengNuo
}

export function dengDaiHaoMiao(haoMiao: number): Promise<void> {
  return new Promise((jieJue) => {
    setTimeout(jieJue, haoMiao)
  })
}

const jiaoJieCun = new Map<string, { piCi: number; zhi: unknown }>()

export function cunYuQuJiaoJie(luYouMing: unknown, zhi: unknown): void {
  if (typeof luYouMing !== 'string' || !luYouMing) return
  jiaoJieCun.set(luYouMing, { piCi: luYouPiCi, zhi })
}

export function quYuQuJiaoJie<T>(luYouMing: unknown): T | null {
  if (typeof luYouMing !== 'string' || !luYouMing) return null
  const 记录 = jiaoJieCun.get(luYouMing)
  if (!记录) return null
  jiaoJieCun.delete(luYouMing)
  if (记录.piCi !== luYouPiCi) return null
  return 记录.zhi as T
}

function 发起任务(renWu: YuQuRenWu, to: RouteLocationNormalized): Promise<unknown> {
  return Promise.resolve()
    .then(() => renWu(to))
    .catch((cuoWu: unknown) => {
      chuFaCuoWuShangBao({
        leiBie: 'chengNuo',
        cuoWu,
        shiJianChuo: Date.now(),
        fuJia: { laiYuan: 'luYouYuQu' },
      })
      return null
    })
}

function 收掉残留过渡(): void {
  if (guoDuZhuangTai.value.jieDuan !== 'guanBi') zhongZhiYuQu()
}

export async function kaiShiLuYouYuQu(
  peiZhi: YuJiaZaiPeiZhi,
  to: RouteLocationNormalized,
): Promise<void> {
  if (免全局过渡(to.meta)) {
    收掉残留过渡()
    return
  }
  const 本批 = luYouPiCi
  const banBen = 开启过渡(GuoDuPuMoHaoMiao)
  路由批 = banBen
  await 等待盖严(banBen)
  if (本批 !== luYouPiCi) return
  const 当 = guoDuZhuangTai.value
  if (当.banBen !== banBen || 当.jieDuan === 'guanBi') return
  const 任务 = peiZhi.renWu.map((renWu) => 发起任务(renWu, to))
  if (peiZhi.zuJian) 任务.push(发起任务(peiZhi.zuJian, to))
  if (任务.length) {
    清预取超时(banBen)
    const 超时 = new Promise<void>((jieJue) => {
      const 句柄 = setTimeout(() => {
        预取超时定时表.delete(banBen)
        记过渡警告('预取超过硬兜底，按了结放行')
        chuFaCuoWuShangBao({
          leiBie: 'ziYuan',
          cuoWu: new Error('luYouYuQuChaoShi'),
          shiJianChuo: Date.now(),
          fuJia: { laiYuan: 'luYouYuQu', 任务数: 任务.length },
        })
        jieJue()
      }, GuoDuYuQuShangXianHaoMiao)
      预取超时定时表.set(banBen, 句柄)
    })
    try {
      await Promise.race([anJingHua(Promise.all(任务)), 超时])
    } finally {
      清预取超时(banBen)
    }
  }
  if (本批 !== luYouPiCi) return
  const 末 = guoDuZhuangTai.value
  if (末.banBen !== banBen || 末.jieDuan === 'guanBi') return
  放行(banBen)
}

export async function 覆盖(jiuXu?: Promise<unknown>): Promise<number> {
  const banBen = 开启过渡(GuoDuPuMoHaoMiao)
  放行(banBen)
  if (jiuXu) {
    void Promise.resolve(jiuXu)
      .catch(() => undefined)
      .then(() => shangBaoJiuXu(banBen))
  }
  await 等待盖严(banBen)
  return banBen
}

export function 就绪(banBen = guoDuZhuangTai.value.banBen): void {
  shangBaoJiuXu(banBen)
}

export function zhongZhiYuQu(): void {
  luYouPiCi += 1
  jiaoJieCun.clear()
  清全部定时()
  本批起点时刻 = 0
  路由批 = 0
  放行批 = -1
  guoDuZhuangTai.value = 关闭态()
  唤醒(盖严等待者)
  唤醒(就绪等待者)
  唤醒(放行等待者)
}
