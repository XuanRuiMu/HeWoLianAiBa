import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { duQuLingPai } from '@/utils/令牌存储'
import { jiaZaiShiBaiLuYou, zhuCeLuYouCuoWuChuLi } from './错误处理'
import {
  anJingHua,
  cunYuQuJiaoJie,
  kaiShiLuYouYuQu,
  tuiJinLuYouPiCi,
  zhongZhiYuQu,
  取当前路由批次,
} from './预取'
import { 需要全局过渡 } from './过渡策略'

const jiaZaiGuoWangZhanJi = () => import('@/views/过往战绩.vue')
const jiaZaiTongZhiYe = () => import('@/views/通知页面.vue')
const jiaZaiZhangHaoAnQuan = () => import('@/views/账号与安全.vue')
const jiaZaiTiaoZhanZhuYe = () => import('@/views/挑战主页.vue')
const jiaZaiTiaoZhanPaiHangBang = () => import('@/views/挑战积分榜.vue')
const jiaZaiHaoYouLieBiao = () => import('@/views/好友列表.vue')
const jiaZaiQunLiaoHuiHua = () => import('@/views/群聊会话.vue')
const jiaZaiQunZiLiaoYe = () => import('@/views/群资料页.vue')

const luYou: RouteRecordRaw[] = [
  jiaZaiShiBaiLuYou,
  {
    path: '/',
    component: () => import('@/layouts/认证布局.vue'),
    children: [
      {
        path: '',
        name: 'zhuJieMian',
        component: () => import('@/views/主页内容.vue'),
        meta: { xuYaoDengLu: true },
      },
      {
        path: 'login',
        name: 'dengLu',
        component: () => import('@/views/登录内容.vue'),
        meta: { xuYaoDengLu: false },
      },
      {
        path: 'forgot-password',
        name: 'wangJiMiMa',
        component: () => import('@/views/找回密码.vue'),
        meta: { xuYaoDengLu: false },
      },
      {
        path: 'profile-setup',
        name: 'ziLiaoSheZhi',
        component: () => import('@/views/资料设置向导.vue'),
        meta: { xuYaoDengLu: true, buBoQuanJuGuoDu: true },
      },
      {
        path: 'tong-zhi',
        name: 'tongZhi',
        component: jiaZaiTongZhiYe,
        meta: {
          xuYaoDengLu: true,
          yuJiaZai: {
            renWu: [
              async () => {
                const { 使用通知仓库 } = await import('@/stores/通知')
                return 使用通知仓库().jiaZaiTongZhi()
              },
            ],
            zuJian: jiaZaiTongZhiYe,
          },
        },
      },
      {
        path: 'chat/:huiHuaId',
        name: 'liaoTian',
        component: () => import('@/views/聊天页面.vue'),
        meta: { xuYaoDengLu: true, shouYeJiuXu: true, buBoQuanJuGuoDu: true },
      },
      {
        path: 'tian-jia-wei-xin',
        name: 'tianJiaWeiXin',
        component: () => import('@/views/添加微信.vue'),
        meta: { xuYaoDengLu: true, buBoQuanJuGuoDu: true },
      },
      {
        path: 'guo-wang-zhan-ji',
        name: 'guoWangZhanJi',
        component: jiaZaiGuoWangZhanJi,
        meta: {
          xuYaoDengLu: true,
          yuJiaZai: {
            renWu: [
              async () => {
                const { 使用战绩仓库 } = await import('@/stores/战绩')
                return 使用战绩仓库().jiaZai()
              },
            ],
            zuJian: jiaZaiGuoWangZhanJi,
          },
        },
      },
      {
        path: 'zai-ru/:jiaoSeId',
        name: 'zaiRuLiaoTian',
        component: () => import('@/views/载入聊天.vue'),
        meta: { xuYaoDengLu: true, buBoQuanJuGuoDu: true },
      },
      {
        path: 'zhang-hao-an-quan',
        name: 'zhangHaoAnQuan',
        component: jiaZaiZhangHaoAnQuan,
        meta: {
          xuYaoDengLu: true,
          yuJiaZai: {
            renWu: [
              async (to) => {
                const [{ huoQuFengJinZhuangTai }, { huoQuHaoYouLieBiao }, { 使用用户设置仓库 }] =
                  await Promise.all([
                    import('@/api/资料'),
                    import('@/api/社交'),
                    import('@/stores/用户设置'),
                  ])
                const fengJin = anJingHua(huoQuFengJinZhuangTai())
                const haoYouKeXuan = anJingHua(huoQuHaoYouLieBiao())
                cunYuQuJiaoJie(to.name, { fengJin, haoYouKeXuan })
                return Promise.all([fengJin, haoYouKeXuan, 使用用户设置仓库().jiaZai()])
              },
            ],
            zuJian: jiaZaiZhangHaoAnQuan,
          },
        },
      },
      {
        path: 'ge-ren-xin-xi',
        name: 'geRenXinXi',
        component: () => import('@/views/个人信息页.vue'),
        meta: { xuYaoDengLu: true },
      },
      {
        path: 'dui-xiang-xin-xi/:id',
        name: 'duiXiangXinXi',
        component: () => import('@/views/对象信息页.vue'),
        meta: { xuYaoDengLu: true },
      },
      {
        path: 'tiao-zhan',
        name: 'tiaoZhanZhuYe',
        component: jiaZaiTiaoZhanZhuYe,
        meta: {
          xuYaoDengLu: true,
          buBoQuanJuGuoDu: true,
          yuJiaZai: {
            renWu: [
              async (to) => {
                const { huoQuDangQianDuiJu, huoQuWoDeGaiKuang } = await import('@/api/挑战')
                const { use挑战榜单 } = await import('@/composables/use挑战榜单')
                const zhuShuJu = anJingHua(
                  Promise.all([huoQuDangQianDuiJu(), huoQuWoDeGaiKuang()]),
                )
                cunYuQuJiaoJie(to.name, zhuShuJu)
                return Promise.all([zhuShuJu, use挑战榜单().yuQuQuanBu()])
              },
            ],
            zuJian: jiaZaiTiaoZhanZhuYe,
          },
        },
      },
      {
        path: 'tiao-zhan/pai-hang',
        name: 'tiaoZhanPaiHangBang',
        component: jiaZaiTiaoZhanPaiHangBang,
        meta: {
          xuYaoDengLu: true,
          yuJiaZai: {
            renWu: [
              async () => {
                const { use挑战榜单 } = await import('@/composables/use挑战榜单')
                return anJingHua(use挑战榜单().yuQuQuanBu())
              },
            ],
            zuJian: jiaZaiTiaoZhanPaiHangBang,
          },
        },
      },
      {
        path: 'hao-you',
        name: 'haoYouLieBiao',
        component: jiaZaiHaoYouLieBiao,
        meta: {
          xuYaoDengLu: true,
          yuJiaZai: {
            renWu: [
              async () => {
                const { 使用好友仓库 } = await import('@/stores/好友')
                return 使用好友仓库().chuShiHua()
              },
            ],
            zuJian: jiaZaiHaoYouLieBiao,
          },
        },
      },
      {
        path: 'hao-you/:haoYouId',
        name: 'haoYouLiaoTian',
        component: () => import('@/views/好友聊天.vue'),
        meta: { xuYaoDengLu: true, shouYeJiuXu: true, buBoQuanJuGuoDu: true },
      },
      {
        path: 'qun/jiaru/:qunHao',
        name: 'qunJiaRu',
        redirect: (to) => ({
          path: '/hao-you',
          query: { mianban: 'qun', qunHao: String(to.params.qunHao || '') },
        }),
      },
      {
        path: 'qun/:qunId',
        name: 'qunLiao',
        component: jiaZaiQunLiaoHuiHua,
        meta: { xuYaoDengLu: true, shouYeJiuXu: true, buBoQuanJuGuoDu: true },
      },
      {
        path: 'qun/:qunId/zi-liao',
        name: 'qunZiLiao',
        component: jiaZaiQunZiLiaoYe,
        meta: { xuYaoDengLu: true, shouYeJiuXu: true },
      },
      {
        path: 'qi-pao-she-zhi',
        name: 'qiPaoSheZhi',
        component: () => import('@/views/气泡设置.vue'),
        meta: { xuYaoDengLu: true, shouYeJiuXu: true },
      },
      {
        path: 'sheng-yin',
        name: 'shengYin',
        component: () => import('@/views/声音设置.vue'),
        meta: { xuYaoDengLu: true, shouYeJiuXu: true },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login',
  },
]

luYou.splice(luYou.length - 1, 0, {
  path: '/guo-du-zhan-shi',
  name: 'guoDuZhanShi',
  component: () => import('@/views/过渡展示.vue'),
  meta: { xuYaoDengLu: false },
})

const router = createRouter({
  history: createWebHistory(),
  routes: luYou,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.name === from.name) {
      return false
    }
    return { top: 0 }
  },
})

function huoQuLingPai(): string | null {
  if (typeof window === 'undefined') return null
  return duQuLingPai()
}

let 最近导航批 = 0

router.beforeEach(async (to, from) => {
  最近导航批 = tuiJinLuYouPiCi()
  const youLingPai = Boolean(huoQuLingPai())
  if (to.meta.xuYaoDengLu && !youLingPai) {
    return { name: 'dengLu', replace: true }
  }
  if (from.matched.length === 0) return
  if (!需要全局过渡({ 元: to.meta, 同路径: to.path === from.path, 有令牌: youLingPai })) return
  await kaiShiLuYouYuQu(to.meta.yuJiaZai ?? { renWu: [] }, to)
})

if (typeof router.afterEach === 'function') {
  router.afterEach((_to, _from, shiBai) => {
    if (!shiBai) return
    if (最近导航批 !== 取当前路由批次()) return
    zhongZhiYuQu()
  })
}

zhuCeLuYouCuoWuChuLi(router)

export default router
