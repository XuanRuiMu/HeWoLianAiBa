import { Router } from 'express'
import type { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomUUID } from 'crypto'
import type { 认证依赖, 令牌载荷, 中间件, 路由器, 响应, 请求 } from '@ranshaozhiyun/zhanghao'
import { 数据库 } from './数据库'
import { redis } from './redis'
import { peiZhi } from './config'
import { huoQuFanYi } from './config/translations'
import { CuoWuDaiMa, huoQuCuoWuXianRong } from './config/错误码注册表'
import { debug日志 } from './utils/debug日志'
import { chengGongXiangYing, shiBaiXiangYing } from './utils/xiangying'
import { huoQuZhenShiIP } from './utils/真实IP'
import { guiYiWeiGuoJiHao, jieXiShouJiHao, shiFouDaLuHao, yinMaGuoJiHao } from './utils/手机号'
import { 解析性别, 内部转展示, 内部转用户形态 } from './utils/性别'
import { 取管理角色, 取角色能力 } from './utils/角色能力'
import { yinBiShouJiHao } from './utils/掩码'
import { 包装依赖调用 } from './utils/依赖错误'
import { zhongXinQianMingMeiTiURL, huoQuBenDiLuJing, cheXiaoYongHuMeiTiQianMing } from './services/媒体存储'
import { jiLuShenJiRiZhi } from './services/审计日志'
import { faSongGaoJing } from './utils/邮件告警'
import { huoQuIo } from './socket/io'
import { 发送验证码短信 } from './services/短信通道'
import { 清理注销项目数据 } from './services/注销项目数据'
import {
  dengLuXianLiu,
  dengLuIPLianLiu,
  faSongMaXianLiu,
  zhuCeXianLiu,
  duanXinRiPeiEZhuJi,
  jianChaShouJiXianLiu,
  chongZhiMiMaXianLiu,
  renJiTiaoZhanXianLiu,
} from './middleware/限流'
import { 手机号验证中间件, 用户名验证中间件 } from './middleware/输入验证'
import { renJiYanZhengZhongJianJian } from './middleware/人机验证'

const 中间件类型 = (zhi: unknown): 中间件 => zhi as 中间件

