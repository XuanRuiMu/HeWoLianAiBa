import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import 气泡容器 from '@/components/聊天/气泡容器.vue'
import 文本内联 from '@/components/聊天/文本内联.vue'
import { h } from 'vue'

function 挂载文字气泡(neiRong: string, shiBenRen = false, wenZiNeiJu = true) {
  return mount(气泡容器, {
    props: { shiBenRen, wenZiNeiJu },
    slots: { default: () => h(文本内联, { neiRong }) },
  })
}

describe('聊天气泡统一内容布局', () => {
  it.each(['你好', '[微笑]', '你好[微笑]', '[微笑][捂脸]'])('内容%s共用同一内容层', (内容) => {
    const 包 = 挂载文字气泡(内容)
    const 内容层 = 包.get('.qipao-neirong-neirong')
    expect(内容层.find('.wenben-neilian').exists()).toBe(true)
    expect(内容层.findAll('img.wenben-neilian-biaoqing').length).toBe(
      (内容.match(/\[微笑\]|\[捂脸\]/g) ?? []).length,
    )
    expect(包.findAll('.qipao-neirong-neirong')).toHaveLength(1)
    包.unmount()
  })

  it('文字与表情都不再使用图片底部对齐文字基线的偏移', () => {
    const 包 = 挂载文字气泡('你好[微笑]')
    expect(包.get('.wenben-neilian').classes()).toHaveLength(1)
    expect(包.get('.wenben-neilian-wenzi').text()).toBe('你好')
    expect(包.get('.wenben-neilian-biaoqing').attributes('src')).toBe('/wechat-emojis/face/微笑.png')
    expect(包.text()).toContain('你好')
    包.unmount()
  })

  it('语音气泡保留自己的内容结构，不套文字内容层', () => {
    const 包 = mount(气泡容器, {
      props: { wenZiNeiJu: false },
      slots: { default: '<span class="yuyin-neirong">5″</span>' },
    })
    expect(包.find('.qipao-neirong-neirong').exists()).toBe(false)
    expect(包.get('.yuyin-neirong').text()).toBe('5″')
    包.unmount()
  })

  it.each([true, false])('本人状态%s只改变外观，不改变内容层', (本人) => {
    const 包 = 挂载文字气泡('[微笑]', 本人)
    expect(包.get('.qipao-neirong').classes()).toContain(本人 ? 'qipao-neirong--benren' : 'qipao-neirong--jiaose')
    expect(包.findAll('.qipao-neirong-neirong')).toHaveLength(1)
    包.unmount()
  })
})
