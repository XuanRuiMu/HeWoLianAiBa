import { createApp, h } from 'vue'
import '@/styles/全局.css'
import 消息行 from '@/components/聊天/消息行.vue'
import 图文块 from '@/components/聊天/图文块.vue'
import 图片气泡 from '@/components/聊天/图片气泡.vue'
import 气泡容器 from '@/components/聊天/气泡容器.vue'
import 文本内联 from '@/components/聊天/文本内联.vue'
import type { XiaoXiKuaiChuCan } from '@/types/类型定义'

const 占位媒体ID = '11111111-1111-4111-8111-111111111111'

function 表情块(地址: string): XiaoXiKuaiChuCan[] {
  return [
    {
      lei_xing: 'tupian',
      mei_ti_id: 占位媒体ID,
      mei_ti_url: 地址,
      mei_ti_lei_bie: 'biaoqingshu',
    },
  ]
}

function 文字气泡(neiRong: string, shiBenRen = false) {
  return h(
    消息行,
    { shiBenRen, touXiang: null, shenFen: shiBenRen ? 'yonghu' : 'jiaose' },
    {
      default: () =>
        h(气泡容器, { shiBenRen }, { default: () => h(文本内联, { neiRong }) }),
    },
  )
}

function 表情行(地址: string, shiBenRen = false) {
  return h(
    消息行,
    {
      shiBenRen,
      waiKeLeiMing: 'chun-tu-waike',
      touXiang: null,
      shenFen: shiBenRen ? 'yonghu' : 'jiaose',
    },
    { default: () => h(图文块, { kuaiLieBiao: 表情块(地址) }) },
  )
}

function 竖边组(编号: string, 地址: string, shiBenRen = false) {
  return h(
    'section',
    { id: `竖边-${编号}`, class: 'yanshi-zu' },
    shiBenRen
      ? [表情行(地址, true), 文字气泡('今天天气真好呀，想出门走走', true)]
      : [表情行(地址), 文字气泡('今天天气真好呀，想出门走走')],
  )
}

const 长文本 =
  '今天下课之后我又去操场走了两圈，风有一点凉，路灯把影子拉得很长，忽然很想跟你说一句晚安[微笑]'

const 常规页 = h('div', { class: 'yanshi-ye' }, [
  h('section', { id: '行内流', class: 'yanshi-zu' }, [文字气泡(长文本)]),
  竖边组('方形', '/验收素材/emoji捂嘴笑.png'),
  竖边组('竖图', '/验收素材/3D小猫点赞.png'),
  竖边组('横图', '/验收素材/40米大长刀.png'),
  竖边组('带留白', '/验收素材/小猪抱膝流泪.png'),
  竖边组('本人方形', '/验收素材/emoji捂嘴笑.png', true),
])

const 首帧页 = h('div', { class: 'yanshi-ye' }, [
  h('section', { id: '首帧表情', class: 'yanshi-zu' }, [
    表情行('/验收素材/slow-emoji.png'),
  ]),
  h('section', { id: '首帧照片', class: 'yanshi-zu' }, [
    h(
      消息行,
      { shiBenRen: false, waiKeLeiMing: 'tupian-waike', touXiang: null, shenFen: 'jiaose' },
      {
        default: () =>
          h(图片气泡, { url: '/验收素材/slow-photo.jpg', leiBie: 'tupian' }),
      },
    ),
  ]),
])

createApp({
  render: () => (new URLSearchParams(location.search).has('首帧') ? 首帧页 : 常规页),
}).mount('#验收')

document.documentElement.dataset.yanShou = 'ready'
