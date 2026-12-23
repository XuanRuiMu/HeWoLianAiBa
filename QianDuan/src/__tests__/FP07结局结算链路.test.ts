import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { congDangAnZhuangTai, congJieJuShiJian } from '@/stores/聊天'

const 根 = resolve(__dirname, '..')
const 读源 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8').replace(/\r\n/g, '\n')

describe('结局事件映射到结算态', () => {
  it('事件携带的结局文案优先，缺失时回落到系统消息正文', () => {
    const 甲 = congJieJuShiJian({
      角色ID: 'r1',
      lei_xing: 'sheng_li_ai_qing',
      xiao_xi: '通关',
      jie_guo_wen_an: '「行吧。」',
      shi_fou_tong_guan: true,
      ke_ji_xu_liao_tian: true,
    })
    expect(甲.wen_an).toBe('「行吧。」')
    expect(甲.tong_guan).toBe(true)
    expect(甲.ke_ji_xu_liao_tian).toBe(true)

    const 乙 = congJieJuShiJian({ 角色ID: 'r1', lei_xing: 'shi_bai_bei_qi_pian', xiao_xi: '被骗了' })
    expect(乙.wen_an).toBe('被骗了')
    expect(乙.tong_guan).toBe(false)
  })

  it('渣型、对象性格与档案 ID 随事件下发后进入结算态，未下发时为假值', () => {
    const 有 = congJieJuShiJian({
      角色ID: 'r2',
      lei_xing: 'sheng_li_shi_po',
      xiao_xi: '识破',
      shi_fou_zha_xing: true,
      dang_an_id: 'd2',
      mbti_lei_xing: 'ENFP',
      sui_ji_xing_ge: true,
    })
    expect(有.zha_xing).toBe(true)
    expect(有.dang_an_id).toBe('d2')
    expect(有.mbti_lei_xing).toBe('ENFP')
    expect(有.sui_ji_xing_ge).toBe(true)

    const 无 = congJieJuShiJian({ 角色ID: 'r2', lei_xing: 'sheng_li_shi_po', xiao_xi: '识破' })
    expect(无.zha_xing).toBe(false)
    expect(无.dang_an_id).toBeNull()
    expect(无.mbti_lei_xing).toBe('')
    expect(无.sui_ji_xing_ge).toBe(false)
  })
})

describe('档案状态重建结算态', () => {
  const 已结束 = {
    jie_guo_lei_xing_yuan: 'sheng_li_ai_qing',
    you_xi_yi_jie_shu: true,
    shi_fou_tong_guan: true,
    jie_guo_wen_an: '「行吧。」',
    shi_fou_zha_xing: false,
    dang_an_id: 'd1',
    ke_ji_xu_liao_tian: true,
  }

  it('已结束对局按档案重建，字段一个不少，对象性格可由同响应角色资料回退补齐', () => {
    const 结算 = congDangAnZhuangTai('r1', 已结束, { mbti_lei_xing: 'INFP', sui_ji_xing_ge: true })
    expect(结算).not.toBeNull()
    expect(结算?.角色ID).toBe('r1')
    expect(结算?.jie_guo_lei_xing).toBe('sheng_li_ai_qing')
    expect(结算?.wen_an).toBe('「行吧。」')
    expect(结算?.tong_guan).toBe(true)
    expect(结算?.dang_an_id).toBe('d1')
    expect(结算?.ke_ji_xu_liao_tian).toBe(true)
    expect(结算?.mbti_lei_xing).toBe('INFP')
    expect(结算?.sui_ji_xing_ge).toBe(true)
  })

  it('进行中的对局不生成结算态，刷新也不会误弹结算', () => {
    expect(congDangAnZhuangTai('r1', { ...已结束, you_xi_yi_jie_shu: false })).toBeNull()
  })
})

describe('结算链路的投递与恢复', () => {
  const 仓库 = 读源('stores/聊天.ts')

  it('会话不匹配的结局事件要缓存，不许丢掉', () => {
    expect(仓库).toMatch(/角色ID !== dangQianHuiHuaId\.value[\s\S]{0,160}daiYongJieSuan = 结算/)
  })

  it('加载会话时按档案重建结算态，并在切会话时清空', () => {
    expect(仓库).toContain('congDangAnZhuangTai(huiHuaId, dang_an_zhuang_tai, jiao_se)')
    expect(仓库).toMatch(/function qingKongJieSuan\(\)/)
    expect(仓库).toContain('function qingKongZhuangTai()')
  })
})