export function 创建账号依赖(): 认证依赖 {
  return {
    数据库: 数据库 as unknown as 认证依赖['数据库'],
    redis: redis as unknown as 认证依赖['redis'],
    配置: {
      kaiFaMoShi: peiZhi.kaiFaMoShi,
      xieYiBanBen: peiZhi.xieYiBanBen,
      刷新令牌YouXiaoMiao: peiZhi.刷新令牌YouXiaoMiao,
      yanZhengMa: {
        youXiaoQi: peiZhi.yanZhengMa.youXiaoQi,
        faSongJianGe: peiZhi.yanZhengMa.faSongJianGe,
        changDu: peiZhi.yanZhengMa.changDu,
        kaiFaMoShiGuDing: peiZhi.yanZhengMa.kaiFaMoShiGuDing,
      },
      renJiYanZheng: {
        youXiaoMiao: peiZhi.renJiYanZheng.youXiaoMiao,
        zuiDaChangShi: peiZhi.renJiYanZheng.zuiDaChangShi,
      },
      xingWeiYanZheng: {
        youXiaoMiao: peiZhi.xingWeiYanZheng.youXiaoMiao,
        shiBaiYuZhi: peiZhi.xingWeiYanZheng.shiBaiYuZhi,
      },
      duanXinRiPeiE: {
        meiShouJiHaoMeiRi: peiZhi.duanXinRiPeiE.meiShouJiHaoMeiRi,
        meiIPMeiRi: peiZhi.duanXinRiPeiE.meiIPMeiRi,
      },
      miMa: {
        zuiXiaoChangDu: peiZhi.miMa.zuiXiaoChangDu,
        biXuHanZiMuHeShuZi: peiZhi.miMa.biXuHanZiMuHeShuZi,
      },
      yongHuMing: {
        白名单: peiZhi.yongHuMing.白名单,
        teShuZiFu: peiZhi.yongHuMing.teShuZiFu,
      },
      shouJiHao: {
        zhengZe: peiZhi.shouJiHao.zhengZe,
      },
      zhuCe: {
        zuiXiaoNianLing: peiZhi.zhuCe.zuiXiaoNianLing,
      },
      tiYanBan: {
        zuiDaYongHuShu: peiZhi.tiYanBan.zuiDaYongHuShu,
      },
      限流: {
        登录: {
          窗口: peiZhi.xianLiu.dengLu.chuangKou,
          上限: peiZhi.xianLiu.dengLu.zuiDa,
        },
      },
    },
    翻译: huoQuFanYi,
    错误码表: {
      CuoWuDaiMa: CuoWuDaiMa as unknown as Record<string, string>,
      huoQuCuoWuXianRong,
    },
    日志: debug日志,
    响应: {
      成功: (xiangYing: 响应, shuJu?: unknown, tiShi?: string) =>
        chengGongXiangYing(xiangYing as unknown as Response, shuJu, tiShi),
      失败: (xiangYing: 响应, zhuangTaiMa: number, tiShi: string, cuoWuMa: string) =>
        shiBaiXiangYing(xiangYing as unknown as Response, zhuangTaiMa, tiShi, cuoWuMa as CuoWuDaiMa),
    },
    中间件: {
      手机号验证: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(手机号验证中间件)(qingQiu, xiangYing, xiaYiBu),
      用户名验证: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(用户名验证中间件)(qingQiu, xiangYing, xiaYiBu),
      人机验证: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(renJiYanZhengZhongJianJian)(qingQiu, xiangYing, xiaYiBu),
      限流: {
        登录: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(dengLuXianLiu)(qingQiu, xiangYing, xiaYiBu),
        登录IP: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(dengLuIPLianLiu)(qingQiu, xiangYing, xiaYiBu),
        发送码: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(faSongMaXianLiu)(qingQiu, xiangYing, xiaYiBu),
        注册: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(zhuCeXianLiu)(qingQiu, xiangYing, xiaYiBu),
        短信日配额: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(duanXinRiPeiEZhuJi)(qingQiu, xiangYing, xiaYiBu),
        检查手机: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(jianChaShouJiXianLiu)(qingQiu, xiangYing, xiaYiBu),
        重置密码: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(chongZhiMiMaXianLiu)(qingQiu, xiangYing, xiaYiBu),
        人机挑战: (qingQiu, xiangYing, xiaYiBu) => 中间件类型(renJiTiaoZhanXianLiu)(qingQiu, xiangYing, xiaYiBu),
      },
    },
    创建路由器: () => Router() as unknown as 路由器,
    真实IP: (qingQiu: 请求) => huoQuZhenShiIP(qingQiu as unknown as Request),
    手机号: {
      归一化: (yuanShi: string) => guiYiWeiGuoJiHao(yuanShi),
      解析: (yuanShi: string) => jieXiShouJiHao(yuanShi),
      是大陆号: (yuanShi: string) => shiFouDaLuHao(yuanShi),
      国际掩码: (yuanShi: string) => yinMaGuoJiHao(yuanShi),
    },
    性别: {
      解析: (zhi: unknown) => 解析性别(zhi),
      转展示: (zhi) => 内部转展示(zhi),
      转用户形态: (zhi) => 内部转用户形态(zhi),
    },
    角色: {
      取管理角色: (xing: Record<string, unknown>) => 取管理角色(xing),
      取角色能力: (jiaoSe: string | null) =>
        取角色能力(jiaoSe as Parameters<typeof 取角色能力>[0]),
    },
    掩码: {
      隐藏手机号: (shouJiHao: string) => yinBiShouJiHao(shouJiHao),
    },
    密码: {
      哈希: (mingWen: string, ciShu: number) => bcrypt.hash(mingWen, ciShu),
      校验: (mingWen: string, haXi: string) => bcrypt.compare(mingWen, haXi),
    },
    令牌: {
      密钥: peiZhi.jwtMiYao,
      过期: peiZhi.jwtGuoQi,
      签发: (zaiHe: 令牌载荷) =>
        jwt.sign(
          { ...zaiHe, qianFaHaoMiao: Date.now() },
          peiZhi.jwtMiYao as jwt.Secret,
          {
            expiresIn: peiZhi.jwtGuoQi,
            algorithm: 'HS256',
            jwtid: randomUUID(),
          } as jwt.SignOptions,
        ),
      校验: (lingPai: string) =>
        jwt.verify(lingPai, peiZhi.jwtMiYao as jwt.Secret, { algorithms: ['HS256'] }) as 令牌载荷,
    },
    依赖调用: {
      包装: (yiLai, caoZuo) => 包装依赖调用(yiLai, caoZuo),
    },
    发送验证码短信: (shouJiHao: string, yanZhengMa: string, yongTu: 'zhuCe' | 'chongZhiMiMa') =>
      发送验证码短信(shouJiHao, yanZhengMa, yongTu),
    发送告警: (jian: string, biaoTi: string, neiRong: string) => faSongGaoJing(jian, biaoTi, neiRong),
    媒体: {
      重新签名: (luJing: string, yongHuId: string) => zhongXinQianMingMeiTiURL(luJing, yongHuId),
      本地路径: (sha256: string) => huoQuBenDiLuJing(sha256),
      作废用户签名: (yongHuId: string) => cheXiaoYongHuMeiTiQianMing(yongHuId),
    },
    写审计日志: (tiaoMu) => jiLuShenJiRiZhi(tiaoMu),
    清理项目数据: (keHuDuan, yongHuId) => 清理注销项目数据(keHuDuan, yongHuId),
    断开用户连接: async (yongHuId: string) => {
      try {
        const io = huoQuIo()
        if (!io) return
        const sockets = await io.in(yongHuId).fetchSockets()
        for (const socket of sockets) {
          try {
            socket.disconnect(true)
          } catch {
            return
          }
        }
      } catch {
        return
      }
    },
  }
}
