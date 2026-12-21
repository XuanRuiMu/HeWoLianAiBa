import type { Server } from 'socket.io'
import type { RenZhengSocket } from './认证'
import { 数据库 } from '../数据库'
import { 保存角色XiaoXi } from '../services/AI输入准备'
import {
  sheZhiDuoSheZhuangTai,
  shanChuDuoSheZhuangTai,
  huoQuDuoSheGuanLiYuan,
  huoQuJiaoSeYongHuId,
  duoSheXinTiao,
  shiFangGuanLiYuanQuanBuDuoShe,
} from '../services/夺舍'
import { anYongHuIdJuBeiNengLi } from '../middleware/管理员'
import { debug日志, jiLuSocketShiJian, jiLuXiaoXiCaoZuo } from '../utils/debug日志'
import { yanZhengUUID, maDianChangDu } from '../utils/验证'
import { 发出角色事件 } from './事件出口'
import { huoQuFanYi } from '../config/translations'

const DuoSheHuiFuNeiRongZuiDaMaDian = 2000

async function panDuanKeGaoWei(用户ID: string): Promise<boolean> {
  try {
    return await anYongHuIdJuBeiNengLi(用户ID, 'gao_we')
  } catch (cuoWu) {
    debug日志.error('夺舍Socket', '管理身份校验失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return false
  }
}

function shengChengDuoSheFangJian(jiao_se_id: string): string {
  return `duo_she:${jiao_se_id}`
}

export function chuShiHuaDuoSheSocket(io: Server): void {
  io.on('connection', (socket: RenZhengSocket) => {
    const yongHu = socket.yong_hu
    if (!yongHu) return

    void panDuanKeGaoWei(yongHu.用户ID).then((keGaoWei) => {
      jiLuSocketShiJian('Socket连接', yongHu.用户ID, { socket_id: socket.id, shi_jian: 'duo_she', neng_li_gao_wei: keGaoWei })
    })

    socket.on('夺舍', async (jiao_se_id: unknown, huiDiao?: (jieGuo: unknown) => void) => {
      if (!(await panDuanKeGaoWei(yongHu.用户ID))) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'wuQuanCaoZuo') })
        return
      }
      if (!yanZhengUUID(jiao_se_id)) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'jiaoSeIdBuHeFa') })
        return
      }
      const jiaoSeId = jiao_se_id

      await sheZhiDuoSheZhuangTai(jiaoSeId, yongHu.用户ID)
      socket.join(shengChengDuoSheFangJian(jiaoSeId))
      jiLuSocketShiJian('夺舍', yongHu.用户ID, { jiao_se_id: jiaoSeId, socket_id: socket.id })
      if (huiDiao) huiDiao({ cheng_gong: true, jiao_se_id: jiaoSeId })
    })

    socket.on('归还', async (jiao_se_id: unknown, huiDiao?: (jieGuo: unknown) => void) => {
      if (!(await panDuanKeGaoWei(yongHu.用户ID))) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'wuQuanCaoZuo') })
        return
      }
      if (!yanZhengUUID(jiao_se_id)) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'jiaoSeIdBuHeFa') })
        return
      }
      const jiaoSeId = jiao_se_id

      const dangQianGuanLiYuan = await huoQuDuoSheGuanLiYuan(jiaoSeId)
      if (dangQianGuanLiYuan !== yongHu.用户ID) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'buShiDangQianDuoSheZhe') })
        return
      }

      await shanChuDuoSheZhuangTai(jiaoSeId)
      await 数据库.query(
        `UPDATE "夺舍日志" SET "结束时间" = NOW()
         WHERE "管理员ID" = $1 AND "角色ID" = $2 AND "结束时间" IS NULL`,
        [yongHu.用户ID, jiaoSeId],
      )
      socket.leave(shengChengDuoSheFangJian(jiaoSeId))
      jiLuSocketShiJian('归还', yongHu.用户ID, { jiao_se_id: jiaoSeId, socket_id: socket.id })
      if (huiDiao) huiDiao({ cheng_gong: true, jiao_se_id: jiaoSeId })
    })

    socket.on('夺舍心跳', async (jiao_se_id: unknown, huiDiao?: (jieGuo: unknown) => void) => {
      if (!(await panDuanKeGaoWei(yongHu.用户ID))) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'wuQuanCaoZuo') })
        return
      }
      if (!yanZhengUUID(jiao_se_id)) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'jiaoSeIdBuHeFa') })
        return
      }
      const jiaoSeId = jiao_se_id
      const xuZu = await duoSheXinTiao(jiaoSeId, yongHu.用户ID)
      if (huiDiao) huiDiao(xuZu ? { cheng_gong: true, jiao_se_id: jiaoSeId } : { cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'buShiDangQianDuoSheZhe') })
    })

    socket.on('开始输入', async (shuJu: unknown) => {
      if (!(await panDuanKeGaoWei(yongHu.用户ID))) return
      const canShu = (typeof shuJu === 'object' && shuJu !== null ? shuJu : {}) as { jiao_se_id?: unknown }
      const jiaoSeId = canShu.jiao_se_id
      if (!yanZhengUUID(jiaoSeId)) return

      const 用户ID = await huoQuJiaoSeYongHuId(jiaoSeId)
      if (!用户ID) return

      jiLuSocketShiJian('开始输入', yongHu.用户ID, { jiao_se_id: jiaoSeId, mu_biao_yong_hu_id: 用户ID, socket_id: socket.id })
      await 发出角色事件({
        io,
        房间: 用户ID,
        事件名: '对方正在输入',
        角色ID: jiaoSeId,
        构造载荷: (gongKaiBianHao) => gongKaiBianHao,
      })
    })

    socket.on('夺舍回复', async (shuJu: unknown, huiDiao?: (jieGuo: unknown) => void) => {
      if (!(await panDuanKeGaoWei(yongHu.用户ID))) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'wuQuanCaoZuo') })
        return
      }
      const canShu = (typeof shuJu === 'object' && shuJu !== null ? shuJu : {}) as {
        jiao_se_id?: unknown
        nei_rong?: unknown
        yong_hu_id?: unknown
      }
      const jiaoSeId = canShu.jiao_se_id
      const neiRong = canShu.nei_rong
      const muBiaoYongHuId = canShu.yong_hu_id
      if (
        !yanZhengUUID(jiaoSeId) ||
        !yanZhengUUID(muBiaoYongHuId) ||
        typeof neiRong !== 'string' ||
        maDianChangDu(neiRong) > DuoSheHuiFuNeiRongZuiDaMaDian
      ) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('tongYong', 'canShuBuHeFa') })
        return
      }

      const suoYouZheId = await huoQuJiaoSeYongHuId(jiaoSeId)
      if (!suoYouZheId || suoYouZheId !== muBiaoYongHuId) {
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'wuQuanCaoZuoGaiJiaoSe') })
        return
      }

      try {
        const xiaoXi = await 保存角色XiaoXi({ yong_hu_id: suoYouZheId, jiao_se_id: jiaoSeId, nei_rong: neiRong })
        await 发出角色事件({
          io,
          房间: suoYouZheId,
          事件名: '角色回复',
          角色ID: jiaoSeId,
          构造载荷: (gongKaiBianHao) => ({
            角色ID: gongKaiBianHao,
            消息列表: [{ ...xiaoXi, hui_hua_id: gongKaiBianHao }],
          }),
        })
        jiLuXiaoXiCaoZuo('夺舍回复发送', suoYouZheId, jiaoSeId, 'jiaose', { socket_id: socket.id, guan_li_yuan_id: yongHu.用户ID })
        if (huiDiao) huiDiao({ cheng_gong: true, xiao_xi: xiaoXi })
      } catch (cuoWu) {
        debug日志.error('夺舍Socket', '夺舍回复保存失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
        if (huiDiao) huiDiao({ cheng_gong: false, ti_shi: huoQuFanYi('duoShe', 'baoCunShiBai') })
      }
    })

    socket.on('disconnect', () => {
      jiLuSocketShiJian('Socket断开', yongHu.用户ID, { socket_id: socket.id, shi_jian: 'duo_she' })
      void shiFangGuanLiYuanQuanBuDuoShe(yongHu.用户ID).then((shiFang) => {
        if (shiFang.length > 0) {
          jiLuSocketShiJian('夺舍断线释放', yongHu.用户ID, { socket_id: socket.id, jiao_se_lie_biao: shiFang })
        }
      }).catch(() => undefined)
    })
  })
}

export async function zhuanFaYongHuXiaoXiGeiGuanLiYuan(
  io: Server,
  jiao_se_id: string,
  yong_hu_id: string,
  xiao_xi: unknown,
): Promise<void> {
  await 发出角色事件({
    io,
    房间: shengChengDuoSheFangJian(jiao_se_id),
    事件名: '夺舍消息',
    角色ID: jiao_se_id,
    构造载荷: (gongKaiBianHao) => ({
      jiao_se_id: gongKaiBianHao,
      yong_hu_id,
      xiao_xi,
    }),
  })
}