describe('结算界面契约', () => {
  const 层 = 读源('components/结算层.vue')
  const 根组件 = 读源('根组件.vue')
  const 聊天页 = 读源('views/聊天页面.vue')

  it('结算层用层级令牌且高于军师等聊天浮层，跳转前先清结算态', () => {
    const 段 = 层.split('.jiesuan-ceng {')[1]?.split('}')[0] ?? ''
    expect(段).toContain('position: fixed')
    expect(段).toContain('z-index: var(--ceng-jiesuan)')
    const 令牌 = 读源('styles/设计令牌.css')
    expect(令牌).toContain('--ceng-jiesuan: 2600')
    const 结算层 = Number(令牌.match(/--ceng-jiesuan: (\d+)/)?.[1])
    const 军师 = Number(令牌.match(/--ceng-junshi: (\d+)/)?.[1])
    expect(结算层).toBeGreaterThan(军师)
    expect(根组件.indexOf('guanBiJieSuanCeng()')).toBeLessThan(
      根组件.indexOf("router.push('/guo-wang-zhan-ji')"),
    )
  })

  it('不让点遮罩或 ESC 静默关掉，必须走三个去路之一', () => {
    expect(层).toContain('@keydown.esc.stop.prevent')
    expect(层).toContain('@escape-key-down.prevent')
    expect(层).toContain('@pointer-down-outside.prevent')
    expect(层).not.toMatch(/jiesuan-ceng[^>]*@click/)
    for (const 键 of ['qu-fu-pan', 'qu-zhan-ji', 'hui-shou-ye']) {
      expect(层).toContain(`@click="faChu('${键}')"`)
    }
  })

  it('面向玩家的文字全部走翻译表', () => {
    expect(层).toContain("huoQuFanYi('liaoTian', 'jieSuanShengLi')")
    expect(层).toContain("huoQuFanYi('liaoTian', 'jieSuanShiBai')")
    expect(层).toContain("huoQuFanYi('liaoTian', 'jieSuanDuiXiangLeiXing')")
    expect(层).toContain("huoQuFanYi('liaoTian', 'jieSuanDuiXiangXingGe')")
    expect(层).toContain("huoQuFanYi('liaoTian', 'jieSuanQuFuPan')")
    expect(层).not.toMatch(/[>]\s*[\u4e00-\u9fa5]{2,}\s*</)
  })

  it('尊重减少动效偏好', () => {
    expect(层).toContain('jianShaoDongXiaoGuo()')
    expect(层).toContain('prefers-reduced-motion')
  })

  it('应用根挂载结算层，去复盘带档案 ID，查看战绩与回主页各自跳转', () => {
    expect(根组件).toContain('<JieSuanCeng')
    expect(聊天页).not.toContain('<JieSuanCeng')
    expect(聊天页).not.toContain('youXiShiJianZhanKai')
    expect(根组件).toContain('fuPan=1&dangAnId=')
    expect(根组件).toContain("router.push('/guo-wang-zhan-ji')")
    expect(根组件).toContain("router.push('/')")
  })

  it('刷新后重建也会弹结算，但同一次结局只播一次动画', () => {
    const 仓库源码 = 读源('stores/聊天.ts')
    expect(仓库源码).toContain('结算已展开')
    expect(仓库源码).toContain('结算已确认')
    expect(仓库源码).toContain('sessionStorage')
  })
})

describe('服务端结局状态可重建', () => {
  const 读后端 = (xiangDui: string): string =>
    readFileSync(resolve(根, '../../HouDuan/src', xiangDui), 'utf8').replace(/\r\n/g, '\n')
  const 消息 = 读后端('services/消息.ts')
  const 路由 = 读后端('routes/角色详情.ts')
  const 判定 = 读后端('services/胜利失败条件.ts')

  it('角色所有者查询带出原始枚举、通关、文案与档案 ID', () => {
    for (const 键 of ['jie_guo_lei_xing_yuan', 'shi_fou_tong_guan', 'jie_guo_wen_an', 'dang_an_id']) {
      expect(消息).toContain(键)
    }
    expect(消息).toContain('LEFT JOIN "游戏档案"')
  })

  it('未结束的对局不下发渣型与结局文案', () => {
    expect(路由).toMatch(/you_xi_yi_jie_shu: suoYouZhe\.jie_guo_lei_xing_yuan !== 'jinxing_zhong'/)
    expect(路由).toMatch(/shi_fou_zha_xing:[\s\S]{0,80}'jinxing_zhong' \? false/)
  })

  it('结局事件只在结局状态真正变化时推送，重复结算不重复弹', () => {
    expect(判定).toContain('yuanJieJu !== jie_guo_lei_xing')
  })

  it('结局事件携带对象性格（MBTI/随机性格），结算查询直接读角色表无需迁移', () => {
    expect(判定).toContain('r."MBTI"')
    expect(判定).toContain('r."预设类型"')
    expect(判定).toContain('r."随机性格"')
    expect(判定).toContain("mbti_lei_xing: jie_guo.mbti_lei_xing ?? ''")
    expect(判定).toContain('sui_ji_xing_ge: jie_guo.sui_ji_xing_ge === true')
  })
})
