import { describe, expect, it } from 'vitest'
import { jianChaPaiBi, type PaiBiPeiZhiJieGou } from '../config/去AI味配置'

describe('AI味检测层：语义排比识别 jianChaPaiBi', () => {
  describe('正常流程', () => {
    it('裸排比「值不值、困不困、哪场最稳」应命中同构排比', () => {
      const jieGuo = jianChaPaiBi('值不值、困不困、哪场最稳')
      expect(jieGuo.tongGuo).toBe(false)
      expect(jieGuo.mingZhong.some((xiang) => xiang.startsWith('tong_gou_pai_bi'))).toBe(true)
    })

    it('总结式引导词「三个词」加并列清单应命中', () => {
      const jieGuo = jianChaPaiBi('看完只给我三个词：值不值、困不困、哪场最稳')
      expect(jieGuo.tongGuo).toBe(false)
      expect(jieGuo.mingZhong.some((xiang) => xiang.startsWith('zong_jie_yin_dao'))).toBe(true)
    })

    it('三个及以上等长短语并列应命中', () => {
      const jieGuo = jianChaPaiBi('好看、好玩、好听')
      expect(jieGuo.tongGuo).toBe(false)
      expect(jieGuo.mingZhong).toContain('deng_chang_bing_lie')
    })
  })

  describe('误伤防护', () => {
    it('普通问句「今天吃了吗？周末有空吗」不命中', () => {
      const jieGuo = jianChaPaiBi('今天吃了吗？周末有空吗')
      expect(jieGuo.tongGuo).toBe(true)
      expect(jieGuo.mingZhong).toEqual([])
    })

    it('只有两项并列不命中', () => {
      const jieGuo = jianChaPaiBi('值不值、困不困')
      expect(jieGuo.tongGuo).toBe(true)
    })

    it('三项但长度不一且无同构结构不命中', () => {
      const jieGuo = jianChaPaiBi('苹果、香蕉、梨')
      expect(jieGuo.tongGuo).toBe(true)
    })

    it('纯引用内容豁免', () => {
      const jieGuo = jianChaPaiBi('「值不值、困不困、哪场最稳」')
      expect(jieGuo.tongGuo).toBe(true)
    })
  })

  describe('边界与异常', () => {
    it('空字符串不命中', () => {
      expect(jianChaPaiBi('').tongGuo).toBe(true)
    })

    it('非字符串不崩溃', () => {
      expect(jianChaPaiBi(null as unknown as string).tongGuo).toBe(true)
      expect(jianChaPaiBi(undefined as unknown as string).tongGuo).toBe(true)
    })
  })

  describe('配置化', () => {
    it('自定义引导词与最小并列项数生效', () => {
      const peiZhi: PaiBiPeiZhiJieGou = {
        yinDaoCi: ['我总结'],
        jieGouMoShi: ['^(.)\\u597d\\1$'],
        zuiXiaoBingLieXiangShu: 3,
      }
      const jieGuo = jianChaPaiBi('我总结：好好、好好、好好', peiZhi)
      expect(jieGuo.tongGuo).toBe(false)
      expect(jieGuo.mingZhong.some((xiang) => xiang.startsWith('zong_jie_yin_dao:我总结'))).toBe(true)
    })

    it('调低最小并列项数后两项等长也命中', () => {
      const peiZhi: PaiBiPeiZhiJieGou = {
        yinDaoCi: [],
        jieGouMoShi: [],
        zuiXiaoBingLieXiangShu: 2,
      }
      const jieGuo = jianChaPaiBi('好看、好玩', peiZhi)
      expect(jieGuo.tongGuo).toBe(false)
      expect(jieGuo.mingZhong).toContain('deng_chang_bing_lie')
    })
  })
})
