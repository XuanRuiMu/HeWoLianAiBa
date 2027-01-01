import { afterEach, describe, expect, it } from 'vitest'
import { 加固文本输入, 创建自动填充守卫 } from '@/utils/禁止自动填充'

function 建输入(
  属性: { type?: string; autocomplete?: string } = {},
  容器: HTMLElement = document.body,
): HTMLInputElement {
  const 元素 = document.createElement('input')
  if (属性.type) 元素.type = 属性.type
  if (属性.autocomplete !== undefined) 元素.setAttribute('autocomplete', 属性.autocomplete)
  容器.appendChild(元素)
  return 元素
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('非认证页禁止浏览器自动填充', () => {
  it('给文本输入写入关闭语义并先锁成只读，触碰后恢复可输入', () => {
    const 元素 = 建输入()
    加固文本输入(元素)
    expect(元素.getAttribute('autocomplete')).toBe('off')
    expect(元素.getAttribute('autocorrect')).toBe('off')
    expect(元素.getAttribute('autocapitalize')).toBe('off')
    expect(元素.getAttribute('spellcheck')).toBe('false')
    expect(元素.getAttribute('data-lpignore')).toBe('true')
    expect(元素.readOnly).toBe(true)
    元素.dispatchEvent(new FocusEvent('focus'))
    expect(元素.readOnly).toBe(false)
  })

  it('密码输入保留自身凭据语义，不再被强制改成 new-password 或锁只读', () => {
    const 旧密码 = 建输入({ type: 'password', autocomplete: 'current-password' })
    加固文本输入(旧密码)
    expect(旧密码.getAttribute('autocomplete')).toBe('current-password')
    expect(旧密码.readOnly).toBe(false)
    expect(旧密码.getAttribute('data-lpignore')).toBeNull()

    const 未标注 = 建输入({ type: 'password' })
    加固文本输入(未标注)
    expect(未标注.getAttribute('autocomplete')).toBeNull()
    expect(未标注.readOnly).toBe(false)

    const 新密码 = 建输入({ type: 'password', autocomplete: 'new-password' })
    加固文本输入(新密码)
    expect(新密码.getAttribute('autocomplete')).toBe('new-password')
    expect(新密码.readOnly).toBe(false)
  })

  it('多行输入仍关闭自动填充并先锁只读', () => {
    const 多行 = document.createElement('textarea')
    document.body.appendChild(多行)
    加固文本输入(多行)
    expect(多行.getAttribute('autocomplete')).toBe('off')
    expect(多行.readOnly).toBe(true)
  })

  it('密码表单内的普通字段与验证码整组跳过，不覆盖也不锁只读', () => {
    const 表单 = document.createElement('form')
    document.body.appendChild(表单)
    const 旧密码 = 建输入({ type: 'password', autocomplete: 'current-password' }, 表单)
    const 新密码 = 建输入({ type: 'password', autocomplete: 'new-password' }, 表单)
    const 确认密码 = 建输入({ type: 'password', autocomplete: 'new-password' }, 表单)
    const 验证码 = 建输入({ type: 'tel', autocomplete: 'one-time-code' }, 表单)
    const 隐藏账号 = 建输入({ type: 'text' }, 表单)
    for (const 元素 of [旧密码, 新密码, 确认密码, 验证码, 隐藏账号]) 加固文本输入(元素)
    expect(旧密码.getAttribute('autocomplete')).toBe('current-password')
    expect(新密码.getAttribute('autocomplete')).toBe('new-password')
    expect(确认密码.getAttribute('autocomplete')).toBe('new-password')
    expect(验证码.getAttribute('autocomplete')).toBe('one-time-code')
    expect(隐藏账号.getAttribute('autocomplete')).toBeNull()
    for (const 元素 of [旧密码, 新密码, 确认密码, 验证码, 隐藏账号]) {
      expect(元素.readOnly).toBe(false)
      expect(元素.getAttribute('data-lpignore')).toBeNull()
    }
  })

  it('登录注册找回密码的显式凭据语义在任意页面都不被覆盖', () => {
    const 手机号 = 建输入({ type: 'tel', autocomplete: 'tel' })
    const 用户名 = 建输入({ type: 'text', autocomplete: 'username' })
    const 旧密码 = 建输入({ type: 'password', autocomplete: 'current-password' })
    const 新密码 = 建输入({ type: 'password', autocomplete: 'new-password' })
    const 验证码 = 建输入({ type: 'tel', autocomplete: 'one-time-code' })
    for (const 元素 of [手机号, 用户名, 旧密码, 新密码, 验证码]) 加固文本输入(元素)
    expect(手机号.getAttribute('autocomplete')).toBe('tel')
    expect(用户名.getAttribute('autocomplete')).toBe('username')
    expect(旧密码.getAttribute('autocomplete')).toBe('current-password')
    expect(新密码.getAttribute('autocomplete')).toBe('new-password')
    expect(验证码.getAttribute('autocomplete')).toBe('one-time-code')
    for (const 元素 of [手机号, 用户名, 旧密码, 新密码, 验证码]) {
      expect(元素.readOnly).toBe(false)
      expect(元素.getAttribute('data-lpignore')).toBeNull()
    }
  })

  it('勾选、文件、滑杆等非文本控件不改写', () => {
    const 勾选 = 建输入({ type: 'checkbox' })
    加固文本输入(勾选)
    expect(勾选.readOnly).toBe(false)
    expect(勾选.getAttribute('autocomplete')).toBeNull()
  })

  it('免禁页（登录/注册/找回密码）整页跳过', () => {
    const 元素 = 建输入()
    const 守卫 = 创建自动填充守卫(() => true)
    守卫.开始()
    守卫.扫描()
    expect(元素.readOnly).toBe(false)
    expect(元素.getAttribute('autocomplete')).toBeNull()
    守卫.停止()
  })

  it('非免禁页扫描后对所有已有文本框生效', () => {
    const 甲 = 建输入()
    const 乙 = document.createElement('textarea')
    document.body.appendChild(乙)
    const 守卫 = 创建自动填充守卫(() => false)
    守卫.开始()
    守卫.扫描()
    expect(甲.readOnly).toBe(true)
    expect(乙.readOnly).toBe(true)
    守卫.停止()
  })

  it('守卫扫描时跳过改密表单，只加固表单外的普通文本框', () => {
    const 表单 = document.createElement('form')
    document.body.appendChild(表单)
    const 旧密码 = 建输入({ type: 'password', autocomplete: 'current-password' }, 表单)
    const 新密码 = 建输入({ type: 'password', autocomplete: 'new-password' }, 表单)
    const 确认密码 = 建输入({ type: 'password', autocomplete: 'new-password' }, 表单)
    const 验证码 = 建输入({ type: 'tel', autocomplete: 'one-time-code' }, 表单)
    const 签名 = 建输入({ type: 'text' })
    const 守卫 = 创建自动填充守卫(() => false)
    守卫.开始()
    守卫.扫描()
    expect(旧密码.getAttribute('autocomplete')).toBe('current-password')
    expect(新密码.getAttribute('autocomplete')).toBe('new-password')
    expect(确认密码.getAttribute('autocomplete')).toBe('new-password')
    expect(验证码.getAttribute('autocomplete')).toBe('one-time-code')
    for (const 元素 of [旧密码, 新密码, 确认密码, 验证码]) {
      expect(元素.readOnly).toBe(false)
      expect(元素.getAttribute('data-lpignore')).toBeNull()
    }
    expect(签名.getAttribute('autocomplete')).toBe('off')
    expect(签名.readOnly).toBe(true)
    守卫.停止()
  })
})
