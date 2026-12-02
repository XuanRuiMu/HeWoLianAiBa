import { DaoHangPeiZhi } from '@/config/站点配置'

export const 常驻编号上限 = 2

export type 顶栏所属 = '左' | '中' | '右'

export type 顶栏显示条件 =
  | 'wuTiaoJian'
  | 'yiDengLu'
  | 'feiDengLuYe'
  | 'youHuiHuaMing'
  | 'liaoTianJunShi'
  | 'liaoTianJunShiCuoWu'
  | 'youCaoDiBeiJing'

export interface 顶栏元素项 {
  readonly 编号: number
  readonly 标识: string
  readonly 名称: string
  readonly 所属: 顶栏所属
  readonly 常驻: boolean
  readonly 条件: 顶栏显示条件
  readonly 选择器: string
  readonly 预算宽: number
}

const 原始优先级表: readonly 顶栏元素项[] = [
  {
    编号: 1,
    标识: 'yongHu',
    名称: '账号入口',
    所属: '右',
    常驻: true,
    条件: 'wuTiaoJian',
    选择器: '.yonghu-xuanxiang',
    预算宽: DaoHangPeiZhi.yongHuKuanDu,
  },
  {
    编号: 2,
    标识: 'gengDuo',
    名称: '更多菜单',
    所属: '左',
    常驻: true,
    条件: 'wuTiaoJian',
    选择器: '.qita-xuanxiang',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 3,
    标识: 'junShi',
    名称: '军师指导',
    所属: '左',
    常驻: false,
    条件: 'liaoTianJunShi',
    选择器: '.junshi-anniu',
    预算宽: 0,
  },
  {
    编号: 4,
    标识: 'cuoTiao',
    名称: '军师开关错误条',
    所属: '右',
    常驻: false,
    条件: 'liaoTianJunShiCuoWu',
    选择器: '.junshi-kaiGuanWeiQueRen',
    预算宽: DaoHangPeiZhi.xinXiTiaoKuanDu,
  },
  {
    编号: 5,
    标识: 'biaoTi',
    名称: '会话标题',
    所属: '中',
    常驻: false,
    条件: 'youHuiHuaMing',
    选择器: '.jiaose-mingcheng-caidan',
    预算宽: 0,
  },
  {
    编号: 6,
    标识: 'zhuTi',
    名称: '深浅主题切换',
    所属: '右',
    常驻: false,
    条件: 'wuTiaoJian',
    选择器: '.zhuti-qiehuan-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 7,
    标识: 'tongZhi',
    名称: '通知',
    所属: '右',
    常驻: false,
    条件: 'yiDengLu',
    选择器: '.tongzhi-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 8,
    标识: 'fanHui',
    名称: '返回',
    所属: '左',
    常驻: false,
    条件: 'feiDengLuYe',
    选择器: '.fanhui-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 9,
    标识: 'zhuYe',
    名称: '主页',
    所属: '左',
    常驻: false,
    条件: 'feiDengLuYe',
    选择器: '.zhuye-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 10,
    标识: 'cheXiao',
    名称: '撤销',
    所属: '左',
    常驻: false,
    条件: 'feiDengLuYe',
    选择器: '.chexiao-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 11,
    标识: 'banBen',
    名称: '版本号',
    所属: '右',
    常驻: false,
    条件: 'wuTiaoJian',
    选择器: '.banben-wenben',
    预算宽: 0,
  },
  {
    编号: 12,
    标识: 'shengYin',
    名称: '声音设置',
    所属: '右',
    常驻: false,
    条件: 'wuTiaoJian',
    选择器: '.shengyin-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 13,
    标识: 'yuShui',
    名称: '雨水开关',
    所属: '右',
    常驻: false,
    条件: 'youCaoDiBeiJing',
    选择器: '.yushui-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
  {
    编号: 14,
    标识: 'fanKui',
    名称: '意见反馈',
    所属: '右',
    常驻: false,
    条件: 'yiDengLu',
    选择器: '.fankui-anniu',
    预算宽: DaoHangPeiZhi.anNiuChiCun,
  },
]

export const 顶部菜单优先级表: readonly 顶栏元素项[] = 原始优先级表.map((项) => ({
  ...项,
  常驻: 项.编号 <= 常驻编号上限,
}))

export function 取顶栏元素(标识: string): 顶栏元素项 | undefined {
  return 顶部菜单优先级表.find((项) => 项.标识 === 标识)
}

export function 取顶栏编号(标识: string): number | undefined {
  return 取顶栏元素(标识)?.编号
}
