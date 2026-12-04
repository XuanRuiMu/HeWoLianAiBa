import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8')

const 燃烧之陨协议 = 读('assets/yongHuXieYi.txt')
const 恋爱吧游戏协议 = 读('assets/yinSiZhengCe.txt')

describe('协议元数据', () => {
  it('统一协议与产品协议各自标注版本号与生效日期', () => {
    expect(燃烧之陨协议).toContain('版本号：V1.0')
    expect(燃烧之陨协议).toContain('生效日期：2026年5月10日')
    expect(恋爱吧游戏协议).toContain('版本号：V1.0')
    expect(恋爱吧游戏协议).toContain('生效日期：2026年5月10日')
  })

  it('产品协议声明其从属于燃烧之陨协议，冲突时以统一协议为准', () => {
    expect(恋爱吧游戏协议).toContain('《燃烧之陨协议》项下')
    expect(恋爱吧游戏协议).toContain('一、本协议的地位')
    expect(燃烧之陨协议).toContain('三层文件结构')
  })

  it('两份文本均不含作废的旧邮箱域名与旧日期', () => {
    for (const 文本 of [燃烧之陨协议, 恋爱吧游戏协议]) {
      expect(文本).not.toContain('lianaiba.app')
      expect(文本).not.toContain('2026.05.10')
    }
  })
})

describe('统一协议与后端实现一致', () => {
  it('年龄准入口径为十八周岁，且不向未成年人提供虚拟伴侣服务', () => {
    expect(燃烧之陨协议).toContain('十八周岁')
    expect(燃烧之陨协议).toContain('不向未成年人')
  })

  it('收集清单覆盖注册必填项与可选展示项', () => {
    for (const 字段 of ['手机号', '用户名', '密码（仅存不可逆哈希）', '生日', '时区', '头像', '签名']) {
      expect(燃烧之陨协议, 字段).toContain(字段)
    }
  })

  it('真实身份信息认证引用网络安全法第二十六条', () => {
    expect(燃烧之陨协议).toContain('第二十六条')
  })

  it('注销后按项目库范围删除，并声明法律要求的留存例外', () => {
    expect(燃烧之陨协议).toContain('注销后删除')
    expect(燃烧之陨协议).toContain('第二十四条')
  })

  it('协议同意留痕保存三年，与后端留痕表一致', () => {
    expect(燃烧之陨协议).toContain('协议同意留痕')
    expect(燃烧之陨协议).toContain('三年')
  })

  it('跨境调用如实披露为境外中转渠道，并要求单独同意', () => {
    expect(燃烧之陨协议).toContain('境外中转渠道')
    expect(燃烧之陨协议).toContain('模型网关')
    expect(燃烧之陨协议).toContain('单独同意')
  })
})

describe('恋爱吧产品协议与实现一致', () => {
  it('保存期限表的数值与 ShuJuBaoCunQiXian 及审计日志配置一致', () => {
    expect(恋爱吧游戏协议).toContain('180天')
    expect(恋爱吧游戏协议).toContain('7天')
    expect(恋爱吧游戏协议).toContain('90天')
    expect(恋爱吧游戏协议).toContain('185天')
    expect(恋爱吧游戏协议).not.toContain('30天')
  })

  it('服务内容覆盖实际存在的核心玩法：好感度、挑战排位、外观自定义', () => {
    for (const 词 of ['好感度', '段位', '排行榜', '聊天背景', '气泡', '对象头像']) {
      expect(恋爱吧游戏协议, 词).toContain(词)
    }
  })

  it('披露好友功能申请、消息与按手机号或用户名搜索', () => {
    expect(恋爱吧游戏协议).toContain('好友申请')
    expect(恋爱吧游戏协议).toContain('好友消息')
    expect(恋爱吧游戏协议).toContain('手机号或用户名')
  })

  it('逐项落实拟人化互动服务义务，并禁止把诱导沉迷依赖作为服务目标', () => {
    expect(恋爱吧游戏协议).toContain('不向未成年人提供虚拟亲属、虚拟伴侣等虚拟亲密关系的服务')
    expect(恋爱吧游戏协议).toContain('虚拟伴侣')
    expect(恋爱吧游戏协议).toContain('诱导沉迷')
  })

  it('语音功能如实披露为语音消息与语音识别，不宣称语音通话', () => {
    expect(恋爱吧游戏协议).toContain('语音')
    expect(恋爱吧游戏协议).not.toContain('语音通话')
  })
})
